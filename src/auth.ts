import type { Env } from "./types";

function parseUsers(raw?: string): Map<string, string> {
  const map = new Map<string, string>();
  if (!raw) return map;
  const trimmed = raw.trim();
  if (trimmed.startsWith("[")) {
    try {
      const arr = JSON.parse(trimmed) as Array<{ user?: string; username?: string; pass?: string; password?: string }>;
      for (const entry of arr) {
        const u = entry.user ?? entry.username;
        const p = entry.pass ?? entry.password;
        if (u && p !== undefined) map.set(u, p);
      }
      return map;
    } catch {
      // Fallback to comma-separated parsing
    }
  }
  for (const pair of trimmed.split(",")) {
    const idx = pair.indexOf(":");
    if (idx > 0) {
      map.set(pair.slice(0, idx).trim(), pair.slice(idx + 1).trim());
    }
  }
  return map;
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  const maxLen = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

export function checkAuth(request: Request, env: Env): Response | null {
  if (env.REQUIRE_AUTH !== "true") return null;

  const users = parseUsers(env.AUTH_USERS);
  if (users.size === 0) return null;

  const authHeader = request.headers.get("Authorization");
  if (authHeader && authHeader.startsWith("Basic ")) {
    try {
      const decoded = atob(authHeader.slice(6).trim());
      const colonIdx = decoded.indexOf(":");
      if (colonIdx > 0) {
        const user = decoded.slice(0, colonIdx);
        const pass = decoded.slice(colonIdx + 1);
        const expected = users.get(user);
        if (expected !== undefined && timingSafeEqual(pass, expected)) {
          return null;
        }
      }
    } catch {
      // Invalid base64
    }
  }

  return new Response("Authentication required", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="GD-Index", charset="UTF-8"',
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
