// Duelo entre amigos na Vercel (Functions com Fluid compute).
// As salas ficam na memória desta instância. Se a Vercel puser os dois jogadores em instâncias
// diferentes, um não acha a sala do outro: para garantir, seria preciso guardar as salas em um Redis.
import { createServer } from "node:http";
import { attachDuels } from "../server/sockets.mjs";

const server = createServer((_req, res) => {
  res.writeHead(426, { "content-type": "text/plain; charset=utf-8" });
  res.end("Este endereço só aceita WebSocket.");
});
attachDuels(server);

export default server;
