import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function normalizeApiUrl(raw) {
  return String(raw || "")
    .trim()
    .replace(/^['"]|['"]$/g, "")
    .trim()
    .replace(/\/+$/, "")
    .replace(/\/api$/i, "");
}

function readEnvFileKey(filePath, key) {
  if (!fs.existsSync(filePath)) return undefined;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (match && match[1] === key) {
      return normalizeApiUrl(match[2]);
    }
  }
  return undefined;
}

function resolveApiUrl() {
  const cwd = process.cwd();
  const fromEnvLocal = readEnvFileKey(path.join(cwd, ".env.local"), "VITE_API_URL");
  if (fromEnvLocal !== undefined) return fromEnvLocal;

  const fromEnv = readEnvFileKey(path.join(cwd, ".env"), "VITE_API_URL");
  if (fromEnv !== undefined) return fromEnv;

  return normalizeApiUrl(process.env.VITE_API_URL);
}

export default defineConfig(() => {
  const apiUrl = resolveApiUrl();

  if (!apiUrl) {
    console.warn("[vite.config] VITE_API_URL is not set in .env");
  }

  return {
    plugins: [react(), tailwindcss()],
    define: {
      "import.meta.env.VITE_API_URL": JSON.stringify(apiUrl),
    },
    server: {
      host: "0.0.0.0",
      port: 3000,
      allowedHosts: true,
      proxy: apiUrl
        ? {
            "/api": {
              target: apiUrl,
              changeOrigin: true,
              rewrite: (p) => p.replace(/^\/api/, ""),
            },
          }
        : undefined,
    },
  };
});

