# SPEC — GD-Index launch film

GOAL: que un dev vea la cara cyberpunk del índice y quiera clonarlo del repo.
OUTPUT: HyperFrames, 1920x1080, 30 fps.
TIME: 35 s × 30 = 1050 frames. Música synthwave 100 BPM → beat 0.6 s (18 frames); cortes on-beat.

LOOK:
- ground: #050508 (el --bg-base del producto), sin texturas extra; en escenas de UI el screenshot ES el fondo.
- ink: #f4f4f5 (texto), #a1a1aa (muted).
- accent: #f97316 / #fb923c → gradiente al #fcd34d solo en el wordmark y en 1 label por escena. El naranja se rationa: un hito por plano.
- display: Inter 700/900, 96 px (wordmark), -2% tracking; labels mono: JetBrains Mono 500, 28–34 px, caps, tracking +4%.
- medio: product UI real (screenshots 1920×1080) a escala 1.0 con punch-ins a 1.6–2.2×; scanline de 3 px al 8% de opacidad como treatment de HUD (el producto ya es HUD).
- luz: sin glow extra; contact shadow 0 8px 24px rgba(0,0,0,.55) en callouts. Grano 0%. Viñeta 0% (el HUD ya es oscuro).

OBJECTS: screenshots reales (01-lista, 02-grilla, 03-busqueda, 04-modal-video, 05-english), icon.png del producto, cursor SVG grande (5% del frame).

MOTION:
- enter: power4.out 0.18 s (labels), 0.3 s (imágenes).
- camera: power2.inOut 0.5 s pushes/punch-ins; hold ≥1.2 s tras llegar.
- exit: power2.in 0.25 s o corte seco on-beat.
- typing del boot: steps(1) por carácter, 0.05 s/char.
- nada de fade+slide genérico; todo entra por causa (cursor, boot, corte).

SHOTS (frame range ≈ segundos):
1. 0.0–2.5 boot: negro; "SYS // DRIVE INDEXER" se tipea (mono naranja); scanline barre; flash 4 frames de 01-lista. Sound: boot beep +whoosh.
2. 2.5–6.0 reveal: wordmark "GD INDEX" (INDEX en gradiente naranja) entra con power4; debajo "TU GOOGLE DRIVE · 100% SERVERLESS". Handoff: zoom into el wordmark → crossfade a la UI.
3. 6.0–11.0 serverless: 01-lista full-frame, push-in 1.0→1.25 hacia topbar; label mono "CLOUDFLARE WORKERS · 0 SERVIDORES" (ventana 7.5–10.5). Handoff: corte on-beat.
4. 11.0–16.0 búsqueda: 03-busqueda; punch-in 2× al search input + breadcrumb "Resultados para"; cursor entra y click causa el corte; label "BÚSQUEDA GLOBAL".
5. 16.0–21.0 grilla: 02-grilla; pan diagonal sobre las miniaturas; label "VISTA GRILLA + MINIATURAS".
6. 21.0–26.5 streaming: 04-modal-video; punch-in al botón "Abrir en VLC / MPV"; label "STREAMING RANGE · .M3U AL VUELO"; el video del modal hace un micro-shake de playback (scale 1.0→1.02).
7. 26.5–30.5 payoff: 05-english; línea grande "EN ESPAÑOL O INGLÉS. COMO QUIERAS."; corte on-beat.
8. 30.5–32.0 claim: negro; "OPEN SOURCE. ARMALO EN 5 MINUTOS."
9. 32.0–35.0 end card: icon.png + wordmark wipes in; "github.com/ZeroCool22/GD-Index" como CTA; hold 2 s.

BANNED: void con partículas; glow/bloom; gradientes purple/blue; glass cards nuevos; 3 tarjetas en fila; logo docked en esquina durante la película; texto que se mueve mientras se lee; fade+slide en todo; tipado en prompt box como opener (el boot es label de sistema, no prompt).

QA: frames en 1.0 (boot tipeado), 4.0 (wordmark), 8.0 (push lista+label), 13.5 (punch búsqueda+cursor), 18.5 (pan grilla), 23.5 (punch m3u), 28.5 (payoff), 33.5 (end card). Cada uno legible a 1080p, texto ≥28 px.
