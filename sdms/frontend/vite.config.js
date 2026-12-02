import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Use the root base for local development.
export default defineConfig({
  plugins: [react()],
  base: "/",
});
