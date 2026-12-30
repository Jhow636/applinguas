// Um servidor só: entrega o app (pasta dist) e liga os jogadores por WebSocket em /api/ws.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { attachDuels } from "./sockets.mjs";

const DIST = resolve(fileURLToPath(new URL("../dist", import.meta.url)));
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".webmanifest": "application/manifest+json", ".png": "image/png", ".mp3": "audio/mpeg" };

async function serve(req, res) {
  const deny = (code) => { res.writeHead(code, { "content-type": "text/plain; charset=utf-8" }); res.end(code === 404 ? "Não encontrado" : "Pedido inválido"); };
  if (!["GET", "HEAD"].includes(req.method)) return deny(405);
  let path;
  try { path = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return deny(400); }
  if (path.includes("\0")) return deny(400);
  const file = resolve(join(DIST, path.endsWith("/") ? `${path}index.html` : path));
  const type = TYPES[extname(file)];
  if (!file.startsWith(DIST + sep) || !type) return deny(404);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) return deny(404);
  const head = { "content-type": type, "content-length": info.size, "accept-ranges": "bytes", "x-content-type-options": "nosniff", "cache-control": path.includes("/audio/") ? "public, max-age=31536000, immutable" : "no-cache" };
  // O iPhone pede o áudio em pedaços.
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
  let range = {}, code = 200;
  if (m && +m[1] < info.size) {
    range = { start: +m[1], end: Math.min(m[2] ? +m[2] : Infinity, info.size - 1) };
    if (range.end < range.start) range = {};
    else { code = 206; head["content-length"] = range.end - range.start + 1; head["content-range"] = `bytes ${range.start}-${range.end}/${info.size}`; }
  }
  res.writeHead(code, head);
  if (req.method === "HEAD") return res.end();
  createReadStream(file, range).on("error", () => res.destroy()).pipe(res);
}

export function createApp(ms) {
  const http = createServer((req, res) => { serve(req, res).catch(() => res.destroy()); });
  const duels = attachDuels(http, { ms, path: "/api/ws" });
  return { http, rooms: duels.rooms, stop() { duels.stop(); http.close(); } };
}
