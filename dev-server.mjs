import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import { fileURLToPath } from "node:url";
import { config } from "dotenv";

config();

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = join(__dirname, "public");
const FUNCTIONS_DIR = join(__dirname, "netlify", "functions");

const MIME_TYPES = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const functionModules = {};

async function loadFunction(name) {
  if (!functionModules[name]) {
    functionModules[name] = await import(join(FUNCTIONS_DIR, name));
  }
  return functionModules[name];
}

function matchRoute(pathname) {
  const routes = [
    { pattern: "/api/auth/login", fn: "auth-login.mjs" },
    { pattern: "/api/auth/callback", fn: "auth-callback.mjs" },
    { pattern: "/api/auth/ad-accounts", fn: "auth-ad-accounts.mjs" },
    { pattern: "/api/insights/overview", fn: "insights-overview.mjs" },
    { pattern: "/api/insights/daily-trend", fn: "insights-daily-trend.mjs" },
    { pattern: "/api/insights/comparison", fn: "insights-comparison.mjs" },
    { pattern: "/api/insights/breakdowns/", fn: "insights-breakdowns.mjs", prefix: true },
    { pattern: "/api/campaigns/", fn: "campaign-detail.mjs", prefix: true },
    { pattern: "/api/campaigns", fn: "campaigns.mjs" },
  ];

  for (const route of routes) {
    if (route.prefix && pathname.startsWith(route.pattern) && pathname !== route.pattern) {
      return route.fn;
    }
    if (pathname === route.pattern || pathname === route.pattern + "/") {
      return route.fn;
    }
  }
  return null;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:8888`);
  const pathname = url.pathname;

  const fnName = matchRoute(pathname);
  if (fnName) {
    try {
      const mod = await loadFunction(fnName);
      const request = new Request(url.toString(), { method: req.method, headers: req.headers });
      const response = await mod.default(request);

      if (response.status === 302 || response.status === 301) {
        res.writeHead(response.status, { Location: response.headers.get("Location") });
        res.end();
        return;
      }

      const body = await response.text();
      const headers = {};
      response.headers.forEach((v, k) => { headers[k] = v; });
      res.writeHead(response.status || 200, headers);
      res.end(body);
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ detail: err.message }));
    }
    return;
  }

  let filePath = join(PUBLIC_DIR, pathname === "/" ? "index.html" : pathname);
  try {
    const data = await readFile(filePath);
    const ext = extname(filePath);
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "text/plain" });
    res.end(data);
  } catch {
    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
  }
});

server.listen(8888, () => {
  console.log("Dev server running at http://localhost:8888");
  console.log("Frontend: http://localhost:8888/");
  console.log("API: http://localhost:8888/api/insights/overview");
});
