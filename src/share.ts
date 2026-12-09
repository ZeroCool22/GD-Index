import type { DriveFileRaw } from "./types";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBytes(sizeStr?: string, unknownText = "Tamaño desconocido"): string {
  if (!sizeStr) return unknownText;
  const bytes = Number(sizeStr);
  if (!Number.isFinite(bytes) || bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

const GOOGLE_EXPORTS: Record<string, Array<{ label: string; mime: string }>> = {
  "application/vnd.google-apps.document": [
    { label: "PDF", mime: "application/pdf" },
    { label: "DOCX", mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
    { label: "TXT", mime: "text/plain" },
  ],
  "application/vnd.google-apps.spreadsheet": [
    { label: "XLSX", mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" },
    { label: "CSV", mime: "text/csv" },
    { label: "PDF", mime: "application/pdf" },
  ],
  "application/vnd.google-apps.presentation": [
    { label: "PPTX", mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation" },
    { label: "PDF", mime: "application/pdf" },
  ],
  "application/vnd.google-apps.drawing": [
    { label: "PNG", mime: "image/png" },
    { label: "SVG", mime: "image/svg+xml" },
    { label: "PDF", mime: "application/pdf" },
  ],
};

function getPreviewHtml(name: string, mime: string, rawUrl: string, readyText: string): string {
  if (mime.startsWith("video/") || /\.(mp4|mkv|webm|mov|m4v)$/i.test(name)) {
    return `<video controls preload="metadata" src="${escapeHtml(rawUrl)}"></video>`;
  }
  if (mime.startsWith("audio/") || /\.(mp3|flac|wav|ogg|m4a|aac)$/i.test(name)) {
    return `<audio controls preload="metadata" src="${escapeHtml(rawUrl)}"></audio>`;
  }
  if (mime.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(name)) {
    return `<img src="${escapeHtml(rawUrl)}" alt="${escapeHtml(name)}" />`;
  }
  if (mime === "application/pdf" || /\.pdf$/i.test(name)) {
    return `<iframe src="${escapeHtml(rawUrl)}"></iframe>`;
  }
  return `
    <div class="no-preview">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
        <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/>
        <path d="M13 2v7h7"/>
      </svg>
      <p>${escapeHtml(readyText)}</p>
    </div>
  `;
}

export function renderSharePage(
  siteName: string,
  origin: string,
  token: string,
  meta: DriveFileRaw,
  lang: "es" | "en" = "es"
): Response {
  const tr =
    lang === "en"
      ? {
          unknownSize: "Unknown size",
          ready: "File ready to download",
          gdoc: "Google Workspace document — choose a format below to download.",
          download: "Download file",
          downloadShort: "Download",
          m3u: "Open in VLC / MPV (.m3u)",
          copyDirect: "Copy direct link",
          copied: "Copied!",
        }
      : {
          unknownSize: "Tamaño desconocido",
          ready: "Archivo listo para descargar",
          gdoc: "Documento de Google Workspace — elegí el formato para descargar abajo.",
          download: "Descargar archivo",
          downloadShort: "Descargar",
          m3u: "Abrir en VLC / MPV (.m3u)",
          copyDirect: "Copiar enlace directo",
          copied: "¡Copiado!",
        };

  const effectiveName = meta.name || "archivo";
  const effectiveMime =
    meta.mimeType === "application/vnd.google-apps.shortcut" && meta.shortcutDetails?.targetMimeType
      ? meta.shortcutDetails.targetMimeType
      : meta.mimeType;

  const isGoogleDoc =
    effectiveMime.startsWith("application/vnd.google-apps.") &&
    effectiveMime !== "application/vnd.google-apps.folder" &&
    effectiveMime !== "application/vnd.google-apps.shortcut";

  const encodedPath = `${encodeURIComponent(token)}/${encodeURIComponent(effectiveName)}`;
  const rawUrl = `${origin}/dl/${encodedPath}`;
  const dlUrl = `${origin}/dl/${encodedPath}?download=1`;
  const sizeText = isGoogleDoc ? "Google Workspace" : formatBytes(meta.size, tr.unknownSize);

  const isMedia =
    effectiveMime.startsWith("video/") ||
    effectiveMime.startsWith("audio/") ||
    /\.(mp4|mkv|webm|mov|m4v|avi|mp3|flac|wav|ogg|m4a|aac)$/i.test(effectiveName);

  let actionsHtml = "";
  if (isGoogleDoc) {
    const exports = GOOGLE_EXPORTS[effectiveMime] || [{ label: "PDF", mime: "application/pdf" }];
    actionsHtml = exports
      .map(
        (opt) =>
          `<a class="primary-btn" href="${escapeHtml(
            `${rawUrl}?download=1&export=${encodeURIComponent(opt.mime)}`
          )}" download>${escapeHtml(tr.downloadShort)} ${escapeHtml(opt.label)}</a>`
      )
      .join("");
  } else {
    actionsHtml = `
      <a class="primary-btn" href="${escapeHtml(dlUrl)}" download>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="17" height="17">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        ${escapeHtml(tr.download)}
      </a>
      ${isMedia ? `<button class="glass-btn" id="m3uBtn" type="button">${escapeHtml(tr.m3u)}</button>` : ""}
      <button class="glass-btn" id="copyDirectBtn" type="button">${escapeHtml(tr.copyDirect)}</button>
    `;
  }

  const html = `<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(effectiveName)} — ${escapeHtml(siteName)}</title>
  <link rel="icon" type="image/png" href="/icon.png" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet" />
  <style>
    :root {
      --bg: #050508;
      --glass: rgba(0, 0, 0, 0.55);
      --border: rgba(249, 115, 22, 0.2);
      --border-subtle: rgba(255, 255, 255, 0.1);
      --text: #f4f4f5;
      --muted: #a1a1aa;
      --orange-400: #fb923c;
      --orange-500: #f97316;
      --orange-600: #ea580c;
      --amber-300: #fcd34d;
      --amber-500: #f59e0b;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: rgba(249, 115, 22, 0.25); border-radius: 999px; }
    ::-webkit-scrollbar-thumb:hover { background: rgba(249, 115, 22, 0.45); }
    body {
      font-family: "Inter", -apple-system, BlinkMacSystemFont, sans-serif;
      background-color: var(--bg);
      background-image:
        radial-gradient(circle at 18% 0%, rgba(249, 115, 22, 0.12), transparent 42%),
        radial-gradient(circle at 88% 100%, rgba(245, 158, 11, 0.08), transparent 45%),
        linear-gradient(to right, rgba(249, 115, 22, 0.035) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(249, 115, 22, 0.035) 1px, transparent 1px);
      background-size: 100% 100%, 100% 100%, 28px 28px, 28px 28px;
      color: var(--text);
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 20px;
      overflow-x: hidden;
    }
    .card {
      width: 100%; max-width: 880px;
      background: var(--glass);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid var(--border);
      border-radius: 1rem;
      box-shadow: 0 0 40px -12px rgba(249, 115, 22, 0.3);
      overflow: hidden;
    }
    .header {
      padding: 18px 22px;
      border-bottom: 1px solid rgba(249, 115, 22, 0.15);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .brand {
      font-family: "JetBrains Mono", monospace;
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: rgba(251, 146, 60, 0.85);
      margin-bottom: 4px;
    }
    .title {
      font-size: 1.08rem;
      font-weight: 700;
      word-break: break-word;
    }
    .meta {
      font-family: "JetBrains Mono", monospace;
      font-size: 0.78rem;
      color: var(--muted);
      margin-top: 3px;
    }
    .preview {
      padding: 22px;
      background: rgba(0, 0, 0, 0.45);
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 240px;
    }
    .preview video, .preview img { max-width: 100%; max-height: 65vh; border-radius: 0.65rem; outline: none; }
    .preview audio { width: 100%; max-width: 520px; }
    .preview iframe { width: 100%; height: 65vh; border: none; border-radius: 0.65rem; background: #fff; }
    .no-preview { text-align: center; color: var(--muted); padding: 36px 16px; font-family: "JetBrains Mono", monospace; font-size: 0.85rem; }
    .no-preview svg { width: 56px; height: 56px; opacity: 0.45; color: var(--orange-500); margin-bottom: 10px; }
    .footer {
      padding: 18px 22px;
      border-top: 1px solid rgba(249, 115, 22, 0.15);
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      align-items: center;
      justify-content: flex-end;
    }
    .primary-btn {
      background: linear-gradient(to right, var(--orange-600), var(--orange-500), var(--amber-500));
      color: #fff;
      border: none;
      border-radius: 0.5rem;
      padding: 10px 18px;
      font-size: 0.88rem;
      font-weight: 600;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      box-shadow: 0 0 24px -4px rgba(249, 115, 22, 0.65);
      transition: transform 0.15s, filter 0.15s;
    }
    .primary-btn:hover { filter: brightness(1.12); transform: translateY(-1px); }
    .glass-btn {
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid var(--border-subtle);
      color: var(--text);
      border-radius: 0.5rem;
      padding: 10px 16px;
      font-size: 0.84rem;
      font-family: inherit;
      cursor: pointer;
      transition: background 0.15s, border-color 0.15s;
    }
    .glass-btn:hover { background: rgba(249, 115, 22, 0.1); border-color: rgba(249, 115, 22, 0.4); }
    .github-button {
      display: flex;
      align-items: center;
      justify-content: center;
      justify-self: center;
      gap: 9px;
      width: fit-content;
      margin: 14px auto 0;
      padding: 7px 16px;
      color: #e9ebf4;
      font-size: 12px;
      font-weight: 800;
      font-family: inherit;
      background: linear-gradient(135deg, #23242d, #171820);
      border: 1px solid #363746;
      border-radius: 10px;
      box-shadow: inset 0 1px #ffffff0d, 0 7px 17px #0003;
      cursor: pointer;
      transition: background 0.18s, border-color 0.18s, box-shadow 0.18s, transform 0.15s;
    }
    .github-button img { width: 22px; height: 22px; object-fit: contain; filter: drop-shadow(0 0 7px #fff3); }
    .github-button:hover {
      background: linear-gradient(135deg, #30313d, #1d1e28);
      border-color: #696c80;
      box-shadow: 0 9px 22px #0005, 0 0 18px #cfd3ff14;
      transform: translateY(-1px);
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div>
        <div class="brand">SYS // ${escapeHtml(siteName)}</div>
        <div class="title">${escapeHtml(effectiveName)}</div>
        <div class="meta">${escapeHtml(sizeText)} · ${escapeHtml(effectiveMime)}</div>
      </div>
    </div>
    <div class="preview">
      ${isGoogleDoc ? `<div class="no-preview"><p>${escapeHtml(tr.gdoc)}</p></div>` : getPreviewHtml(effectiveName, effectiveMime, rawUrl, tr.ready)}
    </div>
    <div class="footer">
      ${actionsHtml}
    </div>
  </div>
  <button class="github-button" onclick="window.open('https://github.com/ZeroCool22','_blank','noopener')" title="github.com/ZeroCool22">
    <img src="/github.png" alt="" /> <span>By ZeroCool22</span>
  </button>
  <script>
    const copyBtn = document.getElementById("copyDirectBtn");
    if (copyBtn) {
      copyBtn.onclick = async () => {
        await navigator.clipboard.writeText(${JSON.stringify(dlUrl)});
        const prev = copyBtn.textContent;
        copyBtn.textContent = ${JSON.stringify(tr.copied)};
        setTimeout(() => { copyBtn.textContent = prev; }, 2000);
      };
    }
    const m3uBtn = document.getElementById("m3uBtn");
    if (m3uBtn) {
      m3uBtn.onclick = () => {
        const content = "#EXTM3U\\n#EXTINF:-1," + ${JSON.stringify(effectiveName)} + "\\n" + ${JSON.stringify(rawUrl)} + "\\n";
        const blob = new Blob([content], { type: "audio/x-mpegurl" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = ${JSON.stringify(effectiveName.replace(/\.[^.]+$/, "") + ".m3u")};
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      };
    }
  </script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
