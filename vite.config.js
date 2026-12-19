import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // دو صفحه: "/" = طراحی لیکوئید گلس، "/classic.html" = برنامه‌ی قبلی (React)
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        classic: fileURLToPath(new URL("./classic.html", import.meta.url)),
      },
    },
  },
});
