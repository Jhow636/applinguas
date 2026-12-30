import { defineConfig } from "vite";

// Nomes fixos: o service worker (public/sw.js) precisa saber o que guardar para uso offline.
export default defineConfig({
  base: "./",
  server: { proxy: { "/api/ws": { target: "ws://localhost:8080", ws: true } } }, // duelo com amigo em desenvolvimento: rode `npm start` junto
  build: {
    cssCodeSplit: false,
    rollupOptions: { output: { entryFileNames: "app.js", assetFileNames: "[name][extname]" } },
  },
});