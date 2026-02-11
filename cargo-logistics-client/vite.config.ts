import dotenv from "dotenv";

// Load env file (if present)
dotenv.config();

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Determine environment (default to development if not explicitly set)
const isDev = process.env.NODE_ENV !== "production";

// Base API URL:
// - If REACT_URI is set, always use that.
// - Otherwise, use localhost in development and the original production URL in production.
const URI_ENV =
  process.env.REACT_URI ??
  (isDev ? "http://localhost:3000" : "https://storage.premiereair.com");

// Parse port as number or use default
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 5147;

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    "process.env.REACT_URI": JSON.stringify(URI_ENV),
  },
  server: {
    port: PORT,
  },
});
