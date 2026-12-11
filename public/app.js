const I18N = {
  es: {
    brandHome: "Ir al inicio",
    searchPlaceholder: "Buscar archivos o carpetas... (atajo: /)",
    clearSearch: "Limpiar búsqueda",
    sortTitle: "Ordenar por",
    sortName: "Nombre (A-Z)",
    sortNameDesc: "Nombre (Z-A)",
    sortDate: "Más recientes",
    sortSize: "Mayor tamaño",
    viewToggle: "Cambiar vista (Lista / Grilla)",
    langToggle: "Cambiar idioma (ES / EN)",
    loading: "Cargando...",
    searching: "Buscando...",
    loadError: "Error al cargar",
    emptyFolder: "Esta carpeta está vacía.",
    emptySearch: "No se encontraron archivos con ese nombre.",
    loadMore: "Cargar más",
    itemOne: "elemento",
    itemMany: "elementos",
    searchResults: "Resultados para",
    folder: "Carpeta",
    copyShareTitle: "Copiar enlace para compartir",
    downloadTitle: "Descargar",
    m3uBtn: "Abrir en VLC / MPV",
    m3uTitle: "Descargar playlist .m3u para abrir en VLC / MPV / PotPlayer",
    copyLinkBtn: "Copiar link",
    downloadBtn: "Descargar",
    closeTitle: "Cerrar (Esc)",
    exportAs: "Exportar como",
    loadingImage: "SYS // CARGANDO IMAGEN...",
    errorImage: "ERROR AL CARGAR IMAGEN",
    loadingText: "Cargando contenido...",
    previewTextError: "No se pudo previsualizar este archivo.",
    noPreview: "Sin vista previa disponible. Usá el botón Descargar o Copiar link.",
    toastCopied: "Enlace para compartir copiado",
    toastCopiedTtl: "Enlace copiado",
    sharePrompt: "Elegí el vencimiento del enlace:",
    ttl1h: "1 hora",
    ttl2h: "2 horas",
    ttl24h: "24 horas",
    ttl7d: "7 días",
    ttl0: "Sin vencimiento",
    unitMin: "Minutos",
    unitHour: "Horas",
    unitDay: "Días",
    customCopy: "Copiar",
    invalidTime: "Ingresá un tiempo válido",
    dateLocale: "es-ES",
  },
  en: {
    brandHome: "Go home",
    searchPlaceholder: "Search files or folders... (shortcut: /)",
    clearSearch: "Clear search",
    sortTitle: "Sort by",
    sortName: "Name (A-Z)",
    sortNameDesc: "Name (Z-A)",
    sortDate: "Newest",
    sortSize: "Largest",
    viewToggle: "Toggle view (List / Grid)",
    langToggle: "Switch language (ES / EN)",
    loading: "Loading...",
    searching: "Searching...",
    loadError: "Failed to load",
    emptyFolder: "This folder is empty.",
    emptySearch: "No files found matching that name.",
    loadMore: "Load more",
    itemOne: "item",
    itemMany: "items",
    searchResults: "Results for",
    folder: "Folder",
    copyShareTitle: "Copy share link",
    downloadTitle: "Download",
    m3uBtn: "Open in VLC / MPV",
    m3uTitle: "Download .m3u playlist for VLC / MPV / PotPlayer",
    copyLinkBtn: "Copy link",
    downloadBtn: "Download",
    closeTitle: "Close (Esc)",
    exportAs: "Export as",
    loadingImage: "SYS // LOADING IMAGE...",
    errorImage: "FAILED TO LOAD IMAGE",
    loadingText: "Loading content...",
    previewTextError: "Could not preview this file.",
    noPreview: "No preview available. Use Download or Copy link.",
    toastCopied: "Share link copied",
    toastCopiedTtl: "Link copied",
    sharePrompt: "Choose link expiration:",
    ttl1h: "1 hour",
    ttl2h: "2 hours",
    ttl24h: "24 hours",
    ttl7d: "7 days",
    ttl0: "No expiry",
    unitMin: "Minutes",
    unitHour: "Hours",
    unitDay: "Days",
    customCopy: "Copy",
    invalidTime: "Enter a valid duration",
    dateLocale: "en-US",
  },
};

const state = {
  roots: [],
  currentRoot: null,
  breadcrumbs: [],
  files: [],
  nextPageToken: null,
  sort: "name",
  view: localStorage.getItem("gd_view") || "list",
  lang: localStorage.getItem("gd_lang") || "es",
  searchQuery: "",
  activePreviewUrl: "",
};

function t(key) {
  return (I18N[state.lang] || I18N.es)[key] || key;
}

const els = {
  siteName: document.getElementById("siteName"),
  brandHome: document.getElementById("brandHome"),
  searchInput: document.getElementById("searchInput"),
  clearSearchBtn: document.getElementById("clearSearchBtn"),
  sortSelect: document.getElementById("sortSelect"),
  langToggleBtn: document.getElementById("langToggleBtn"),
  viewToggleBtn: document.getElementById("viewToggleBtn"),
  viewIconGrid: document.getElementById("viewIconGrid"),
  viewIconList: document.getElementById("viewIconList"),
  rootsBar: document.getElementById("rootsBar"),
  breadcrumbs: document.getElementById("breadcrumbs"),
  statusBar: document.getElementById("statusBar"),
  itemCount: document.getElementById("itemCount"),
  fileContainer: document.getElementById("fileContainer"),
  emptyState: document.getElementById("emptyState"),
  emptyText: document.getElementById("emptyText"),
  loadMoreWrap: document.getElementById("loadMoreWrap"),
  loadMoreBtn: document.getElementById("loadMoreBtn"),
  previewModal: document.getElementById("previewModal"),
  modalTitle: document.getElementById("modalTitle"),
  modalMeta: document.getElementById("modalMeta"),
  modalBody: document.getElementById("modalBody"),
  modalM3uBtn: document.getElementById("modalM3uBtn"),
  modalCopyBtn: document.getElementById("modalCopyBtn"),
  modalDownloadBtn: document.getElementById("modalDownloadBtn"),
  modalCloseBtn: document.getElementById("modalCloseBtn"),
  shareModal: document.getElementById("shareModal"),
  shareFileName: document.getElementById("shareFileName"),
  sharePrompt: document.getElementById("sharePrompt"),
  shareOptions: document.getElementById("shareOptions"),
  shareCustomVal: document.getElementById("shareCustomVal"),
  shareCustomUnit: document.getElementById("shareCustomUnit"),
  shareCustomBtn: document.getElementById("shareCustomBtn"),
  shareCloseBtn: document.getElementById("shareCloseBtn"),
  toast: document.getElementById("toast"),
};

const GOOGLE_EXPORT_MAP = {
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

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(t("dateLocale"), {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

function applyLang() {
  document.documentElement.lang = state.lang;
  els.langToggleBtn.textContent = state.lang.toUpperCase();
  els.langToggleBtn.title = t("langToggle");
  els.brandHome.title = t("brandHome");
  els.searchInput.placeholder = t("searchPlaceholder");
  els.clearSearchBtn.title = t("clearSearch");
  els.sortSelect.title = t("sortTitle");
  const opts = els.sortSelect.options;
  if (opts[0]) opts[0].textContent = t("sortName");
  if (opts[1]) opts[1].textContent = t("sortNameDesc");
  if (opts[2]) opts[2].textContent = t("sortDate");
  if (opts[3]) opts[3].textContent = t("sortSize");
  els.viewToggleBtn.title = t("viewToggle");
  els.loadMoreBtn.textContent = t("loadMore");
  els.modalM3uBtn.textContent = t("m3uBtn");
  els.modalM3uBtn.title = t("m3uTitle");
  els.modalCopyBtn.title = t("copyShareTitle");
  els.modalDownloadBtn.title = t("downloadTitle");
  els.modalCloseBtn.title = t("closeTitle");
  els.sharePrompt.textContent = t("sharePrompt");
  els.shareCloseBtn.title = t("closeTitle");
  const ttlLabels = { "3600": t("ttl1h"), "7200": t("ttl2h"), "86400": t("ttl24h"), "604800": t("ttl7d"), "0": t("ttl0") };
  els.shareOptions.querySelectorAll(".share-opt").forEach((btn) => {
    const key = btn.getAttribute("data-ttl");
    if (key && ttlLabels[key]) btn.textContent = ttlLabels[key];
  });
  const uOpts = els.shareCustomUnit.options;
  if (uOpts[0]) uOpts[0].textContent = t("unitMin");
  if (uOpts[1]) uOpts[1].textContent = t("unitHour");
  if (uOpts[2]) uOpts[2].textContent = t("unitDay");
  els.shareCustomBtn.textContent = t("customCopy");
}

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove("hidden");
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => els.toast.classList.add("hidden"), 2400);
}

function getFileCategory(file) {
  if (file.isFolder) return "folder";
  const m = file.mimeType || "";
  if (m.startsWith("video/") || /\.(mp4|mkv|webm|mov|avi|m4v|ts)$/i.test(file.name)) return "video";
  if (m.startsWith("audio/") || /\.(mp3|flac|wav|ogg|m4a|aac)$/i.test(file.name)) return "audio";
  if (m.startsWith("image/") || /\.(png|jpe?g|gif|webp|svg|bmp)$/i.test(file.name)) return "image";
  if (
    m === "application/pdf" ||
    m.startsWith("text/") ||
    m.includes("json") ||
    file.isGoogleDoc ||
    /\.(txt|md|json|js|ts|py|html|css|sh|log|yml|yaml|xml|pdf)$/i.test(file.name)
  ) {
    return "doc";
  }
  return "other";
}

function getIconSvg(cat) {
  switch (cat) {
    case "folder":
      return `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/></svg>`;
    case "video":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>`;
    case "audio":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`;
    case "image":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg>`;
    case "doc":
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/></svg>`;
    default:
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M13 2v7h7"/></svg>`;
  }
}

function applyViewMode() {
  if (state.view === "grid") {
    els.fileContainer.className = "file-grid";
    els.viewIconGrid.classList.add("hidden");
    els.viewIconList.classList.remove("hidden");
  } else {
    els.fileContainer.className = "file-list";
    els.viewIconGrid.classList.remove("hidden");
    els.viewIconList.classList.add("hidden");
  }
}

function renderRoots() {
  els.rootsBar.innerHTML = "";
  if (state.roots.length <= 1) return;
  for (const root of state.roots) {
    const btn = document.createElement("button");
    btn.className = `root-pill ${state.currentRoot?.id === root.id ? "active" : ""}`;
    btn.textContent = root.name;
    btn.onclick = () => selectRoot(root);
    els.rootsBar.appendChild(btn);
  }
}

function renderBreadcrumbs() {
  els.breadcrumbs.innerHTML = "";
  if (state.searchQuery) {
    const span = document.createElement("span");
    span.className = "crumb current";
    span.textContent = `${t("searchResults")} "${state.searchQuery}"`;
    els.breadcrumbs.appendChild(span);
    return;
  }

  state.breadcrumbs.forEach((crumb, idx) => {
    if (idx > 0) {
      const sep = document.createElement("span");
      sep.className = "crumb-sep";
      sep.textContent = "/";
      els.breadcrumbs.appendChild(sep);
    }
    const el = document.createElement("span");
    const isLast = idx === state.breadcrumbs.length - 1;
    el.className = `crumb ${isLast ? "current" : ""}`;
    el.textContent = crumb.name;
    if (!isLast) {
      el.onclick = () => {
        state.breadcrumbs = state.breadcrumbs.slice(0, idx + 1);
        loadFolder(crumb.id);
      };
    }
    els.breadcrumbs.appendChild(el);
  });
}

function buildShareUrl(file) {
  return `${location.origin}/s/${encodeURIComponent(file.id)}/${encodeURIComponent(file.name)}?lang=${state.lang}`;
}

function buildStreamUrl(file, download = false, exportMime = "") {
  const base = `${location.origin}/dl/${encodeURIComponent(file.id)}/${encodeURIComponent(file.name)}`;
  const params = new URLSearchParams();
  if (download) params.set("download", "1");
  if (exportMime) params.set("export", exportMime);
  const qs = params.toString();
  return qs ? `${base}?${qs}` : base;
}

function renderFiles(append = false) {
  if (!append) els.fileContainer.innerHTML = "";

  if (state.files.length === 0) {
    els.emptyState.classList.remove("hidden");
    els.emptyText.textContent = state.searchQuery ? t("emptySearch") : t("emptyFolder");
  } else {
    els.emptyState.classList.add("hidden");
  }

  els.itemCount.textContent = `${state.files.length} ${state.files.length === 1 ? t("itemOne") : t("itemMany")}`;
  els.loadMoreWrap.classList.toggle("hidden", !state.nextPageToken);

  const itemsToRender = append ? state.files.slice(els.fileContainer.children.length) : state.files;

  for (const file of itemsToRender) {
    const cat = getFileCategory(file);
    const row = document.createElement("div");
    const isGridImg = state.view === "grid" && cat === "image";
    row.className = `file-row${isGridImg ? " has-thumb" : ""}`;

    const dlUrl = buildStreamUrl(file, true, file.isGoogleDoc ? "application/pdf" : "");
    const rawUrl = buildStreamUrl(file, false, file.isGoogleDoc ? "application/pdf" : "");
    const shareUrl = buildShareUrl(file);
    const thumbHtml = isGridImg
      ? `<img class="grid-thumb" src="/thumb/${encodeURIComponent(file.id)}" loading="lazy" alt="" onerror="this.remove();this.parentElement.classList.remove('has-thumb')" />`
      : "";

    const sizeIcon = `<svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/><path d="M3 12c0 1.66 4 3 9 3s9-1.34 9-3"/></svg>`;
    const folderMetaIcon = `<svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`;
    const dateIcon = `<svg class="meta-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`;
    const linkIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;
    const dlIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

    row.innerHTML = `
      ${thumbHtml}
      <div class="file-icon ${cat}">${getIconSvg(cat)}</div>
      <div class="file-name" title="${file.name.replace(/"/g, "&quot;")}">${file.name}</div>
      <div class="file-meta size-col">${file.isFolder ? folderMetaIcon : sizeIcon}<span>${file.isFolder ? t("folder") : formatBytes(file.size)}</span></div>
      <div class="file-meta date-col">${dateIcon}<span>${formatDate(file.modifiedTime)}</span></div>
      <div class="row-actions">
        <button class="action-chip icon-only copy-btn" title="${t("copyShareTitle")}">${linkIcon}</button>
        ${
          file.isFolder
            ? ""
            : `<a class="action-chip icon-only dl-btn" href="${dlUrl}" download title="${t("downloadTitle")}">${dlIcon}</a>`
        }
      </div>
    `;

    row.onclick = (e) => {
      if (e.target.closest(".row-actions")) return;
      if (file.isFolder) {
        state.searchQuery = "";
        els.searchInput.value = "";
        els.clearSearchBtn.classList.add("hidden");
        state.breadcrumbs.push({ id: file.id, name: file.name });
        loadFolder(file.id);
      } else {
        openPreview(file, rawUrl, dlUrl, shareUrl);
      }
    };

    const copyBtn = row.querySelector(".copy-btn");
    if (copyBtn) {
      copyBtn.onclick = (e) => {
        e.stopPropagation();
        openShareModal(file);
      };
    }

    els.fileContainer.appendChild(row);
  }
}

async function openPreview(file, rawUrl, dlUrl, shareUrl) {
  const cat = getFileCategory(file);
  state.activePreviewFile = file;
  state.activePreviewUrl = shareUrl || rawUrl;
  state.activeRawUrl = rawUrl;
  state.activeFileName = file.name;
  els.modalTitle.textContent = file.name;
  els.modalMeta.textContent = `${file.mimeType} · ${formatBytes(file.size)}`;
  els.modalDownloadBtn.href = dlUrl;
  els.modalM3uBtn.classList.toggle("hidden", cat !== "video" && cat !== "audio");
  els.modalBody.innerHTML = "";

  if (file.isGoogleDoc) {
    const exports = GOOGLE_EXPORT_MAP[file.mimeType] || [{ label: "PDF", mime: "application/pdf" }];
    const wrap = document.createElement("div");
    wrap.className = "export-grid";
    exports.forEach((opt) => {
      const a = document.createElement("a");
      a.className = "primary-btn";
      a.href = buildStreamUrl(file, true, opt.mime);
      a.download = "";
      a.textContent = `${t("exportAs")} ${opt.label}`;
      wrap.appendChild(a);
    });
    els.modalBody.appendChild(wrap);
  } else if (cat === "video") {
    const video = document.createElement("video");
    video.controls = true;
    video.autoplay = true;
    video.src = rawUrl;
    els.modalBody.appendChild(video);
  } else if (cat === "audio") {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.autoplay = true;
    audio.src = rawUrl;
    els.modalBody.appendChild(audio);
  } else if (cat === "image") {
    const loader = document.createElement("span");
    loader.className = "hud-sys-label";
    loader.textContent = t("loadingImage");
    els.modalBody.appendChild(loader);
    const img = document.createElement("img");
    img.style.display = "none";
    img.onload = () => {
      loader.remove();
      img.style.display = "block";
    };
    img.onerror = () => {
      loader.textContent = t("errorImage");
    };
    img.src = rawUrl;
    img.alt = file.name;
    els.modalBody.appendChild(img);
  } else if (file.mimeType === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const iframe = document.createElement("iframe");
    iframe.src = rawUrl;
    els.modalBody.appendChild(iframe);
  } else if (cat === "doc" && (file.size === null || file.size < 2 * 1024 * 1024)) {
    const pre = document.createElement("pre");
    pre.textContent = t("loadingText");
    els.modalBody.appendChild(pre);
    try {
      const res = await fetch(rawUrl);
      pre.textContent = await res.text();
    } catch {
      pre.textContent = t("previewTextError");
    }
  } else {
    const msg = document.createElement("p");
    msg.style.color = "var(--text-muted)";
    msg.textContent = t("noPreview");
    els.modalBody.appendChild(msg);
  }

  els.previewModal.classList.remove("hidden");
}

function closePreview() {
  els.previewModal.classList.add("hidden");
  els.modalBody.innerHTML = "";
}

async function loadFolder(folderId, pageToken = null) {
  if (!pageToken) {
    els.itemCount.textContent = t("loading");
    state.files = [];
  }
  renderBreadcrumbs();
  const params = new URLSearchParams({ folderId, sort: state.sort });
  if (pageToken) params.set("pageToken", pageToken);

  const res = await fetch(`/api/list?${params.toString()}`);
  const data = await res.json();
  if (data.error) {
    showToast(`Error: ${data.error}`);
    els.itemCount.textContent = t("loadError");
    return;
  }

  state.files = pageToken ? [...state.files, ...data.files] : data.files;
  state.nextPageToken = data.nextPageToken;
  renderFiles(!!pageToken);
}

async function runSearch(query, pageToken = null) {
  state.searchQuery = query;
  if (!pageToken) {
    els.itemCount.textContent = t("searching");
    state.files = [];
  }
  renderBreadcrumbs();
  const params = new URLSearchParams({ q: query });
  if (pageToken) params.set("pageToken", pageToken);

  const res = await fetch(`/api/search?${params.toString()}`);
  const data = await res.json();
  if (data.error) {
    showToast(`Error: ${data.error}`);
    return;
  }

  state.files = pageToken ? [...state.files, ...data.files] : data.files;
  state.nextPageToken = data.nextPageToken;
  renderFiles(!!pageToken);
}

function selectRoot(root) {
  state.currentRoot = root;
  state.searchQuery = "";
  els.searchInput.value = "";
  els.clearSearchBtn.classList.add("hidden");
  state.breadcrumbs = [{ id: root.id, name: root.name }];
  renderRoots();
  loadFolder(root.id);
}

async function init() {
  applyLang();
  applyViewMode();
  const res = await fetch("/api/config");
  const cfg = await res.json();
  if (cfg.error) {
    showToast(cfg.error);
    return;
  }
  const title = cfg.siteName || "GD-Index";
  const parts = title.split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) {
    els.siteName.innerHTML = `${parts[0]} <span class="accent-word">${parts.slice(1).join(" ")}</span>`;
  } else {
    els.siteName.textContent = title;
  }
  document.title = title;
  state.roots = cfg.roots || [];
  if (state.roots.length > 0) {
    selectRoot(state.roots[0]);
  }
}

// Events
els.brandHome.onclick = () => state.currentRoot && selectRoot(state.currentRoot);

els.sortSelect.onchange = () => {
  state.sort = els.sortSelect.value;
  if (state.searchQuery) return;
  const current = state.breadcrumbs[state.breadcrumbs.length - 1];
  if (current) loadFolder(current.id);
};

els.langToggleBtn.onclick = () => {
  state.lang = state.lang === "es" ? "en" : "es";
  localStorage.setItem("gd_lang", state.lang);
  applyLang();
  renderBreadcrumbs();
  renderFiles(false);
};

els.viewToggleBtn.onclick = () => {
  state.view = state.view === "list" ? "grid" : "list";
  localStorage.setItem("gd_view", state.view);
  applyViewMode();
  renderFiles(false);
};

let searchTimer;
els.searchInput.addEventListener("input", () => {
  const val = els.searchInput.value.trim();
  els.clearSearchBtn.classList.toggle("hidden", !val);
  clearTimeout(searchTimer);
  if (!val) {
    state.searchQuery = "";
    const current = state.breadcrumbs[state.breadcrumbs.length - 1];
    if (current) loadFolder(current.id);
    return;
  }
  searchTimer = setTimeout(() => runSearch(val), 400);
});

els.clearSearchBtn.onclick = () => {
  els.searchInput.value = "";
  els.clearSearchBtn.classList.add("hidden");
  state.searchQuery = "";
  const current = state.breadcrumbs[state.breadcrumbs.length - 1];
  if (current) loadFolder(current.id);
};

els.loadMoreBtn.onclick = () => {
  if (!state.nextPageToken) return;
  if (state.searchQuery) {
    runSearch(state.searchQuery, state.nextPageToken);
  } else {
    const current = state.breadcrumbs[state.breadcrumbs.length - 1];
    if (current) loadFolder(current.id, state.nextPageToken);
  }
};

els.modalCloseBtn.onclick = closePreview;
els.previewModal.onclick = (e) => {
  if (e.target === els.previewModal) closePreview();
};
function openShareModal(file) {
  state.shareTarget = file;
  els.shareFileName.textContent = file.name;
  els.shareModal.classList.remove("hidden");
}

function closeShareModal() {
  els.shareModal.classList.add("hidden");
  state.shareTarget = null;
}

els.shareCloseBtn.onclick = closeShareModal;
els.shareModal.onclick = (e) => {
  if (e.target === els.shareModal) closeShareModal();
};

async function generateAndCopyShare(file, ttl, label) {
  closeShareModal();
  try {
    const res = await fetch(`/api/share?id=${encodeURIComponent(file.id)}&ttl=${ttl}`);
    const data = await res.json();
    if (data.error || !data.token) {
      showToast(`Error: ${data.error || "share failed"}`);
      return;
    }
    const url = `${location.origin}/s/${encodeURIComponent(data.token)}/${encodeURIComponent(file.name)}?lang=${state.lang}`;
    await navigator.clipboard.writeText(url);
    showToast(`${t("toastCopiedTtl")} (${label})`);
  } catch {
    showToast("Error al generar enlace");
  }
}

els.shareOptions.querySelectorAll(".share-opt").forEach((btn) => {
  btn.onclick = () => {
    const file = state.shareTarget;
    if (!file) return;
    const ttl = Number(btn.getAttribute("data-ttl") || "0");
    generateAndCopyShare(file, ttl, btn.textContent);
  };
});

els.shareCustomBtn.onclick = () => {
  const file = state.shareTarget;
  if (!file) return;
  const val = Number(els.shareCustomVal.value);
  const unit = Number(els.shareCustomUnit.value);
  if (!Number.isFinite(val) || val <= 0) {
    showToast(t("invalidTime"));
    return;
  }
  const unitLabel = els.shareCustomUnit.options[els.shareCustomUnit.selectedIndex]?.textContent || "";
  generateAndCopyShare(file, Math.floor(val * unit), `${val} ${unitLabel.toLowerCase()}`);
};

els.shareCustomVal.addEventListener("keydown", (e) => {
  if (e.key === "Enter") els.shareCustomBtn.click();
});

els.modalCopyBtn.onclick = () => {
  if (state.activePreviewFile) openShareModal(state.activePreviewFile);
};

els.modalM3uBtn.onclick = () => {
  if (!state.activeRawUrl) return;
  const content = `#EXTM3U\n#EXTINF:-1,${state.activeFileName || "Stream"}\n${state.activeRawUrl}\n`;
  const blob = new Blob([content], { type: "audio/x-mpegurl" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `${(state.activeFileName || "stream").replace(/\.[^.]+$/, "")}.m3u`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeShareModal();
    closePreview();
  }
  if (e.key === "/" && document.activeElement !== els.searchInput) {
    e.preventDefault();
    els.searchInput.focus();
  }
});

init();
