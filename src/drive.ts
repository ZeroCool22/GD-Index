import { decryptShareToken, encryptId, encryptShareToken } from "./crypto";
import type { DriveFileItem, DriveFileRaw, DriveRoot, Env } from "./types";

const DRIVE_API_DEFAULT = "https://www.googleapis.com/drive/v3";
const TOKEN_URL_DEFAULT = "https://oauth2.googleapis.com/token";
// Overridable via env (GOOGLE_API_BASE / GOOGLE_TOKEN_URL) for local testing against mocks.
function apiBase(env: Env): string {
  return (env.GOOGLE_API_BASE?.trim() || DRIVE_API_DEFAULT).replace(/\/+$/, "");
}
function tokenUrl(env: Env): string {
  return env.GOOGLE_TOKEN_URL?.trim() || TOKEN_URL_DEFAULT;
}
const FOLDER_MIME = "application/vnd.google-apps.folder";
const SHORTCUT_MIME = "application/vnd.google-apps.shortcut";

interface TokenCache {
  accessToken: string;
  expiresAt: number;
  refreshToken: string;
}

let tokenCache: TokenCache | null = null;

export function parseRoots(env: Env): DriveRoot[] {
  const raw = env.DRIVE_ROOTS?.trim() || "Mi Drive:root";
  return raw
    .split(",")
    .map((entry, index) => {
      const colonIdx = entry.lastIndexOf(":");
      if (colonIdx <= 0) {
        return { index, name: entry.trim() || `Drive ${index + 1}`, id: "root" };
      }
      return {
        index,
        name: entry.slice(0, colonIdx).trim(),
        id: entry.slice(colonIdx + 1).trim() || "root",
      };
    })
    .filter((r) => r.id.length > 0);
}

export async function resolveId(maybeEncrypted: string, env: Env): Promise<string> {
  if (env.ENCRYPT_IDS === "true" && env.ENCRYPTION_KEY && maybeEncrypted !== "root") {
    try {
      const { fileId } = await decryptShareToken(maybeEncrypted, env.ENCRYPTION_KEY);
      return fileId;
    } catch {
      // Allow raw Google Drive IDs (e.g. root folder IDs or direct links) if decryption fails
      if (/^[a-zA-Z0-9_-]{10,}$/.test(maybeEncrypted)) {
        return maybeEncrypted;
      }
      throw new Error("Invalid file ID");
    }
  }
  return maybeEncrypted;
}

export async function maybeEncryptId(plainId: string, env: Env): Promise<string> {
  if (env.ENCRYPT_IDS === "true" && env.ENCRYPTION_KEY) {
    return encryptId(plainId, env.ENCRYPTION_KEY);
  }
  return plainId;
}

export async function getAccessToken(env: Env): Promise<string> {
  const now = Date.now();
  if (
    tokenCache &&
    tokenCache.refreshToken === env.GOOGLE_REFRESH_TOKEN &&
    tokenCache.expiresAt > now + 60_000
  ) {
    return tokenCache.accessToken;
  }

  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REFRESH_TOKEN) {
    throw new Error(
      "Faltan credenciales de Google (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)."
    );
  }

  const body = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    client_secret: env.GOOGLE_CLIENT_SECRET,
    refresh_token: env.GOOGLE_REFRESH_TOKEN,
    grant_type: "refresh_token",
  });

  const res = await fetch(tokenUrl(env), {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { access_token: string; expires_in: number };
  tokenCache = {
    accessToken: data.access_token,
    expiresAt: now + (data.expires_in ?? 3600) * 1000,
    refreshToken: env.GOOGLE_REFRESH_TOKEN,
  };
  return tokenCache.accessToken;
}

async function mapFile(raw: DriveFileRaw, env: Env, shareExp?: number): Promise<DriveFileItem> {
  const isShortcut = raw.mimeType === SHORTCUT_MIME && !!raw.shortcutDetails?.targetId;
  const effectiveId = isShortcut ? raw.shortcutDetails!.targetId : raw.id;
  const effectiveMime = isShortcut ? raw.shortcutDetails!.targetMimeType : raw.mimeType;

  const id =
    shareExp !== undefined && env.ENCRYPTION_KEY
      ? await encryptShareToken(effectiveId, shareExp, env.ENCRYPTION_KEY)
      : await maybeEncryptId(effectiveId, env);

  return {
    id,
    name: raw.name,
    mimeType: effectiveMime,
    size: raw.size ? Number(raw.size) : null,
    modifiedTime: raw.modifiedTime ?? null,
    isFolder: effectiveMime === FOLDER_MIME,
    isShortcut,
    isGoogleDoc:
      effectiveMime.startsWith("application/vnd.google-apps.") &&
      effectiveMime !== FOLDER_MIME &&
      effectiveMime !== SHORTCUT_MIME,
  };
}

function getOrderBy(sort?: string): string {
  switch (sort) {
    case "name_desc":
      return "folder,name desc";
    case "date":
      return "folder,modifiedTime desc";
    case "size":
      return "folder,quotaBytesUsed desc";
    default:
      return "folder,name";
  }
}

export async function listFiles(
  env: Env,
  folderId: string,
  pageToken?: string,
  sort?: string,
  shareExp?: number
): Promise<{ files: DriveFileItem[]; nextPageToken: string | null }> {
  const token = await getAccessToken(env);
  const safeId = folderId.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `'${safeId}' in parents and trashed = false`,
    fields:
      "nextPageToken,files(id,name,mimeType,size,modifiedTime,shortcutDetails(targetId,targetMimeType))",
    orderBy: getOrderBy(sort),
    pageSize: "100",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });
  if (pageToken) params.set("pageToken", pageToken);

  const res = await fetch(`${apiBase(env)}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive API list error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { files?: DriveFileRaw[]; nextPageToken?: string };
  const files = await Promise.all((data.files ?? []).map((f) => mapFile(f, env, shareExp)));

  return {
    files,
    nextPageToken: data.nextPageToken ?? null,
  };
}

export async function searchFiles(
  env: Env,
  query: string,
  pageToken?: string
): Promise<{ files: DriveFileItem[]; nextPageToken: string | null }> {
  const token = await getAccessToken(env);
  const safeQuery = query.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const params = new URLSearchParams({
    q: `name contains '${safeQuery}' and trashed = false`,
    fields:
      "nextPageToken,files(id,name,mimeType,size,modifiedTime,shortcutDetails(targetId,targetMimeType))",
    orderBy: "folder,name",
    pageSize: "50",
    supportsAllDrives: "true",
    includeItemsFromAllDrives: "true",
  });
  if (pageToken) params.set("pageToken", pageToken);

  const res = await fetch(`${apiBase(env)}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive API search error (${res.status}): ${errText}`);
  }

  const data = (await res.json()) as { files?: DriveFileRaw[]; nextPageToken?: string };
  const files = await Promise.all((data.files ?? []).map((f) => mapFile(f, env)));

  return {
    files,
    nextPageToken: data.nextPageToken ?? null,
  };
}

export async function getFileMeta(env: Env, fileId: string): Promise<DriveFileRaw> {
  const token = await getAccessToken(env);
  const params = new URLSearchParams({
    fields: "id,name,mimeType,size,modifiedTime,thumbnailLink,shortcutDetails(targetId,targetMimeType)",
    supportsAllDrives: "true",
  });

  const res = await fetch(`${apiBase(env)}/files/${encodeURIComponent(fileId)}?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Drive API meta error (${res.status}): ${errText}`);
  }

  return (await res.json()) as DriveFileRaw;
}

const EXPORT_EXT: Record<string, string> = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": ".pptx",
  "text/csv": ".csv",
  "text/plain": ".txt",
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/svg+xml": ".svg",
};

export async function streamThumbnail(
  env: Env,
  fileId: string,
  request: Request
): Promise<Response> {
  const meta = await getFileMeta(env, fileId);
  if (meta.thumbnailLink) {
    const thumbUrl = meta.thumbnailLink.replace(/=s\d+$/, "=s400");
    const res = await fetch(thumbUrl);
    if (res.ok) {
      return new Response(res.body, {
        status: 200,
        headers: {
          "Content-Type": res.headers.get("Content-Type") || "image/jpeg",
          "Cache-Control": "private, max-age=3600",
        },
      });
    }
  }
  if (meta.mimeType?.startsWith("image/")) {
    return streamFile(env, fileId, request, false);
  }
  return new Response("No thumbnail", { status: 404 });
}

export async function streamFile(
  env: Env,
  fileId: string,
  request: Request,
  download: boolean,
  exportMime?: string
): Promise<Response> {
  const token = await getAccessToken(env);
  const meta = await getFileMeta(env, fileId);
  const targetId =
    meta.mimeType === SHORTCUT_MIME && meta.shortcutDetails?.targetId
      ? meta.shortcutDetails.targetId
      : meta.id;
  const targetMime =
    meta.mimeType === SHORTCUT_MIME && meta.shortcutDetails?.targetMimeType
      ? meta.shortcutDetails.targetMimeType
      : meta.mimeType;

  let upstreamUrl: string;
  let filename = meta.name;

  if (exportMime || targetMime.startsWith("application/vnd.google-apps.")) {
    const mime = exportMime || "application/pdf";
    upstreamUrl = `${apiBase(env)}/files/${encodeURIComponent(targetId)}/export?mimeType=${encodeURIComponent(mime)}`;
    const ext = EXPORT_EXT[mime] ?? "";
    if (ext && !filename.toLowerCase().endsWith(ext)) {
      filename += ext;
    }
  } else {
    const allowAbuse = env.ALLOW_ABUSE_DOWNLOAD !== "false" ? "true" : "false";
    upstreamUrl = `${apiBase(env)}/files/${encodeURIComponent(targetId)}?alt=media&supportsAllDrives=true&acknowledgeAbuse=${allowAbuse}`;
  }

  const upstreamHeaders = new Headers({
    Authorization: `Bearer ${token}`,
  });

  const range = request.headers.get("Range");
  if (range) {
    upstreamHeaders.set("Range", range);
  }

  const upstreamRes = await fetch(upstreamUrl, { headers: upstreamHeaders });
  if (!upstreamRes.ok && upstreamRes.status !== 206) {
    const errText = await upstreamRes.text();
    return new Response(`Drive stream error (${upstreamRes.status}): ${errText}`, {
      status: upstreamRes.status,
    });
  }

  const headers = new Headers();
  const contentType = upstreamRes.headers.get("Content-Type") || targetMime || "application/octet-stream";
  headers.set("Content-Type", contentType);

  const contentLength = upstreamRes.headers.get("Content-Length");
  if (contentLength) headers.set("Content-Length", contentLength);

  const contentRange = upstreamRes.headers.get("Content-Range");
  if (contentRange) headers.set("Content-Range", contentRange);

  headers.set("Accept-Ranges", "bytes");
  headers.set("Access-Control-Allow-Origin", "*");
  headers.set("Cache-Control", "private, max-age=86400");
  headers.set(
    "Content-Disposition",
    `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(filename)}`
  );

  return new Response(upstreamRes.body, {
    status: upstreamRes.status,
    headers,
  });
}
