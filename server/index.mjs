import { createApp } from "./app.mjs";

// Hospedagens definem PORT. HOST limita em qual endereço da máquina o servidor atende.
const port = Number(process.env.PORT) || 8080, host = process.env.HOST || "0.0.0.0";
const { http } = createApp();
http.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `A porta ${port} já está em uso.` : e.message); process.exit(1); });
http.listen(port, host, () => console.log(`Línguas em http://${host}:${port}`));
