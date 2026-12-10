// Herramienta (probe): mock server para screenshots de GD-Index.
// Sirve public/ real + APIs falsas (/api/config, /api/list, /api/search, /thumb, /dl).
// Uso: node probe/mock-server.mjs  -> http://localhost:8137
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join } from "node:path";

const PORT = 8137;
const PUB = new URL("../public/", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const PUB_DIR = join(process.cwd(), "public");
const ASSETS = join(process.cwd(), "probe", "assets-src");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".txt": "text/plain; charset=utf-8",
};

const FILES = {
  root: [
    { id: "f-peliculas", name: "Peliculas", mimeType: "application/vnd.google-apps.folder", size: null, modifiedTime: "2026-11-20T10:12:00Z", isFolder: true, isGoogleDoc: false },
    { id: "f-docs", name: "Documentos", mimeType: "application/vnd.google-apps.folder", size: null, modifiedTime: "2026-10-03T08:41:00Z", isFolder: true, isGoogleDoc: false },
    { id: "v-blade", name: "Blade Runner 2049 (2017) [2160p WEB-DL].mkv", mimeType: "video/x-matroska", size: 26_800_000_000, modifiedTime: "2026-11-02T22:15:00Z", isFolder: false, isGoogleDoc: false },
    { id: "v-dune", name: "Dune_ Parte Dos (2024) [1080p].mkv", mimeType: "video/x-matroska", size: 14_200_000_000, modifiedTime: "2026-09-14T19:03:00Z", isFolder: false, isGoogleDoc: false },
    { id: "a-flac", name: "Pink Floyd - Dark Side of the Moon.flac", mimeType: "audio/flac", size: 950_000_000, modifiedTime: "2026-08-01T12:00:00Z", isFolder: false, isGoogleDoc: false },
    { id: "i-br", name: "poster-blade-runner.jpg", mimeType: "image/jpeg", size: 3_200_000, modifiedTime: "2026-11-02T22:20:00Z", isFolder: false, isGoogleDoc: false },
    { id: "i-dune", name: "poster-dune.jpg", mimeType: "image/jpeg", size: 2_800_000, modifiedTime: "2026-09-14T19:10:00Z", isFolder: false, isGoogleDoc: false },
    { id: "i-neon", name: "wallpaper-hud-neon.jpg", mimeType: "image/jpeg", size: 4_100_000, modifiedTime: "2026-07-22T15:45:00Z", isFolder: false, isGoogleDoc: false },
    { id: "i-city", name: "los-angeles-2049.jpg", mimeType: "image/jpeg", size: 3_700_000, modifiedTime: "2026-06-30T09:20:00Z", isFolder: false, isGoogleDoc: false },
    { id: "t-notas", name: "notas-reunion.txt", mimeType: "text/plain", size: 4_096, modifiedTime: "2026-11-28T07:55:00Z", isFolder: false, isGoogleDoc: false },
  ],
  "f-peliculas": [
    { id: "v-arrival", name: "Arrival (2016) [2160p].mkv", mimeType: "video/x-matroska", size: 21_400_000_000, modifiedTime: "2026-05-11T21:30:00Z", isFolder: false, isGoogleDoc: false },
    { id: "v-heat", name: "Heat (1995) [1080p].mkv", mimeType: "video/x-matroska", size: 12_900_000_000, modifiedTime: "2026-04-02T18:00:00Z", isFolder: false, isGoogleDoc: false },
    { id: "f-subs", name: "Subtitulos", mimeType: "application/vnd.google-apps.folder", size: null, modifiedTime: "2026-04-02T18:05:00Z", isFolder: true, isGoogleDoc: false },
  ],
  "f-docs": [
    { id: "g-doc", name: "Presupuesto 2026", mimeType: "application/vnd.google-apps.spreadsheet", size: null, modifiedTime: "2026-11-30T11:11:00Z", isFolder: false, isGoogleDoc: true },
    { id: "t-readme", name: "README.txt", mimeType: "text/plain", size: 2_048, modifiedTime: "2026-03-15T10:00:00Z", isFolder: false, isGoogleDoc: false },
  ],
  "f-subs": [
    { id: "t-srt", name: "blade-runner-2049.es.srt", mimeType: "text/plain", size: 98_000, modifiedTime: "2026-11-02T22:25:00Z", isFolder: false, isGoogleDoc: false },
  ],
};

const ROOTS = [
  { index: 0, name: "Mi Drive", id: "root" },
  { index: 1, name: "Peliculas", id: "f-peliculas" },
];

const ALL = Object.values(FILES).flat();
const byId = (id) => ALL.find((f) => f.id === id);

// ids de video/imagen -> archivo de demo en assets-src
const DEMO_MEDIA = {
  "v-blade": "demo.mp4",
  "v-dune": "demo.mp4",
  "v-arrival": "demo.mp4",
  "v-heat": "demo.mp4",
  "a-flac": "demo.mp4",
  "i-br": "poster-br.jpg",
  "i-dune": "poster-dune.jpg",
  "i-neon": "poster-neon.jpg",
  "i-city": "poster-city.jpg",
};

function json(res, obj) {
  res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(obj));
}

function sortFiles(list, sort) {
  const l = [...list];
  if (sort === "date") l.sort((a, b) => (b.modifiedTime > a.modifiedTime ? 1 : -1));
  else if (sort === "size") l.sort((a, b) => (b.size || 0) - (a.size || 0));
  else if (sort === "name_desc") l.sort((a, b) => b.name.localeCompare(a.name));
  else l.sort((a, b) => a.name.localeCompare(b.name));
  return l;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const p = url.pathname;

  if (p === "/api/config") return json(res, { siteName: "GD-Index", roots: ROOTS });

  if (p === "/api/list") {
    const folderId = url.searchParams.get("folderId") || "root";
    const sort = url.searchParams.get("sort") || "name";
    const files = sortFiles(FILES[folderId] || [], sort);
    return json(res, { files, nextPageToken: null });
  }

  if (p === "/api/search") {
    const q = (url.searchParams.get("q") || "").toLowerCase();
    const files = sortFiles(ALL.filter((f) => f.name.toLowerCase().includes(q)), "name");
    return json(res, { files, nextPageToken: null });
  }

  if (p.startsWith("/thumb/")) {
    const id = decodeURIComponent(p.slice(7).split("/")[0]);
    const f = DEMO_MEDIA[id];
    if (!f) { res.writeHead(404); return res.end(); }
    const data = await readFile(join(ASSETS, f));
    res.writeHead(200, { "content-type": MIME[".jpg"], "cache-control": "max-age=3600" });
    return res.end(data);
  }

  if (p.startsWith("/dl/")) {
    const id = decodeURIComponent(p.slice(4).split("/")[0]);
    const f = byId(id);
    if (f && DEMO_MEDIA[id]) {
      const data = await readFile(join(ASSETS, DEMO_MEDIA[id]));
      const isVideo = DEMO_MEDIA[id].endsWith(".mp4");
      res.writeHead(200, { "content-type": isVideo ? MIME[".mp4"] : MIME[".jpg"], "accept-ranges": "bytes" });
      return res.end(data);
    }
    if (f && f.id === "t-notas") {
      const txt = "NOTAS REUNION - 28/11/2026\n\n- Deploy GD-Index en workers.dev\n- Activar links AES-GCM\n- Probar .m3u con VLC\n";
      res.writeHead(200, { "content-type": MIME[".txt"] });
      return res.end(txt);
    }
    res.writeHead(404);
    return res.end("not found");
  }

  // Estáticos de public/
  try {
    let file = p === "/" ? "/index.html" : p;
    const data = await readFile(join(PUB_DIR, file));
    res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});

server.listen(PORT, () => console.log(`mock GD-Index en http://localhost:${PORT}`));
