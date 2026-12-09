import { checkAuth } from "./auth";
import { decryptId } from "./crypto";
import { getFileMeta, listFiles, maybeEncryptId, parseRoots, resolveId, searchFiles, streamFile, streamThumbnail } from "./drive";
import { renderSharePage } from "./share";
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
            const fileId = await decryptId(token, env.ENCRYPTION_KEY);
            if (fileId && fileId !== "root") {
              if (isShare) {
                const meta = await getFileMeta(env, fileId);
                const qLang = searchParams.get("lang");
                const lang: "es" | "en" =
                  qLang === "en" || qLang === "es"
                    ? qLang
                    : request.headers.get("Accept-Language")?.toLowerCase().startsWith("en")
                    ? "en"
                    : "es";
                return renderSharePage(env.SITE_NAME || "GD-Index", url.origin, token, meta, lang);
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
        return renderSharePage(env.SITE_NAME || "GD-Index", url.origin, token, meta, lang);
      }

      if (pathname.startsWith("/thumb/")) {
        const token = decodeURIComponent(pathname.slice(7).split("/")[0] || "");
        const fileId = await resolveId(token, env);
        return await streamThumbnail(env, fileId, request);
      }

      if (pathname.startsWith("/dl/")) {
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
