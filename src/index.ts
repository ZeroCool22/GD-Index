import { checkAuth } from "./auth";
import { decryptShareToken, encryptShareToken } from "./crypto";
import { getFileMeta, listFiles, maybeEncryptId, parseRoots, resolveId, searchFiles, streamFile, streamThumbnail } from "./drive";
import { renderExpiredPage, renderFolderSharePage, renderSharePage } from "./share";
import type { Env } from "./types";

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Range, Content-Type",
        },
      });
    }

    const url = new URL(request.url);
    const { pathname, searchParams } = url;

    if (pathname === "/icon.png" || pathname === "/github.png") {
      return env.ASSETS.fetch(request);
    }

    const authError = checkAuth(request, env);
    if (authError) {
      // Allow unauthenticated access ONLY to valid AES-GCM encrypted /dl/<token> or /s/<token> links
      if (
        env.ALLOW_PUBLIC_FILE_LINKS !== "false" &&
        env.ENCRYPTION_KEY &&
        (pathname.startsWith("/dl/") || pathname.startsWith("/s/"))
      ) {
        const isShare = pathname.startsWith("/s/");
        const token = decodeURIComponent(pathname.slice(isShare ? 3 : 4).split("/")[0] || "");
        if (token) {
          try {
            const { fileId, exp } = await decryptShareToken(token, env.ENCRYPTION_KEY);
            if (fileId && fileId !== "root") {
              const qLang = searchParams.get("lang");
              const lang: "es" | "en" =
                qLang === "en" || qLang === "es"
                  ? qLang
                  : request.headers.get("Accept-Language")?.toLowerCase().startsWith("en")
                  ? "en"
                  : "es";
              if (exp && Math.floor(Date.now() / 1000) > exp) {
                return isShare
                  ? renderExpiredPage(env.SITE_NAME || "GD-Index", lang)
                  : new Response("Link expired", { status: 410 });
              }
              if (isShare) {
                const meta = await getFileMeta(env, fileId);
                const targetId =
                  meta.mimeType === "application/vnd.google-apps.shortcut" && meta.shortcutDetails?.targetId
                    ? meta.shortcutDetails.targetId
                    : meta.id;
                const targetMime =
                  meta.mimeType === "application/vnd.google-apps.shortcut" && meta.shortcutDetails?.targetMimeType
                    ? meta.shortcutDetails.targetMimeType
                    : meta.mimeType;
                if (targetMime === "application/vnd.google-apps.folder") {
                  const pageToken = searchParams.get("pageToken") || undefined;
                  const list = await listFiles(env, targetId, pageToken, undefined, exp ?? 0);
                  return renderFolderSharePage(
                    env.SITE_NAME || "GD-Index",
                    url.origin,
                    token,
                    meta,
                    list.files,
                    list.nextPageToken,
                    lang,
                    exp
                  );
                }
                return renderSharePage(env.SITE_NAME || "GD-Index", url.origin, token, meta, lang, exp);
              }
              const download = searchParams.get("download") === "1";
              const exportMime = searchParams.get("export") || undefined;
              return await streamFile(env, fileId, request, download, exportMime);
            }
          } catch {
            // Invalid/tampered token -> fall through to 401
          }
        }
      }
      return authError;
    }

    try {
      if (pathname === "/api/config") {
        const roots = await Promise.all(
          parseRoots(env).map(async (r) => ({
            index: r.index,
            name: r.name,
            id: await maybeEncryptId(r.id, env),
          }))
        );
        return json({
          siteName: env.SITE_NAME || "GD-Index",
          roots,
        });
      }

      if (pathname === "/api/list") {
        const rawFolderId = searchParams.get("folderId") || parseRoots(env)[0]?.id || "root";
        const folderId = await resolveId(rawFolderId, env);
        const pageToken = searchParams.get("pageToken") || undefined;
        const sort = searchParams.get("sort") || undefined;
        const result = await listFiles(env, folderId, pageToken, sort);
        return json(result);
      }

      if (pathname === "/api/search") {
        const q = searchParams.get("q")?.trim();
        if (!q) return json({ files: [], nextPageToken: null });
        const pageToken = searchParams.get("pageToken") || undefined;
        const result = await searchFiles(env, q, pageToken);
        return json(result);
      }

      if (pathname === "/api/share") {
        const rawId = searchParams.get("id")?.trim();
        if (!rawId) return json({ error: "Missing id" }, 400);
        const fileId = await resolveId(rawId, env);
        const ttl = Number(searchParams.get("ttl") || "0");
        const exp = ttl > 0 ? Math.floor(Date.now() / 1000) + Math.floor(ttl) : 0;
        const token = env.ENCRYPTION_KEY
          ? await encryptShareToken(fileId, exp, env.ENCRYPTION_KEY)
          : fileId;
        return json({ token, exp });
      }

      if (pathname.startsWith("/s/")) {
        const token = decodeURIComponent(pathname.slice(3).split("/")[0] || "");
        const fileId = await resolveId(token, env);
        const meta = await getFileMeta(env, fileId);
        const qLang = searchParams.get("lang");
        const lang: "es" | "en" =
          qLang === "en" || qLang === "es"
            ? qLang
            : request.headers.get("Accept-Language")?.toLowerCase().startsWith("en")
            ? "en"
            : "es";
        let exp: number | null = null;
        if (env.ENCRYPTION_KEY) {
          try {
            exp = (await decryptShareToken(token, env.ENCRYPTION_KEY)).exp;
          } catch {
            // Raw ID when logged in
          }
        }
        // Design note: expiry is enforced ONLY on the unauthenticated (public)
        // branch above. A logged-in admin owns the whole Drive, so expired share
        // links keep working for them by intent (no 410 here).
        const targetId =
          meta.mimeType === "application/vnd.google-apps.shortcut" && meta.shortcutDetails?.targetId
            ? meta.shortcutDetails.targetId
            : meta.id;
        const targetMime =
          meta.mimeType === "application/vnd.google-apps.shortcut" && meta.shortcutDetails?.targetMimeType
            ? meta.shortcutDetails.targetMimeType
            : meta.mimeType;
        if (targetMime === "application/vnd.google-apps.folder") {
          const pageToken = searchParams.get("pageToken") || undefined;
          const list = await listFiles(env, targetId, pageToken, undefined, exp ?? 0);
          return renderFolderSharePage(
            env.SITE_NAME || "GD-Index",
            url.origin,
            token,
            meta,
            list.files,
            list.nextPageToken,
            lang,
            exp
          );
        }
        return renderSharePage(env.SITE_NAME || "GD-Index", url.origin, token, meta, lang, exp);
      }

      if (pathname.startsWith("/thumb/")) {
        const token = decodeURIComponent(pathname.slice(7).split("/")[0] || "");
        const fileId = await resolveId(token, env);
        return await streamThumbnail(env, fileId, request);
      }

      if (pathname.startsWith("/dl/")) {
        // Design note: same as /s/ — expiry cutoff lives on the unauthenticated
        // branch above; logged-in admins bypass it by intent.
        const token = decodeURIComponent(pathname.slice(4).split("/")[0]);
        const fileId = await resolveId(token, env);
        const download = searchParams.get("download") === "1";
        const exportMime = searchParams.get("export") || undefined;
        return await streamFile(env, fileId, request, download, exportMime);
      }

      // Serve static assets from ./public
      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404 && !pathname.includes(".")) {
        // SPA fallback to /index.html
        return env.ASSETS.fetch(new Request(new URL("/index.html", url.origin), request));
      }
      return assetRes;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Internal Server Error";
      if (pathname.startsWith("/api/")) {
        return json({ error: message }, 500);
      }
      return new Response(message, { status: 500 });
    }
  },
};
