import { createRequire } from "module";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const require = createRequire(import.meta.url);

function localVercelApiPlugin() {
  return {
    name: "local-vercel-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const urlStr = req.url || "";
        if (!urlStr.startsWith("/api/")) return next();

        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        const rawBody = Buffer.concat(chunks).toString("utf8");
        req.body = rawBody || undefined;

        const parsedUrl = new URL(urlStr, "http://localhost");
        req.query = Object.fromEntries(parsedUrl.searchParams.entries());

        // Express-compatible res.status().json() / .send() helpers for Vercel handlers
        res.status = (code) => {
          res.statusCode = code;
          return res;
        };
        res.json = (obj) => {
          if (!res.getHeader("Content-Type")) {
            res.setHeader("Content-Type", "application/json; charset=utf-8");
          }
          res.end(JSON.stringify(obj));
        };
        res.send = (val) => {
          res.end(typeof val === "string" ? val : JSON.stringify(val));
        };

        try {
          if (parsedUrl.pathname.startsWith("/api/auth")) return await require("./server/authHandler.js")(req, res);
          if (parsedUrl.pathname.startsWith("/api/study")) return await require("./server/studyHandler.js")(req, res);
          if (parsedUrl.pathname.startsWith("/api/admin")) return await require("./server/adminHandler.js")(req, res);
          if (parsedUrl.pathname === "/api/room") return await require("./api/room.js")(req, res);
          if (parsedUrl.pathname === "/api/ai") return await require("./api/ai.js")(req, res);
          if (parsedUrl.pathname === "/api/youtube") return await require("./api/youtube.js")(req, res);
          if (parsedUrl.pathname === "/api/notify") return await require("./api/notify.js")(req, res);
          if (parsedUrl.pathname === "/api/sync") return await require("./api/sync.js")(req, res);
          res.status(404).json({ error: "API route not found" });
        } catch (err) {
          res.status(500).json({ error: err?.message || "Local API error" });
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localVercelApiPlugin()],
  server: {
    port: 5173,
  },
});
