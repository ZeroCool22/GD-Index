const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

let cachedKey: { secret: string; cryptoKey: CryptoKey } | null = null;

async function getAesKey(secret: string): Promise<CryptoKey> {
  if (cachedKey && cachedKey.secret === secret) {
    return cachedKey.cryptoKey;
  }
  const hash = await crypto.subtle.digest("SHA-256", textEncoder.encode(secret));
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    hash,
    { name: "AES-GCM" },
    false,
    ["encrypt", "decrypt"]
  );
  cachedKey = { secret, cryptoKey };
  return cryptoKey;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encryptId(plainId: string, secret?: string): Promise<string> {
  if (!secret || plainId === "root") return plainId;
  const key = await getAesKey(secret);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    textEncoder.encode(plainId)
  );
  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);
  return toBase64Url(combined);
}

export async function decryptId(token: string, secret?: string): Promise<string> {
  if (!secret || token === "root") return token;
  const combined = fromBase64Url(token);
  if (combined.length < 13) {
    throw new Error("Invalid encrypted ID");
  }
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const key = await getAesKey(secret);
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );
  return textDecoder.decode(decrypted);
}

export async function encryptShareToken(
  fileId: string,
  expUnix: number,
  secret: string
): Promise<string> {
  const payload = expUnix > 0 ? `${fileId}|${expUnix}` : fileId;
  return encryptId(payload, secret);
}

export async function decryptShareToken(
  token: string,
  secret: string
): Promise<{ fileId: string; exp: number | null }> {
  const decoded = await decryptId(token, secret);
  const pipeIdx = decoded.lastIndexOf("|");
  if (pipeIdx > 0) {
    const fileId = decoded.slice(0, pipeIdx);
    const exp = Number(decoded.slice(pipeIdx + 1));
    if (Number.isFinite(exp) && exp > 0) {
      return { fileId, exp };
    }
  }
  return { fileId: decoded, exp: null };
}
