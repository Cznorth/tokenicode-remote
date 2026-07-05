import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// @ts-expect-error process is a nodejs global
const host = process.env.TAURI_DEV_HOST;
// @ts-expect-error process is a nodejs global
const edition = process.env.EDITION || 'stable';

// https://vite.dev/config/
export default defineConfig(async ({ mode }) => ({
  plugins: [react(), tailwindcss()],

  // Capacitor / file:// 需相对路径；纯 web 部署到子路径时可设 VITE_BASE
  base: process.env.VITE_BASE ?? (mode === 'web' ? './' : '/'),

  define: {
    __APP_EDITION__: JSON.stringify(edition),
    __APP_NAME__: JSON.stringify('Tokenicode Remote'),
    ...(mode === 'web' ? { 'import.meta.env.VITE_BRIDGE': JSON.stringify('remote') } : {}),
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: mode !== 'web',
    host: host || (mode === 'web' ? true : false),
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));