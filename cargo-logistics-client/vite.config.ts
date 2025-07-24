import dotenv from "dotenv";
// Load env file
dotenv.config();

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Log the environment variable to debug
console.log("REACT_URI from env:", process.env.REACT_URI);

const URI_ENV = process.env.REACT_URI
  ? process.env.REACT_URI
  : "https://storage.premiereair.com"; // Default to localhost instead of production URL
// "https://storage.premiereair.com";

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
