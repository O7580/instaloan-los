import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Proxy API calls to the backend so the frontend can call /api/... directly.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
