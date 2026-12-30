// Liga as salas do duelo a um servidor HTTP. Usado no PC (server/app.mjs) e na Vercel (api/ws.js).
import { WebSocketServer } from "ws";
import { createRooms } from "./rooms.mjs";

export function attachDuels(http, { ms, path } = {}) {
  const wss = new WebSocketServer({ server: http, path, maxPayload: 128 * 1024 });
  const rooms = createRooms(ms);
  wss.on("connection", (ws) => {
    if (wss.clients.size > 1000) return ws.close(1013);
    const c = rooms.connect((m) => { if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(m)); });
    let recent = 0;
    const calm = setInterval(() => { recent = 0; }, 1000);
    ws.alive = true;
    ws.on("pong", () => { ws.alive = true; });
    ws.on("message", (data, binary) => { if (binary || ++recent > 30 || c.message(data.toString()) === false) ws.close(1008); });
    ws.on("error", () => {});
    ws.on("close", () => { clearInterval(calm); c.close(); });
  });
  // Derruba conexões mortas, por exemplo de um iPhone que perdeu o sinal.
  const beat = setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10000);
  beat.unref(); // sozinho, não segura o processo aberto
  return { rooms, stop() { clearInterval(beat); rooms.stop(); wss.clients.forEach((ws) => ws.terminate()); wss.close(); } };
}
