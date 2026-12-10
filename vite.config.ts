import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    open: true
  },
  preview: {
    host: "127.0.0.1",
    open: true
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"]
  }
});
