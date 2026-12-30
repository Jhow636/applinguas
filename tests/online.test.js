import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { WebSocket } from "ws";
import { DATA, ITEMS } from "../src/core.js";
import { ROUNDS } from "../src/duel-rules.js";
import { createApp } from "../server/app.mjs";

const FAST = { intro: 5, result: 5, grace: 150, idle: 5000, second: 60 };
async function up(t, ms = {}) {
  const srv = createApp({ ...FAST, ...ms });
  srv.http.listen(0, "127.0.0.1"); await once(srv.http, "listening");
  t.after(() => srv.stop());
  const port = srv.http.address().port;
  const dial = async () => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/api/ws`), box = [], waits = [];
    ws.on("message", (d) => { box.push(JSON.parse(d)); waits.splice(0).forEach((f) => f()); });
    await once(ws, "open");
    return { ws, box, send: (m) => ws.send(JSON.stringify(m)), async get(type) {
      const end = Date.now() + 4000;
      for (;;) {
        const k = box.findIndex((m) => m.t === type);
        if (k >= 0) return box.splice(0, k + 1).at(-1);
        assert.ok(Date.now() < end, `esperei ${type}`);
        await Promise.race([new Promise((r) => waits.push(r)), new Promise((r) => setTimeout(r, 50))]);
      }
    } };
  };
  return { srv, port, dial };
}
const rightOf = (lang, q) => { const it = ITEMS[lang].get(q.id); return q.opts.indexOf(q.field === "gap" ? it.tokens[it.gap] : it[q.field]); };

test("dois jogadores: mesmas perguntas, sem a resposta no meio, placar espelhado e revanche", async (t) => {
  const { dial } = await up(t), a = await dial(), b = await dial(), ids = DATA.ru.units[3].items.map((x) => x.id);
  a.send({ t: "create", lang: "ru", name: "  Ana\u0000 ", known: { ru: [...ids, "w:nada", 7] } });
  const { code } = await a.get("room");
  assert.match(code, /^[A-Z]{4}$/);
  b.send({ t: "join", code: code.toLowerCase(), name: "", known: { ru: ids } });
  assert.equal((await a.get("start")).foe, "Jogador");
  assert.equal((await b.get("start")).foe, "Ana");
  const first = new Set();
  for (let i = 0; i < ROUNDS; i++) {
    const qa = await a.get("q"), qb = await b.get("q"), ok = rightOf("ru", qa);
    assert.deepEqual([qa.id, qa.opts], [qb.id, qb.opts]);
    assert.ok(ok >= 0 && !("right" in qa) && qa.opts.every((x) => typeof x === "string"));
    first.add(qa.id);
    a.send({ t: "pick", i, v: ok }); a.send({ t: "pick", i, v: (ok + 1) % qa.opts.length }); // a segunda não vale
    await b.get("answered");
    b.send({ t: "pick", i, v: i % 2 ? ok : (ok + 1) % qb.opts.length });
    const ra = await a.get("res"), rb = await b.get("res");
    assert.equal(ra.me.pts, 3); assert.equal(rb.me.pts, i % 2 ? 2 : 0);
    assert.deepEqual(ra.score, [...rb.score].reverse());
  }
  assert.ok(ids.every((id) => first.has(id)), "o que os dois estudaram entra primeiro");
  assert.deepEqual((await a.get("over")).score, [30, 10]);
  assert.deepEqual((await b.get("over")).score, [10, 30]);
  a.send({ t: "again" }); await b.get("again"); b.send({ t: "again" });
  await a.get("start");
  assert.ok(!first.has((await a.get("q")).id), "a revanche evita repetir");
  b.send({ t: "leave" });
  assert.match((await a.get("end")).msg, /saiu/);
});

test("quem não responde perde a rodada, e quem cai consegue voltar", async (t) => {
  const { dial } = await up(t, { second: 20, grace: 3000 }), a = await dial(), b = await dial();
  a.send({ t: "create", lang: "it", name: "Ana" });
  const room = await a.get("room");
  // Quem criou sai do app para mandar o código: a sala espera.
  a.ws.close(); await once(a.ws, "close");
  await new Promise((r) => setTimeout(r, 50)); // o servidor percebe a queda logo depois
  b.send({ t: "join", code: room.code, name: "Bia" });
  assert.equal((await b.get("away")).foe, "Ana");
  const a2 = await dial();
  a2.send({ t: "back", code: room.code, token: room.token });
  await a2.get("start");
  const q = await b.get("q");
  b.send({ t: "pick", i: 0, v: rightOf("it", q) });
  const res = await b.get("res");
  assert.equal(res.foe.pick, -1); assert.equal(res.me.pts, 3);
  a2.ws.close();
  assert.equal((await b.get("foe")).on, false);
  const a3 = await dial();
  a3.send({ t: "back", code: room.code, token: room.token });
  assert.equal((await a3.get("start")).foe, "Bia");
  assert.ok((await a3.get("q")).score[1] >= 3);
});

test("o filtro de quem criou a sala vale para os dois", async (t) => {
  const { dial } = await up(t), a = await dial(), b = await dial(), known = { it: [DATA.it.units[0].sents[0].id] };
  a.send({ t: "create", lang: "it", name: "A", units: [20, 20, "x", 999], known });
  const { code, units } = await a.get("room"); assert.deepEqual(units, [20]);
  b.send({ t: "join", code, name: "B", known }); assert.deepEqual((await b.get("room")).units, [20]);
  for (let i = 0; i < 6; i++) {
    const q = await a.get("q");
    assert.equal(q.n, 6); assert.equal(ITEMS.it.get(q.id).unit, 20);
    a.send({ t: "pick", i, v: 0 }); b.send({ t: "pick", i, v: 1 });
  }
  assert.equal((await a.get("over")).n, 6);
});

test("salas: código errado, sala cheia, abandono e mensagens inválidas", async (t) => {
  const { dial, srv } = await up(t), a = await dial(), b = await dial(), c = await dial();
  c.send({ t: "join", code: "ZZZZ" }); assert.match((await c.get("err")).msg, /Não achei/);
  c.send({ t: "create", lang: "xx" }); await c.get("err");
  a.send({ t: "create", lang: "ja", name: "A" }); const { code } = await a.get("room");
  b.send({ t: "join", code, name: "B" }); await b.get("start");
  c.send({ t: "join", code, name: "C" }); assert.match((await c.get("err")).msg, /dois jogadores/);
  c.send({ t: "back", code, token: "chute" }); assert.ok((await c.get("end")).gone);
  b.ws.terminate();
  assert.match((await a.get("end")).msg, /perdeu a conexão/);
  assert.equal(srv.rooms.rooms.size, 0);
  for (const bad of ["{", "null", '{"t":"constructor"}']) { const d = await dial(); d.ws.send(bad); assert.equal((await once(d.ws, "close"))[0], 1008); }
  const g = await dial();
  for (let i = 0; i < 10; i++) g.send({ t: "join", code: "ZZZZ" });
  await once(g.ws, "close");
});

test("a função da Vercel liga dois jogadores", { timeout: 10000 }, async () => {
  const { default: server } = await import("../api/ws.js");
  server.listen(0, "127.0.0.1"); await once(server, "listening");
  const port = server.address().port;
  const open = async () => { const ws = new WebSocket(`ws://127.0.0.1:${port}/api/ws`), box = []; ws.on("message", (d) => box.push(JSON.parse(d))); await once(ws, "open"); return { ws, box }; };
  const until = async (p, type) => { for (;;) { const m = p.box.find((x) => x.t === type); if (m) return m; await new Promise((r) => setTimeout(r, 10)); } };
  const a = await open(), b = await open();
  a.ws.send(JSON.stringify({ t: "create", lang: "ja", name: "A" }));
  b.ws.send(JSON.stringify({ t: "join", code: (await until(a, "room")).code, name: "B" }));
  assert.equal((await until(a, "start")).foe, "B");
  a.ws.send('{"t":"leave"}'); await until(b, "end");
  const status = await new Promise((ok) => request({ port, host: "127.0.0.1", path: "/api/ws", agent: false }, (r) => { r.resume(); ok(r.statusCode); }).end());
  assert.equal(status, 426);
  a.ws.terminate(); b.ws.terminate(); server.close();
});

test("o servidor só entrega arquivos de dist", async (t) => {
  const { port } = await up(t);
  const get = (path) => new Promise((ok, no) => request({ port, host: "127.0.0.1", path }, (r) => { r.resume(); ok(r.statusCode); }).on("error", no).end());
  for (const p of ["/../package.json", "/..%2f.env", "/%2e%2e/.env", "/..%5c.env", "/.env", "/nada.js"]) assert.equal(await get(p), 404, p);
  assert.equal(await get("/%zz"), 400);
});
