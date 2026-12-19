import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // دو صفحه: برنامه‌ی اصلی و صفحه‌ی لیکوئید گلس (/liquid-glass.html)
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        glass: fileURLToPath(new URL("./liquid-glass.html", import.meta.url)),
      },
    },
  },
});
