const http = require("node:http");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
loadLocalEnv();
const PRODUCT_FILE = path.join(ROOT, "products.json");
const IMAGE_DIR = path.join(ROOT, "assets", "products");
const PORT = Number(process.env.PORT || 3001);
const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || "";
const ACCESS_TOKEN = process.env.WHATSAPP_ACCESS_TOKEN || "";
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID || "";
const APP_SECRET = process.env.META_APP_SECRET || "";
const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || "v23.0";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_CATEGORIES = ["Electronics", "Fashion", "Home", "Accessories", "Beauty", "Sports", "Books", "Vehicles"];
const MIME_EXTENSIONS = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const CONTENT_TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".txt": "text/plain; charset=utf-8" };
let writeQueue = Promise.resolve();

function loadLocalEnv() {
  try {
    const envText = fsSync.readFileSync(path.join(ROOT, ".env"), "utf8");
    for (const line of envText.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (match && !Object.hasOwn(process.env, match[1])) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}

function sendJson(response, status, value) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(value));
}

async function readProducts() {
  try {
    const content = await fs.readFile(PRODUCT_FILE, "utf8");
    const products = JSON.parse(content);
    return Array.isArray(products) ? products : [];
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

function saveProducts(update) {
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    const products = await readProducts();
    await fs.writeFile(PRODUCT_FILE, `${JSON.stringify(update(products), null, 2)}\n`, "utf8");
  });
  return writeQueue;
}

function parseProductDetails(caption) {
  const fields = {};
  for (const line of String(caption || "").split(/\r?\n/)) {
    const match = line.match(/^\s*(name|category|price|description)\s*:\s*(.*?)\s*$/i);
    if (match) fields[match[1].toLowerCase()] = match[2];
  }
  const category = ALLOWED_CATEGORIES.find(item => item.toLowerCase() === (fields.category || "").toLowerCase());
  const price = Number(String(fields.price || "").replace(/[ ,]/g, ""));
  if (!fields.name || !category || !Number.isFinite(price) || price <= 0) {
    throw new Error("Include Name, Category (from the supported list), and a positive Price in the photo caption.");
  }
  return {
    name: fields.name.slice(0, 100),
    category,
    price: Math.round(price),
    description: (fields.description || "").slice(0, 1000)
  };
}

function verifySignature(rawBody, signature) {
  if (!APP_SECRET || !signature) return false;
  const expected = `sha256=${crypto.createHmac("sha256", APP_SECRET).update(rawBody).digest("hex")}`;
  const receivedBytes = Buffer.from(signature);
  const expectedBytes = Buffer.from(expected);
  return receivedBytes.length === expectedBytes.length && crypto.timingSafeEqual(receivedBytes, expectedBytes);
}

async function fetchWhatsAppImage(mediaId) {
  if (!ACCESS_TOKEN) throw new Error("WhatsApp access token is not configured.");
  const metadataResponse = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(mediaId)}`, {
    headers: { authorization: `Bearer ${ACCESS_TOKEN}` }
  });
  if (!metadataResponse.ok) throw new Error(`Could not retrieve WhatsApp media metadata (${metadataResponse.status}).`);
  const metadata = await metadataResponse.json();
  if (!metadata.url) throw new Error("WhatsApp media metadata did not contain a download URL.");
  const imageResponse = await fetch(metadata.url, { headers: { authorization: `Bearer ${ACCESS_TOKEN}` } });
  if (!imageResponse.ok) throw new Error(`Could not download WhatsApp image (${imageResponse.status}).`);
  const mimeType = (imageResponse.headers.get("content-type") || "").split(";")[0].toLowerCase();
  if (!MIME_EXTENSIONS[mimeType]) throw new Error("Only JPEG, PNG, and WebP product photos are accepted.");
  if (Number(imageResponse.headers.get("content-length") || 0) > MAX_IMAGE_BYTES) throw new Error("Product photos must be smaller than 8 MB.");
  const chunks = [];
  let size = 0;
  for await (const chunk of imageResponse.body) {
    size += chunk.length;
    if (size > MAX_IMAGE_BYTES) throw new Error("Product photos must be smaller than 8 MB.");
    chunks.push(chunk);
  }
  const bytes = Buffer.concat(chunks);
  if (!bytes.length) throw new Error("The downloaded product photo is empty.");
  return { bytes, extension: MIME_EXTENSIONS[mimeType] };
}

async function sendWhatsAppText(recipient, text) {
  if (!ACCESS_TOKEN || !PHONE_NUMBER_ID || !recipient) return;
  const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { authorization: `Bearer ${ACCESS_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: recipient, type: "text", text: { body: text } })
  });
  if (!response.ok) console.error("WhatsApp reply failed:", response.status, await response.text());
}

async function saveIncomingProduct(message) {
  const details = parseProductDetails(message.image?.caption || message.caption || "");
  const image = await fetchWhatsAppImage(message.image?.id);
  const id = `wa-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
  const imageName = `${id}${image.extension}`;
  await fs.mkdir(IMAGE_DIR, { recursive: true });
  await fs.writeFile(path.join(IMAGE_DIR, imageName), image.bytes, { flag: "wx" });
  const product = { id, ...details, image: `assets/products/${imageName}`, icon: "🛍️", source: "whatsapp", createdAt: new Date().toISOString() };

  await saveProducts(products => [product, ...products]);
  await sendWhatsAppText(message.from, `Published “${details.name}” under ${details.category} on the marketplace.`);
  console.log(`Published WhatsApp product: ${details.name} (${details.category})`);
}

async function processWebhook(payload) {
  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      for (const message of change.value?.messages || []) {
        if (message.type !== "image" || !message.image?.id) continue;
        try {
          await saveIncomingProduct(message);
        } catch (error) {
          console.error("Could not publish WhatsApp product:", error.message);
          await sendWhatsAppText(message.from, `Product not published: ${error.message}`);
        }
      }
    }
  }
}

async function serveStatic(pathname, response) {
  let decoded;
  try { decoded = decodeURIComponent(pathname); } catch { response.writeHead(400).end("Bad request"); return; }
  const relativePath = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const segments = relativePath.split(/[\\/]/);
  if (segments.some(segment => segment.startsWith(".")) || ["server.js", "package.json", "products.json"].includes(relativePath)) { response.writeHead(404).end("Not found"); return; }
  const filePath = path.resolve(ROOT, relativePath);
  if (filePath !== ROOT && !filePath.startsWith(`${ROOT}${path.sep}`)) { response.writeHead(403).end("Forbidden"); return; }
  try {
    const stat = await fs.stat(filePath);
    if (!stat.isFile()) throw Object.assign(new Error("Not found"), { code: "ENOENT" });
    const body = await fs.readFile(filePath);
    response.writeHead(200, { "content-type": CONTENT_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream", "content-length": body.length, "x-content-type-options": "nosniff" });
    response.end(body);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end(error.code === "ENOENT" ? "Not found" : "Server error");
  }
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);
  if (request.method === "GET" && url.pathname === "/api/products") {
    try { sendJson(response, 200, (await readProducts()).filter(product => !/^\d+$/.test(String(product.id)))); }
    catch (error) { console.error(error); sendJson(response, 500, { error: "Could not read product catalog." }); }
    return;
  }
  if (url.pathname === "/webhook/whatsapp" && request.method === "GET") {
    if (url.searchParams.get("hub.mode") === "subscribe" && url.searchParams.get("hub.verify_token") === VERIFY_TOKEN && VERIFY_TOKEN) {
      response.writeHead(200, { "content-type": "text/plain" }).end(url.searchParams.get("hub.challenge") || "");
    } else response.writeHead(403).end("Webhook verification failed");
    return;
  }
  if (url.pathname === "/webhook/whatsapp" && request.method === "POST") {
    const chunks = [];
    let size = 0;
    for await (const chunk of request) {
      size += chunk.length;
      if (size > 1024 * 1024) { response.writeHead(413).end("Payload too large"); return; }
      chunks.push(chunk);
    }
    const rawBody = Buffer.concat(chunks);
    if (!verifySignature(rawBody, request.headers["x-hub-signature-256"])) { response.writeHead(401).end("Invalid webhook signature"); return; }
    let payload;
    try { payload = JSON.parse(rawBody.toString("utf8")); }
    catch { response.writeHead(400).end("Invalid JSON"); return; }
    response.writeHead(200).end("EVENT_RECEIVED");
    void processWebhook(payload).catch(error => console.error("WhatsApp webhook processing failed:", error));
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") { response.writeHead(405).end("Method not allowed"); return; }
  await serveStatic(url.pathname, response);
}

async function main() {
  const server = http.createServer((request, response) => {
    handleRequest(request, response).catch(error => { console.error(error); if (!response.headersSent) response.writeHead(500); response.end("Server error"); });
  });
  server.listen(Number(process.env.PORT || PORT), "0.0.0.0", () => {
    console.log(`Marketplace available on http://localhost:${Number(process.env.PORT || PORT)}`);
    if (!process.env.META_APP_SECRET || !process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID || !process.env.WHATSAPP_VERIFY_TOKEN) {
      console.log("WhatsApp intake is not configured. Set the required values in .env to enable the webhook.");
    }
  });
}

main().catch(error => { console.error(error); process.exitCode = 1; });
