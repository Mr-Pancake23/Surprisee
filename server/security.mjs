import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);
const rateBuckets = new Map();

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function sendJson(response, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload),
    ...extraHeaders,
  });
  response.end(payload);
}

export async function readJson(request, maxBytes = 16_384) {
  const contentType = request.headers["content-type"] || "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw new HttpError(415, "Send this request as JSON.");
  }
  let size = 0;
  const chunks = [];
  for await (const chunk of request) {
    size += chunk.length;
    if (size > maxBytes) throw new HttpError(413, "The request is too large.");
    chunks.push(chunk);
  }
  if (!size) throw new HttpError(400, "A request body is required.");
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error();
    return value;
  } catch {
    throw new HttpError(400, "The request body must be valid JSON.");
  }
}

export function assertSameOrigin(request) {
  const origin = request.headers.origin;
  if (!origin || request.headers["x-requested-with"] !== "Athenaeum") {
    throw new HttpError(403, "This request could not be verified.");
  }
  const configuredOrigins = (process.env.APP_ORIGINS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const forwardedProtocol = request.headers["x-forwarded-proto"]?.split(",")[0]?.trim();
  const protocol = forwardedProtocol || (process.env.NODE_ENV === "production" ? "https" : "http");
  const sameOrigin = `http://${request.headers.host}` === origin || `https://${request.headers.host}` === origin;
  const developmentOrigin =
    process.env.NODE_ENV !== "production" &&
    ["http://localhost:5173", "http://127.0.0.1:5173"].includes(origin);
  const configured = configuredOrigins.includes(origin);
  const forwardedSameOrigin = forwardedProtocol && `${protocol}://${request.headers.host}` === origin;
  if (!sameOrigin && !developmentOrigin && !configured && !forwardedSameOrigin) {
    throw new HttpError(403, "This request could not be verified.");
  }
}

export function consumeRateLimit(key, limit, windowMs) {
  const now = Date.now();
  let bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    bucket = { count: 0, resetAt: now + windowMs };
    rateBuckets.set(key, bucket);
  }
  bucket.count += 1;
  if (rateBuckets.size > 4_000) {
    for (const [bucketKey, item] of rateBuckets) {
      if (item.resetAt <= now) rateBuckets.delete(bucketKey);
    }
  }
  if (bucket.count > limit) throw new HttpError(429, "Too many attempts. Please wait a little before trying again.");
}

export async function hashPassword(password, salt = randomBytes(16).toString("hex")) {
  const derived = await scryptAsync(password, salt, 64, { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { salt, hash: derived.toString("base64") };
}

export async function passwordMatches(password, salt, expectedHash) {
  const { hash } = await hashPassword(password, salt);
  const actual = Buffer.from(hash, "base64");
  const expected = Buffer.from(expectedHash, "base64");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function createSessionToken() {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader(
    "Set-Cookie",
    `athenaeum.sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000${secure}`,
  );
}

export function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `athenaeum.sid=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`);
}

export function readSessionToken(request) {
  const cookie = request.headers.cookie || "";
  const token = cookie.match(/(?:^|;\s*)athenaeum\.sid=([a-f0-9]{64})(?:;|$)/i)?.[1];
  return token?.toLowerCase() ?? null;
}

export function getClientAddress(request) {
  return request.socket.remoteAddress || "unknown";
}
