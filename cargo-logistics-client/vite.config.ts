import dotenv from "dotenv";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const URI_ENV = process.env.REACT_URI
  ? process.env.REACT_URI
  : "http://77.237.242.100";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    "process.env.REACT_URI": JSON.stringify(URI_ENV),
  },
  assetsInclude: ["**/*.svg"],
  base: "./src/assets/",
  server: {
    port: process.env.PORT || 5147,
  },
});
