// vite.config.js - settings for the React build tool.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // "./" makes the built website work from any folder, including a GitHub Pages repository page.
  base: "./",
});
