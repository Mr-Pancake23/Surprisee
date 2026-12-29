import type { Book } from "../data/books";
import type { Puzzle } from "../data/puzzles";

export type User = { id: string; name: string; email: string };
export type SolvedPuzzle = { token: string; reward: number; solvedAt: string };
export type Vault = { books: string[]; solved: Record<string, SolvedPuzzle>; coins: number };

type ApiOptions = {
  method?: "GET" | "POST" | "DELETE";
  body?: unknown;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method ?? "GET";
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(method !== "GET" ? { "X-Requested-With": "Athenaeum" } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message =
      typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
        ? result.error
        : "The request could not be completed.";
    throw new ApiError(message, response.status);
  }
  return result as T;
}

export const api = {
  health: () => request<{ ok: boolean }>("/api/health"),
  catalog: () => request<Catalog>("/api/catalog"),
  session: () => request<{ user: User | null }>("/api/me"),
  vault: () => request<Vault>("/api/vault"),
  saveBook: (bookId: string) => request<Vault>("/api/vault/books", { method: "POST", body: { bookId } }),
  removeBook: (bookId: string) =>
    request<Vault>(`/api/vault/books/${encodeURIComponent(bookId)}`, { method: "DELETE" }),
  solvePuzzle: (puzzleId: string, answer: string) =>
    request<{ token: string; reward: number; solvedAt: string; vault: Vault }>(
      `/api/puzzles/${encodeURIComponent(puzzleId)}/solve`,
      { method: "POST", body: { answer } },
    ),
  register: (name: string, email: string, password: string) =>
    request<{ user: User; vault: Vault }>("/api/auth/register", {
      method: "POST",
      body: { name, email, password },
    }),
  login: (email: string, password: string) =>
    request<{ user: User; vault: Vault }>("/api/auth/login", { method: "POST", body: { email, password } }),
  logout: () => request<{ user: null; vault: Vault }>("/api/auth/logout", { method: "POST" }),
};

type Catalog = {
  books: Book[];
  puzzles: Puzzle[];
};
