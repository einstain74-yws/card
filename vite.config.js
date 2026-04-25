import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
  root,
  build: {
    outDir: fileURLToPath(new URL("./dist", import.meta.url)),
    emptyOutDir: true,
  },
  server: {
    port: 1420,
    strictPort: true,
    // IPv4(127.0.0.1)에서도 열리도록. 기본이 ::1 전용이면 127.0.0.1 접속이 안 될 수 있음
    host: true,
  },
  envDir: fileURLToPath(new URL(".", import.meta.url)),
  envPrefix: "VITE_",
});
