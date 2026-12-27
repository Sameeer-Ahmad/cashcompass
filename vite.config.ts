import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { devApi } from "./server/dev-api.ts";

export default defineConfig({
  plugins: [react(), tailwindcss(), devApi()],
  resolve: { tsconfigPaths: true },
  // Safari keeps a failed preload until the tab closes, so reloading would not recover.
  build: { modulePreload: false },
});
