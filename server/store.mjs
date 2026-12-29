import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const dataDirectory = resolve(process.env.DATA_DIR || "data");
const databasePath = resolve(dataDirectory, "athenaeum.json");
let writeQueue = Promise.resolve();

export const store = { users: [], sessions: [], guests: {} };

export async function initializeStore() {
  await mkdir(dataDirectory, { recursive: true });
  try {
    const saved = JSON.parse(await readFile(databasePath, "utf8"));
    if (
      !saved ||
      !Array.isArray(saved.users) ||
      !Array.isArray(saved.sessions) ||
      !saved.guests ||
      typeof saved.guests !== "object" ||
      Array.isArray(saved.guests)
    ) {
      throw new Error("The stored Athenaeum data has an invalid format.");
    }
    store.users = saved.users;
    store.sessions = saved.sessions;
    store.guests = saved.guests;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      await persistStore();
      return;
    }
    throw error;
  }
}

export function persistStore() {
  const snapshot = JSON.stringify(store);
  writeQueue = writeQueue.catch(() => {}).then(async () => {
    await mkdir(dirname(databasePath), { recursive: true });
    const temporaryPath = `${databasePath}.${process.pid}.tmp`;
    await writeFile(temporaryPath, snapshot, { encoding: "utf8", mode: 0o600 });
    await rename(temporaryPath, databasePath);
  });
  return writeQueue;
}
