import "./load-env.mjs";
import { createReadStream } from "node:fs";
import { access, stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, relative, resolve, sep } from "node:path";
import { initializeStore } from "./store.mjs";
import { productionRoot, routeRequest } from "./routes.mjs";

const port = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === "production";
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
};

function applySecurityHeaders(response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (isProduction) {
    response.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
    );
    response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
}

async function serveStatic(request, response) {
  if (!isProduction || !["GET", "HEAD"].includes(request.method || "")) return false;
  const pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname);
  const requestedPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  let filePath = resolve(productionRoot, requestedPath);
  const pathFromRoot = relative(productionRoot, filePath);
  if (pathFromRoot.startsWith(`..${sep}`) || pathFromRoot === "..") return false;
  try {
    await access(filePath);
  } catch {
    if (extname(pathname)) return false;
    filePath = join(productionRoot, "index.html");
  }
  const fileStat = await stat(filePath);
  if (!fileStat.isFile()) return false;
  response.writeHead(200, {
    "Content-Type": mimeTypes[extname(filePath)] || "application/octet-stream",
    "Content-Length": fileStat.size,
    "Cache-Control": filePath.endsWith("index.html") ? "no-cache" : "public, max-age=31536000, immutable",
  });
  if (request.method === "HEAD") {
    response.end();
  } else {
    createReadStream(filePath).pipe(response);
  }
  return true;
}

await initializeStore();
const server = createServer(async (request, response) => {
  applySecurityHeaders(response);
  if (await routeRequest(request, response)) return;
  try {
    if (await serveStatic(request, response)) return;
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  } catch (error) {
    console.error("Athenaeum server error:", error instanceof Error ? error.message : "unknown error");
    if (!response.headersSent) response.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("The archive could not complete that request.");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Athenaeum API listening on port ${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
