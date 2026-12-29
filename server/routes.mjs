import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import books from "../shared/books.json" with { type: "json" };
import puzzles from "../shared/puzzles.json" with { type: "json" };
import { persistStore, store } from "./store.mjs";
import {
  assertSameOrigin,
  consumeRateLimit,
  createSessionToken,
  getClientAddress,
  hashPassword,
  hashSessionToken,
  HttpError,
  passwordMatches,
  readJson,
  readSessionToken,
  sendJson,
  setSessionCookie,
} from "./security.mjs";

const solutions = JSON.parse(await readFile(new URL("./data/solutions.json", import.meta.url), "utf8"));
const bookIds = new Set(books.map((book) => book.id));
const puzzlesById = new Map(puzzles.map((puzzle) => [puzzle.id, puzzle]));
const SESSION_DURATION = 30 * 24 * 60 * 60 * 1000;

function emptyVault() {
  return { books: [], solved: {}, coins: 0 };
}

function publicUser(user) {
  return user ? { id: user.id, name: user.name, email: user.email } : null;
}

function mergeVault(target, incoming) {
  if (!incoming) return;
  target.books = [...new Set([...target.books, ...incoming.books])];
  for (const [id, reward] of Object.entries(incoming.solved)) {
    if (!target.solved[id]) target.solved[id] = reward;
  }
  target.coins = Object.values(target.solved).length * 100;
}

function getUser(session) {
  return session.userId ? store.users.find((user) => user.id === session.userId) ?? null : null;
}

function getVault(session) {
  const user = getUser(session);
  if (user) return user.vault;
  store.guests[session.key] ??= emptyVault();
  return store.guests[session.key];
}

function publicVault(vault) {
  return { books: [...vault.books], solved: { ...vault.solved }, coins: vault.coins };
}

function expireSessions() {
  const now = Date.now();
  const expiredKeys = new Set(store.sessions.filter((session) => session.expiresAt <= now).map((session) => session.key));
  store.sessions = store.sessions.filter((session) => session.expiresAt > now);
  for (const key of expiredKeys) delete store.guests[key];
}

async function createSession(response, userId = null, vault = emptyVault()) {
  const token = createSessionToken();
  const key = hashSessionToken(token);
  store.sessions.push({ key, userId, expiresAt: Date.now() + SESSION_DURATION });
  if (!userId) store.guests[key] = vault;
  setSessionCookie(response, token);
  return store.sessions.at(-1);
}

async function getSession(request, response) {
  expireSessions();
  const token = readSessionToken(request);
  const key = token ? hashSessionToken(token) : null;
  let session = key ? store.sessions.find((candidate) => candidate.key === key) : null;
  let created = false;
  if (!session) {
    session = await createSession(response);
    created = true;
  }
  return { session, created };
}

function validateName(value) {
  if (typeof value !== "string") throw new HttpError(400, "Enter your name.");
  const name = value.trim();
  if (name.length < 1 || name.length > 80) throw new HttpError(400, "Your name must be between 1 and 80 characters.");
  return name;
}

function validateEmail(value) {
  if (typeof value !== "string") throw new HttpError(400, "Enter a valid email address.");
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "Enter a valid email address.");
  }
  return email;
}

function validatePassword(value, registration = false) {
  if (typeof value !== "string" || value.length > 128 || (registration && value.length < 10)) {
    throw new HttpError(400, registration ? "Use a password between 10 and 128 characters." : "Enter your password.");
  }
  return value;
}

async function rotateIntoAccount(response, session, user) {
  const guestVault = store.guests[session.key];
  if (guestVault) mergeVault(user.vault, guestVault);
  store.sessions = store.sessions.filter((candidate) => candidate.key !== session.key);
  delete store.guests[session.key];
  return createSession(response, user.id);
}

function normalizeAnagram(value) {
  return value.toLocaleLowerCase().replace(/[^a-z]/g, "").split("").sort().join("");
}

function isCorrectAnswer(answer, puzzle, expected) {
  if (puzzle.kind === "anagram") return normalizeAnagram(answer) === normalizeAnagram(expected);
  return answer.trim().replace(/\s+/g, " ").toLocaleLowerCase() === expected.toLocaleLowerCase();
}

function requireWriteOrigin(request) {
  assertSameOrigin(request);
}

async function handleAuth(request, response, pathname) {
  requireWriteOrigin(request);
  consumeRateLimit(`auth:${getClientAddress(request)}`, 12, 15 * 60 * 1000);
  const body = await readJson(request);
  const { session } = await getSession(request, response);

  if (pathname === "/api/auth/register") {
    const name = validateName(body.name);
    const email = validateEmail(body.email);
    const password = validatePassword(body.password, true);
    if (store.users.some((user) => user.email === email)) throw new HttpError(409, "An account already exists for that email.");
    const { salt, hash } = await hashPassword(password);
    const user = {
      id: createSessionToken().slice(0, 24),
      name,
      email,
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
      vault: emptyVault(),
    };
    store.users.push(user);
    await rotateIntoAccount(response, session, user);
    await persistStore();
    return { status: 201, body: { user: publicUser(user), vault: publicVault(user.vault) } };
  }

  if (pathname === "/api/auth/login") {
    const email = validateEmail(body.email);
    const password = validatePassword(body.password);
    const user = store.users.find((candidate) => candidate.email === email);
    const salt = user?.salt ?? "athenaeum-dummy-salt";
    const expectedHash = user?.passwordHash ?? Buffer.alloc(64).toString("base64");
    const matches = await passwordMatches(password, salt, expectedHash);
    if (!user || !matches) throw new HttpError(401, "Email or password is incorrect.");
    await rotateIntoAccount(response, session, user);
    await persistStore();
    return { status: 200, body: { user: publicUser(user), vault: publicVault(user.vault) } };
  }

  if (pathname === "/api/auth/logout") {
    const previousKey = session.key;
    store.sessions = store.sessions.filter((candidate) => candidate.key !== previousKey);
    delete store.guests[previousKey];
    const guestSession = await createSession(response);
    await persistStore();
    return { status: 200, body: { user: null, vault: publicVault(getVault(guestSession)) } };
  }

  throw new HttpError(404, "That account action was not found.");
}

async function handleApi(request, response, url) {
  const { pathname } = url;
  const method = request.method ?? "GET";
  if (pathname === "/api/health" && method === "GET") return { status: 200, body: { ok: true } };
  if (pathname === "/api/catalog" && method === "GET") {
    return { status: 200, body: { books, puzzles } };
  }
  if (pathname === "/api/me" && method === "GET") {
    const { session, created } = await getSession(request, response);
    if (created) await persistStore();
    return { status: 200, body: { user: publicUser(getUser(session)) } };
  }
  if (pathname.startsWith("/api/auth/") && method === "POST") {
    return handleAuth(request, response, pathname);
  }
  if (pathname === "/api/vault" && method === "GET") {
    const { session, created } = await getSession(request, response);
    if (created) await persistStore();
    return { status: 200, body: publicVault(getVault(session)) };
  }
  if (pathname === "/api/vault/books" && method === "POST") {
    requireWriteOrigin(request);
    const body = await readJson(request);
    if (typeof body.bookId !== "string" || !bookIds.has(body.bookId)) throw new HttpError(404, "That book is not in the archives.");
    const { session } = await getSession(request, response);
    const vault = getVault(session);
    if (vault.books.includes(body.bookId)) {
      vault.books = vault.books.filter((id) => id !== body.bookId);
    } else {
      vault.books.push(body.bookId);
    }
    await persistStore();
    return { status: 200, body: publicVault(vault) };
  }
  const removeBook = pathname.match(/^\/api\/vault\/books\/([a-z0-9-]+)$/);
  if (removeBook && method === "DELETE") {
    requireWriteOrigin(request);
    const bookId = removeBook[1];
    if (!bookIds.has(bookId)) throw new HttpError(404, "That book is not in the archives.");
    const { session } = await getSession(request, response);
    const vault = getVault(session);
    vault.books = vault.books.filter((id) => id !== bookId);
    await persistStore();
    return { status: 200, body: publicVault(vault) };
  }
  const solvePuzzle = pathname.match(/^\/api\/puzzles\/([a-z0-9-]+)\/solve$/);
  if (solvePuzzle && method === "POST") {
    requireWriteOrigin(request);
    consumeRateLimit(`puzzle:${getClientAddress(request)}`, 30, 60 * 1000);
    const puzzleId = solvePuzzle[1];
    const puzzle = puzzlesById.get(puzzleId);
    const answerData = solutions[puzzleId];
    if (!puzzle || !answerData) throw new HttpError(404, "That cipher is no longer in the archives.");
    const body = await readJson(request);
    if (typeof body.answer !== "string" || body.answer.trim().length > 300) {
      throw new HttpError(400, "Enter a solution of 300 characters or fewer.");
    }
    if (!body.answer.trim()) throw new HttpError(400, "Enter a solution before verifying.");
    const { session } = await getSession(request, response);
    const vault = getVault(session);
    const existing = vault.solved[puzzleId];
    if (existing) return { status: 200, body: { ...existing, vault: publicVault(vault), alreadySolved: true } };
    if (!isCorrectAnswer(body.answer, puzzle, answerData.solution)) {
      throw new HttpError(400, puzzle.kind === "anagram" ? "Not quite. Try a different arrangement." : "Not quite. Check the letter shift and try again.");
    }
    const solvedAt = new Date().toISOString();
    const reward = { token: answerData.token, reward: puzzle.reward, solvedAt };
    vault.solved[puzzleId] = reward;
    vault.coins += 100;
    await persistStore();
    return { status: 200, body: { ...reward, vault: publicVault(vault), alreadySolved: false } };
  }
  throw new HttpError(404, "That page is not in the archives.");
}

export async function routeRequest(request, response) {
  try {
    const host = request.headers.host || "localhost";
    const url = new URL(request.url || "/", `http://${host}`);
    if (!url.pathname.startsWith("/api/")) return null;
    const result = await handleApi(request, response, url);
    if (!response.writableEnded) sendJson(response, result.status, result.body);
  } catch (error) {
    if (response.writableEnded) return;
    const status = error instanceof HttpError ? error.status : 500;
    if (status >= 500) console.error("Athenaeum API error:", error instanceof Error ? error.message : "unknown error");
    sendJson(response, status, { error: status >= 500 ? "The archive could not complete that request." : error.message });
  }
  return true;
}

export const productionRoot = resolve("dist");
