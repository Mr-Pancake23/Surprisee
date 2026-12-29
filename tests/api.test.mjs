import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

async function freePort() {
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const address = socket.address();
  if (!address || typeof address === "string") throw new Error("Could not reserve a local test port.");
  socket.close();
  await once(socket, "close");
  return address.port;
}

test("API keeps answers private and transfers guest rewards into registered accounts", async (t) => {
  const port = await freePort();
  const dataDirectory = await mkdtemp(join(tmpdir(), "athenaeum-api-"));
  const origin = `http://127.0.0.1:${port}`;
  const server = spawn(process.execPath, ["server/index.mjs"], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      NODE_ENV: "test",
      PORT: String(port),
      DATA_DIR: dataDirectory,
      APP_ORIGINS: origin,
    },
    stdio: "ignore",
  });
  t.after(async () => {
    if (server.exitCode === null) {
      server.kill("SIGTERM");
      await once(server, "exit");
    }
    await rm(dataDirectory, { recursive: true, force: true });
  });

  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    if (server.exitCode !== null) throw new Error(`API process stopped with code ${server.exitCode}.`);
    try {
      const response = await fetch(`${origin}/api/health`);
      if (response.ok) {
        ready = true;
        break;
      }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
  }
  assert.equal(ready, true, "API server should start");

  const catalogResponse = await fetch(`${origin}/api/catalog`);
  const catalog = await catalogResponse.json();
  assert.equal(catalogResponse.status, 200);
  assert.equal(catalog.books.length, 179);
  assert.equal(catalog.puzzles.length, 16);
  assert.equal("solution" in catalog.puzzles[0], false);
  assert.equal("token" in catalog.puzzles[0], false);

  const meResponse = await fetch(`${origin}/api/me`);
  let cookie = meResponse.headers.get("set-cookie")?.split(";")[0];
  await meResponse.json();
  assert.ok(cookie, "guest session cookie should be issued");

  async function write(path, method, body, requestOrigin = origin) {
    return fetch(`${origin}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "Athenaeum",
        Origin: requestOrigin,
        Cookie: cookie,
      },
      body: JSON.stringify(body),
    });
  }

  const blockedCrossOrigin = await write("/api/vault/books", "POST", { bookId: "stoker-dracula" }, "https://attacker.example");
  assert.equal(blockedCrossOrigin.status, 403);

  const incorrectAnswer = await write("/api/puzzles/cipher-poe/solve", "POST", { answer: "Nevermore" });
  assert.equal(incorrectAnswer.status, 400);

  const solvedResponse = await write("/api/puzzles/cipher-poe/solve", "POST", { answer: "Nevermore shall the raven flee." });
  const solved = await solvedResponse.json();
  assert.equal(solvedResponse.status, 200);
  assert.equal(solved.token, "RAVEN1845");
  assert.equal(solved.vault.coins, 100);

  const solvedAnagramResponse = await write("/api/puzzles/anagram-shadow/solve", "POST", { answer: "I am Lord Voldemort" });
  const solvedAnagram = await solvedAnagramResponse.json();
  assert.equal(solvedAnagramResponse.status, 200);
  assert.equal(solvedAnagram.token, "ANAGRAM01");
  assert.equal(solvedAnagram.vault.coins, 200);

  const savedResponse = await write("/api/vault/books", "POST", { bookId: "stoker-dracula" });
  const saved = await savedResponse.json();
  assert.equal(savedResponse.status, 200);
  assert.deepEqual(saved.books, ["stoker-dracula"]);

  const registration = await write("/api/auth/register", "POST", {
    name: "Reader One",
    email: "reader@example.com",
    password: "A-long-library-password-2026",
  });
  const account = await registration.json();
  assert.equal(registration.status, 201);
  assert.equal(account.user.email, "reader@example.com");
  assert.deepEqual(account.vault.books, ["stoker-dracula"]);
  assert.equal(account.vault.solved["cipher-poe"].token, "RAVEN1845");
  assert.equal(account.vault.solved["anagram-shadow"].token, "ANAGRAM01");
  cookie = registration.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie, "sign up should rotate the guest session");

  const duplicateRegistration = await write("/api/auth/register", "POST", {
    name: "Reader Two",
    email: "reader@example.com",
    password: "A-long-library-password-2026",
  });
  assert.equal(duplicateRegistration.status, 409);

  const logout = await write("/api/auth/logout", "POST", {});
  const logoutBody = await logout.json();
  assert.equal(logout.status, 200);
  assert.deepEqual(logoutBody.vault, { books: [], solved: {}, coins: 0 });
  cookie = logout.headers.get("set-cookie")?.split(";")[0];
  assert.ok(cookie, "sign out should issue a fresh guest session");

  const wrongPassword = await write("/api/auth/login", "POST", {
    email: "reader@example.com",
    password: "not-the-right-password",
  });
  assert.equal(wrongPassword.status, 401);

  const login = await write("/api/auth/login", "POST", {
    email: "reader@example.com",
    password: "A-long-library-password-2026",
  });
  const loggedIn = await login.json();
  assert.equal(login.status, 200);
  assert.deepEqual(loggedIn.vault.books, ["stoker-dracula"]);
  assert.equal(loggedIn.vault.solved["cipher-poe"].token, "RAVEN1845");
  assert.equal(loggedIn.vault.solved["anagram-shadow"].token, "ANAGRAM01");
});
