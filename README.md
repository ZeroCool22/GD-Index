<p align="center"><img width="850" height="213" alt="GD Index Github readme" src="https://github.com/user-attachments/assets/6c99f49b-f28e-4587-b831-0efb5af507bd" /></p>

<p align="center">https://github.com/user-attachments/assets/69a310ab-fe16-4b9e-8c8d-a58093b7d0d0</p>

# GD-Index (Cloudflare Workers + Google Drive API v3)

<p align="left">
  <a href="#english"><img src="https://i.imgur.com/5pMWd0V.png" alt="English" width="32" /></a>&nbsp;&nbsp;<a href="#spanish"><img src="https://i.imgur.com/MK5EPMW.png" alt="Español" width="32" /></a>
</p>

---

<a id="english"></a>

## English

Modern **Google Drive Index** running 100% serverless on **Cloudflare Workers**, featuring a **Cyberpunk Orange HUD** interface, `Range` streaming, `.m3u` playlist launcher for VLC/MPV/PotPlayer, grid image thumbnails, **ES / EN** language toggle, and **AES-GCM** encrypted share links.

### ✨ Features

- ⚡ **100% Serverless on Cloudflare Workers:** no VPS, no local server running on your PC, free up to 100,000 requests/day.
- 🔒 **Privacy & Security:**
  - 🔑 Optional **HTTP Basic Auth** (`REQUIRE_AUTH = "true"`) protecting the index, folders, and search.
  - 🔐 **AES-GCM Encrypted Share Links (`/s/<token>`):** share individual files or **entire folders** (with nested subfolders) isolated from the rest of your Drive, without exposing credentials or requiring login.
  - ⏳ **Stateless Link Expiration:** set presets (`1h`, `2h`, `24h`, `7d`, `No expiry`) or a **custom duration** (minutes/hours/days) signed inside the AES-GCM token — includes a live countdown timer, info popover, and automatic `410 Gone` cutoff with zero KV/database overhead.
- 🚀 **Streaming & Downloads:**
  - 🎬 Full `Range` header support (video seeking and multi-connection download managers like IDM/JDownloader/FDM).
  - 🎵 On-the-fly `.m3u` playlist generator to open MKVs with `E-AC-3` / `DTS` audio and multiple audio/subtitle tracks directly in **VLC, MPV, or PotPlayer**.
  - 📄 Google Docs, Sheets, Slides, and Drawings export (PDF, DOCX, XLSX, PPTX, CSV, PNG, SVG).
- 🟠 **HUD Interface:**
  - 🖼️ List & Grid views with lazy-loaded thumbnails (`/thumb/`).
  - 🔎 Global search, sorting, multiple root drives/folders (`DRIVE_ROOTS`), local image caching, and **ES / EN** switcher.
- 🎛️ **Playback compatibility:**
  - in-browser preview works best with **H.264 + AAC** inside **MP4** or **WebM** — the only combo every browser decodes. MKV, HEVC, `DTS`/`E-AC-3` or multi-track releases may not play inside the browser; for those use the `.m3u` button (**VLC / MPV / PotPlayer**) or download. The worker streams them with full `Range` support either way.

### Prerequisites

- [Node.js](https://nodejs.org/) 20+ and [pnpm](https://pnpm.io/)
- Free [Cloudflare](https://dash.cloudflare.com/) account
- [Google Cloud Console](https://console.cloud.google.com/) account

### Setup & Deployment (5 minutes)

#### 1. Clone & install dependencies
```powershell
git clone https://github.com/ZeroCool22/GD-Index.git
cd GD-Index
pnpm install
```

#### 2. Get Google Cloud credentials
1. Go to [Google Cloud Console](https://console.cloud.google.com/) and create a new project.
2. Go to **APIs & Services → Library**, search for **Google Drive API**, and click **Enable**.
3. Open **Google Auth Platform → Get Started**:
   - Enter an app name and your email.
   - Under **Audience**, select **External** and create.
   - Under **Branding**, save the required contact fields (if prompted for a domain to publish, add `workers.dev` or your `*.workers.dev` subdomain under *Authorized domains* and placeholder URLs under *App domain*).
   - Go back to **Audience** and click **Publish app** *(important: if left in "Testing", your refresh token expires every 7 days)*.
4. Go to **Clients → Create client**:
   - Application type: **Web application**
   - Under **Authorized redirect URIs**, add exactly:
     ```text
     http://localhost:8989/callback
     ```
   - Copy your **Client ID** and **Client Secret**.

#### 3. Generate `GOOGLE_REFRESH_TOKEN`
Run the included local helper script:
```powershell
pnpm run token
```
Paste your `Client ID` and `Client Secret`, open the URL printed in the terminal, authorize your Google Drive account *(if "Google hasn't verified this app" appears, click **Advanced → Go to GD-Index (unsafe)**)*, and copy the **`GOOGLE_REFRESH_TOKEN`**.

#### 4. Configure `wrangler.toml`
Edit the variables in `wrangler.toml`:
- `SITE_NAME`: title of your index.
- `DRIVE_ROOTS`: comma-separated `"Name:folderId"` roots (e.g. `"My Drive:root,Movies:1AbCdEf..."`).
- `REQUIRE_AUTH`: `"true"` to require username/password on the index, `"false"` to leave it open.
- `ALLOW_PUBLIC_FILE_LINKS`: `"true"` to allow encrypted `/s/` and `/dl/` share links without login.

#### 5. Upload secrets & deploy to Cloudflare
```powershell
pnpm exec wrangler login
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put GOOGLE_REFRESH_TOKEN
pnpm exec wrangler secret put ENCRYPTION_KEY
```
If `REQUIRE_AUTH = "true"`, add your users (`user:pass`, comma-separated for multiple):
```powershell
pnpm exec wrangler secret put AUTH_USERS
```
Finally, deploy:
```powershell
pnpm deploy
```

#### Local Development
Copy `.dev.vars.example` to `.dev.vars`, fill in your credentials, and run:
```powershell
pnpm dev
```
It will start on `http://localhost:8787`.

---

<a id="spanish"></a>

## Español

Índice moderno para **Google Drive** corriendo 100% serverless en **Cloudflare Workers**, con interfaz **Cyberpunk Orange HUD**, streaming con soporte de `Range`, reproductor `.m3u` para VLC/MPV/PotPlayer, miniaturas en vista grilla, soporte bilingüe (**ES / EN**) y links compartidos encriptados con **AES-GCM**.

### ✨ Características

- ⚡ **100% Serverless en Cloudflare Workers:** sin VPS, sin servidores corriendo en tu PC, gratis hasta 100.000 requests/día.
- 🔒 **Privacidad y Seguridad:**
  - 🔑 Login opcional con **HTTP Basic Auth** (`REQUIRE_AUTH = "true"`) protegiendo el índice, carpetas y búsqueda.
  - 🔐 **Links compartidos (`/s/<token>`)** encriptados con **AES-GCM**: compartí archivos individuales o **carpetas enteras** (con subcarpetas) aislados del resto de tu Drive, sin contraseña y sin filtrar credenciales.
  - ⏳ **Vencimiento de enlaces (100% stateless):** elegí presets (`1h`, `2h`, `24h`, `7d`, `Sin vencimiento`) o un **tiempo personalizado** (minutos/horas/días) firmado dentro del mismo token AES-GCM — incluye cuenta regresiva en vivo, popover informativo (`?`) y corte automático `410 Gone` sin usar KV ni base de datos.
- 🚀 **Streaming y Descargas:**
  - 🎬 Soporte completo de cabeceras `Range` (adelantar/retroceder videos y compatibilidad con aceleradores como IDM/JDownloader/FDM).
  - 🎵 Generador de playlist `.m3u` al vuelo para abrir MKVs con audio `E-AC-3` / `DTS` y múltiples pistas/subtítulos directo en **VLC, MPV o PotPlayer**.
  - 📄 Exportación de Google Docs, Sheets, Slides y Drawings (PDF, DOCX, XLSX, PPTX, CSV, PNG, SVG).
- 🟠 **Interfaz HUD:**
  - 🖼️ Vista Lista y Grilla con miniaturas lazy-loaded (`/thumb/`).
  - 🔎 Búsqueda global, ordenamiento, múltiples unidades/carpetas raíz (`DRIVE_ROOTS`), caché local de imágenes y selector **ES / EN**.
- 🎛️ **Compatibilidad de reproducción:**
  - La vista previa en el navegador funciona mejor con **H.264 + AAC** dentro de **MP4** o **WebM** — el único combo que decodifican todos los browsers. Los MKV, HEVC, audio `DTS`/`E-AC-3` o releases multi-pista pueden no reproducirse en el navegador; para esos usá el botón `.m3u` (**VLC / MPV / PotPlayer**) o descargá. El worker los streamea igual con soporte completo de `Range`.

### Requisitos previos

- [Node.js](https://nodejs.org/) 20+ y [pnpm](https://pnpm.io/)
- Cuenta gratuita de [Cloudflare](https://dash.cloudflare.com/)
- Cuenta de [Google Cloud Console](https://console.cloud.google.com/)

### Instalación y Despliegue (5 minutos)

#### 1. Clonar e instalar dependencias
```powershell
git clone https://github.com/ZeroCool22/GD-Index.git
cd GD-Index
pnpm install
```

#### 2. Obtener credenciales en Google Cloud
1. Entrá a [Google Cloud Console](https://console.cloud.google.com/) y creá un proyecto nuevo.
2. Andá a **APIs & Services → Library**, buscá **Google Drive API** y dale a **Habilitar**.
3. Entrá a **Google Auth Platform → Comenzar**:
   - Completá nombre de la app y tu mail.
   - En **Público**, elegí **Externo** y crealo.
   - En **Información de la marca**, guardá los datos obligatorios (si te pide dominio para publicar, agregá `workers.dev` o tu subdominio `*.workers.dev` en *Dominios autorizados* y URLs de ejemplo en *Dominio de la app*).
   - Volvé a **Público** y tocá **Publicar app** *(importante: si la dejás en "Prueba", el refresh token vence cada 7 días)*.
4. Andá a **Clientes → Crear cliente**:
   - Tipo: **Aplicación web**
   - En **URI de redireccionamiento autorizados**, agregá exactamente:
     ```text
     http://localhost:8989/callback
     ```
   - Copiá tu **Client ID** y **Client Secret**.

#### 3. Generar el `GOOGLE_REFRESH_TOKEN`
Ejecutá el script local incluido:
```powershell
pnpm run token
```
Pegá tu `Client ID` y `Client Secret`, abrí la URL que imprime la terminal, autorizá tu cuenta de Google Drive *(si aparece "Google no verificó esta app", tocá **Configuración avanzada → Ir a GD-Index**)* y copiá el **`GOOGLE_REFRESH_TOKEN`**.

#### 4. Configurar `wrangler.toml`
Editá las variables en `wrangler.toml` según lo que necesites:
- `SITE_NAME`: nombre de tu índice.
- `DRIVE_ROOTS`: unidades/carpetas raíz en formato `"Nombre:ID"` separadas por coma (ej. `"Mi Drive:root,Pelis:1AbCdEf..."`).
- `REQUIRE_AUTH`: `"true"` para pedir usuario/contraseña al entrar al índice, `"false"` para dejarlo abierto.
- `ALLOW_PUBLIC_FILE_LINKS`: `"true"` para permitir que los links `/s/` y `/dl/` encriptados funcionen sin contraseña.

#### 5. Subir secretos y desplegar en Cloudflare
```powershell
pnpm exec wrangler login
pnpm exec wrangler secret put GOOGLE_CLIENT_ID
pnpm exec wrangler secret put GOOGLE_CLIENT_SECRET
pnpm exec wrangler secret put GOOGLE_REFRESH_TOKEN
pnpm exec wrangler secret put ENCRYPTION_KEY
```
Si activaste `REQUIRE_AUTH = "true"`, cargá tus usuarios (`usuario:clave`, separados por coma si hay varios):
```powershell
pnpm exec wrangler secret put AUTH_USERS
```
Por último, desplegá:
```powershell
pnpm deploy
```

#### Desarrollo local
Copiá `.dev.vars.example` a `.dev.vars`, completá tus credenciales y corré:
```powershell
pnpm dev
```
Se abrirá en `http://localhost:8787`.
