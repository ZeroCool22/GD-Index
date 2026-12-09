import http from "node:http";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const PORT = 8989;
const REDIRECT_URI = `http://localhost:${PORT}/callback`;
const SCOPE = "https://www.googleapis.com/auth/drive.readonly";

async function main() {
  const rl = readline.createInterface({ input, output });
  console.log("\n=== GD-Index: Generador de Google Refresh Token ===\n");
  console.log(`Asegurate de tener "${REDIRECT_URI}" agregado en Authorized redirect URIs`);
  console.log("en tu OAuth Client ID de Google Cloud Console (o usar tipo Desktop App).\n");

  const clientId = (await rl.question("Pegá tu GOOGLE_CLIENT_ID: ")).trim();
  const clientSecret = (await rl.question("Pegá tu GOOGLE_CLIENT_SECRET: ")).trim();
  rl.close();

  if (!clientId || !clientSecret) {
    console.error("Error: Client ID y Client Secret son obligatorios.");
    process.exit(1);
  }

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", REDIRECT_URI);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", SCOPE);
  authUrl.searchParams.set("access_type", "offline");
  authUrl.searchParams.set("prompt", "consent");

  const server = http.createServer(async (req, res) => {
    const reqUrl = new URL(req.url || "/", `http://localhost:${PORT}`);
    if (reqUrl.pathname !== "/callback") {
      res.writeHead(404);
      res.end("Not found");
      return;
    }

    const code = reqUrl.searchParams.get("code");
    const err = reqUrl.searchParams.get("error");
    if (err || !code) {
      res.writeHead(400, { "Content-Type": "text/html; charset=utf-8" });
      res.end(`<h2>Error de autorización: ${err || "sin código"}</h2>`);
      console.error("Error OAuth:", err);
      server.close();
      process.exit(1);
    }

    try {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: REDIRECT_URI,
          grant_type: "authorization_code",
        }).toString(),
      });

      const data = await tokenRes.json();
      if (!tokenRes.ok || !data.refresh_token) {
        res.writeHead(500, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<pre>${JSON.stringify(data, null, 2)}</pre>`);
        console.error("No se obtuvo refresh_token:", data);
      } else {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end("<h2>Listo! Ya podés cerrar esta pestaña y volver a la terminal.</h2>");
        console.log("\n=== REFRESH TOKEN OBTENIDO ===");
        console.log(`GOOGLE_REFRESH_TOKEN="${data.refresh_token}"\n`);
      }
    } catch (e) {
      console.error("Error intercambiando código:", e);
    } finally {
      server.close();
    }
  });

  server.listen(PORT, () => {
    console.log("\nAbrí esta URL en tu navegador para autorizar tu cuenta de Google:\n");
    console.log(authUrl.toString());
    console.log("\nEsperando respuesta en http://localhost:8989/callback ...");
  });
}

main();
