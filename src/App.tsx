import BentoGrid from "./components/BentoGrid";
import { useEffect, useMemo, useState } from "react";
import { api, type User, type Vault } from "./api/client";
import { AccountDialog } from "./components/AccountDialog";
import { AmbientMusicPlayer } from "./components/AmbientMusicPlayer";
import { BookCard } from "./components/BookCard";
import { BookCover } from "./components/BookCover";
import { ConceptLandingPage } from "./components/ConceptLandingPage";
import { Icon } from "./components/Icon";
import { PuzzleCard } from "./components/PuzzleCard";
import { ReadingDialog } from "./components/ReadingDialog";
import { ScholarTools } from "./components/ScholarTools";
import { books, genres, type Book } from "./data/books";
import { puzzles, type Puzzle } from "./data/puzzles";
import "./bento.css";

type Theme = "dark" | "light";
type View = "library" | "vault" | "ciphers" | "tools";
type Catalog = { books: Book[]; puzzles: Puzzle[] };

const emptyVault: Vault = { books: [], solved: {}, coins: 0 };

function readTheme(): Theme {
  try {
    const saved = window.localStorage.getItem("athenaeum-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    return "dark";
  }
  return "dark";
}

function imagesFirst(list: Book[]) {
  const hasImage = (book: Book) =>
    Object.values(book).some((value) => typeof value === "string" && /\.(jpe?g|png|webp|avif)(\?.*)?$/i.test(value));
  return [...list].sort((a, b) => Number(hasImage(b)) - Number(hasImage(a)));
}

function App() {
  return window.location.pathname.replace(/\/+$/, "") === "/landing"
    ? <ConceptLandingPage />
    : <LibraryApp />;
}

function LibraryApp() {
  const [theme, setTheme] = useState<Theme>(readTheme);
  const [view, setView] = useState<View>("library");
  const [catalog, setCatalog] = useState<Catalog>({ books, puzzles });
  const [vault, setVault] = useState<Vault>(emptyVault);
  const [user, setUser] = useState<User | null>(null);
  const [activeGenre, setActiveGenre] = useState("All books");
  const [puzzleKind, setPuzzleKind] = useState("All puzzles");
  const [query, setQuery] = useState("");
  const [visibleBookCount, setVisibleBookCount] = useState(12);
  const [activeBook, setActiveBook] = useState<Book | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [serviceError, setServiceError] = useState("");
  const featuredBook = catalog.books.find((book) => book.featured) ?? catalog.books[0];

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem("athenaeum-theme", theme);
    } catch {
      return;
    }
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    async function hydrate() {
      try {
        const session = await api.session();
        const [nextVault, nextCatalog] = await Promise.all([api.vault(), api.catalog()]);
        if (cancelled) return;
        setUser(session.user);
        setVault(nextVault);
        setCatalog(nextCatalog);
        setServiceError("");
      } catch {
        if (!cancelled) setServiceError("The library service is unavailable. Refresh to reconnect to your vault.");
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filteredBooks = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return catalog.books.filter((book) => {
      const matchesGenre = activeGenre === "All books" || book.genre === activeGenre;
      const matchesSearch =
        !search || `${book.title} ${book.author} ${book.genre} ${book.description}`.toLocaleLowerCase().includes(search);
      return matchesGenre && matchesSearch;
    });
  }, [activeGenre, catalog.books, query]);

  const filteredPuzzles = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return catalog.puzzles.filter((puzzle) => {
      const matchesType = puzzleKind === "All puzzles" || puzzle.kind === puzzleKind;
      const matchesSearch = !search || `${puzzle.title} ${puzzle.hint} ${puzzle.encoded}`.toLocaleLowerCase().includes(search);
      return matchesType && matchesSearch;
    });
  }, [catalog.puzzles, puzzleKind, query]);

  function navigate(nextView: View) {
    setView(nextView);
    setQuery("");
    setVisibleBookCount(12);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function toggleBook(book: Book) {
    const saved = vault.books.includes(book.id);
    try {
      const nextVault = saved ? await api.removeBook(book.id) : await api.saveBook(book.id);
      setVault(nextVault);
      setNotice(saved ? "Removed from your issued vault." : "Filed in your issued vault.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "The book could not be saved.";
      setNotice(message);
    }
  }

  async function solvePuzzle(puzzle: Puzzle, answer: string) {
    const result = await api.solvePuzzle(puzzle.id, answer);
    setVault(result.vault);
    setNotice(`Cipher solved · ${result.reward}% token issued.`);
    return result;
  }

  async function signOut() {
    try {
      const result = await api.logout();
      setUser(null);
      setVault(result.vault);
      setNotice("You are signed out. Your vault stays with your account.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "You could not be signed out.");
    }
  }

  function handleAuthenticated(nextUser: User, nextVault: Vault) {
    setUser(nextUser);
    setVault(nextVault);
    setAccountOpen(false);
    setNotice("Your place in the Athenaeum is saved.");
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="site-header">
        <div className="header-inner mx-auto">
          <a aria-label="The Obsidian Athenaeum home" className="brand" href="#top" onClick={(event) => { event.preventDefault(); navigate("library"); }}>
            <span aria-hidden="true" className="brand-mark"><Icon name="book" /></span>
            <span className="brand-name">THE OBSIDIAN <span>ATHENAEUM</span></span>
          </a>
          <nav aria-label="Main navigation" className="main-nav">
            <button aria-current={view === "library" ? "page" : undefined} className={`nav-link${view === "library" ? " is-current" : ""}`} onClick={() => navigate("library")} type="button">
              Library Archives
            </button>
            <button aria-current={view === "vault" ? "page" : undefined} className={`nav-link${view === "vault" ? " is-current" : ""}`} onClick={() => navigate("vault")} type="button">
              My Issued Vault <span className="vault-count">{vault.books.length + Object.keys(vault.solved).length}</span>
            </button>
            <button aria-current={view === "ciphers" ? "page" : undefined} className={`nav-link${view === "ciphers" ? " is-current" : ""}`} onClick={() => navigate("ciphers")} type="button">
              Gothic Ciphers
            </button>
            <button aria-current={view === "tools" ? "page" : undefined} className={`nav-link${view === "tools" ? " is-current" : ""}`} onClick={() => navigate("tools")} type="button">
              Scholar Tools
            </button>
          </nav>
          <div className="header-actions">
            {user ? (
              <button className="account-trigger" onClick={() => void signOut()} title={`Sign out ${user.name}`} type="button">
                <span className="account-avatar">{user.name.slice(0, 1).toLocaleUpperCase()}</span>
                <span className="account-name">Sign out</span>
              </button>
            ) : (
              <button className="enter-vault" onClick={() => setAccountOpen(true)} type="button">
                <Icon name="lock" /> Enter vault
              </button>
            )}
            <button aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`} className="theme-toggle" onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")} type="button">
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        {serviceError && <div className="service-alert" role="alert">{serviceError} <button onClick={() => window.location.reload()} type="button">Reconnect</button></div>}
        {view === "library" && (
          <>
            <section aria-labelledby="hero-title" className="hero-section" id="top">
              <div className="hero-glow" />
              <div className="hero-inner mx-auto">
                <div className="hero-copy">
                  <p className="eyebrow hero-eyebrow"><span /> THE ATHENAEUM · EST. IN THE IN-BETWEEN</p>
                  <h1 id="hero-title">The Obsidian <em>Athenaeum.</em></h1>
                  <p className="hero-description">
                    A library for the curious. Wander the archives, keep a few words close, and follow the ciphers hidden in the margins.
                  </p>
                  <div className="hero-actions">
                    <button className="button button--gold" onClick={() => document.getElementById("archives")?.scrollIntoView()} type="button">
                      Browse the archives <Icon name="arrow" />
                    </button>
                    <button className="button button--quiet" onClick={() => navigate("ciphers")} type="button">
                      <Icon name="sparkles" /> Try a cipher
                    </button>
                  </div>
                  <div className="hero-note"><span className="note-rule" /> A LITTLE DARKNESS. A LITTLE WONDER.</div>
                </div>
                <div aria-hidden="true" className="hero-art">
                  <img
                    alt=""
                    className="hero-art-photo"
                    sizes="(max-width: 640px) 235px, (max-width: 900px) 40vw, 550px"
                    src="/images/photo-1464822759023-fed622ff2c3b.jpg"
                    srcSet="/images/14_photo-1464822759023-fed622ff2c3b.jpg 1200w, /images/photo-1464822759023-fed622ff2c3b.jpg 2000w"
                  />
                  <div className="moon-disc" />
                  <div className="arch arch-outer"><div className="arch arch-inner" /></div>
                  <div className="arch-books"><span /><span /><span /><span /><span /><span /></div>
                  <div className="arch-floor" />
                  <div className="hero-art-label">A LIBRARY WITHOUT WALLS</div>
                  <span className="hero-star hero-star--one">✦</span>
                  <span className="hero-star hero-star--two">✧</span>
                  <span className="hero-star hero-star--three">·</span>
                </div>
              </div>
              <div className="hero-bottomline mx-auto">
                <span>For the curious, the restless, the almost-asleep</span>
                <span className="hero-collection-count">16 CIPHERS · {catalog.books.length} BOOKS · INFINITE MARGINS</span>
              </div>
            </section>

            {featuredBook && (
              <section aria-labelledby="featured-title" className="featured-section">
                <div className="section-inner mx-auto">
                  <div className="section-kicker"><span>01</span> THE CURATOR'S DESK</div>
                  <div className="featured-card">
                    <div className="featured-copy">
                      <p className="eyebrow"><span className="gold-dot" /> THIS WEEK'S DISCOVERY</p>
                      <h2 id="featured-title">A promise from science. <em>A shadow from the past.</em></h2>
                      <p className="featured-text">{featuredBook.description}</p>
                      <div className="featured-meta"><span>{featuredBook.author}</span><span aria-hidden="true">·</span><span>{featuredBook.genre}</span></div>
                      <div className="featured-actions">
                        <button className="button button--gold" onClick={() => setActiveBook(featuredBook)} type="button">Enter the story <Icon name="arrow" /></button>
                        <button aria-pressed={vault.books.includes(featuredBook.id)} className={`text-button${vault.books.includes(featuredBook.id) ? " is-saved" : ""}`} onClick={() => void toggleBook(featuredBook)} type="button">
                          <Icon name={vault.books.includes(featuredBook.id) ? "check" : "bookmark"} />
                          {vault.books.includes(featuredBook.id) ? "In your vault" : "Save for later"}
                        </button>
                      </div>
                    </div>
                    <div className="featured-book">
                      <div className="featured-book-glow" />
                      <BookCover book={featuredBook} />
                      <span className="featured-book-caption">A GOTHIC TALE · NO. 001</span>
                    </div>
                    <span aria-hidden="true" className="featured-watermark">I</span>
                  </div>
                </div>
              </section>
            )}

            <section aria-labelledby="archives-title" className="collection-section" id="archives">
              <div className="section-inner mx-auto">
                <div className="section-kicker"><span>02</span> LIBRARY ARCHIVES</div>
                <div className="collection-heading">
                  <div><h2 id="archives-title">Find your <em>next elsewhere.</em></h2><p>Browse a few of our favorite doorways.</p></div>
                  <CatalogSearch onChange={setQuery} value={query} />
                </div>
                <div className="genre-row">
                  <div aria-label="Filter books by genre" className="genre-chips" role="group">
                    {genres.map((genre) => (
                      <button aria-pressed={activeGenre === genre} className={`genre-chip${activeGenre === genre ? " is-selected" : ""}`} key={genre} onClick={() => { setActiveGenre(genre); setVisibleBookCount(12); }} type="button">{genre}</button>
                    ))}
                  </div>
                  <span aria-live="polite" className="result-count">{filteredBooks.length} BOOKS</span>
                </div>
                {filteredBooks.length > 0 ? (
                  <div className="book-grid">
                    {imagesFirst(filteredBooks).slice(0, visibleBookCount).map((book) => (
                      <BookCard book={book} key={book.id} onRead={setActiveBook} onToggleSaved={(selected) => void toggleBook(selected)} saved={vault.books.includes(book.id)} />
                    ))}
                  </div>
                ) : <EmptyState title="No books in these stacks." text="Try another title, author, or room." onReset={() => { setQuery(""); setActiveGenre("All books"); }} />}
                {filteredBooks.length > visibleBookCount && (
                  <button className="load-more" onClick={() => setVisibleBookCount((current) => current + 12)} type="button">
                    Load more from the archives <span>{Math.min(visibleBookCount, filteredBooks.length)} / {filteredBooks.length}</span>
                  </button>
                )}
              </div>
            </section>
            <BentoGrid
              solved={Object.keys(vault.solved).length}
              total={catalog.puzzles.length}
              onStart={() => navigate("ciphers")}
              onVault={() => navigate("vault")}
              onTools={() => navigate("tools")}
              onBrowse={() => document.getElementById("archives")?.scrollIntoView()}
              onToggleTheme={() => setTheme((current) => current === "dark" ? "light" : "dark")}
            />
            <CallToAction onClick={() => navigate("ciphers")} />
          </>
        )}

        {view === "ciphers" && (
          <section aria-labelledby="cipher-page-title" className="cipher-page">
            <div className="section-inner mx-auto">
              <div className="cipher-page-intro">
                <div className="section-kicker"><span>03</span> THE LOWER ARCHIVES</div>
                <p className="eyebrow"><span className="gold-dot" /> A TEST OF WIT & WONDER</p>
                <h1 id="cipher-page-title">Gothic Cryptogram <em>Vault & Literary Puzzles</em></h1>
                <p>Decode a line from the old shelves. Solve a cipher to issue a token and add a little lore to your vault.</p>
                <div className="cipher-stats">
                  <span><strong>{catalog.puzzles.length}</strong> sealed messages</span>
                  <span><strong>{Object.keys(vault.solved).length}</strong> tokens collected</span>
                  <span><strong>{vault.coins}</strong> obsidian coins</span>
                </div>
              </div>
              <div className="cipher-controls">
                <div className="cipher-tabs" role="group" aria-label="Filter puzzle type">
                  {["All puzzles", "cipher", "anagram"].map((kind) => (
                    <button aria-pressed={puzzleKind === kind} className={`genre-chip${puzzleKind === kind ? " is-selected" : ""}`} key={kind} onClick={() => setPuzzleKind(kind)} type="button">
                      {kind === "All puzzles" ? kind : kind === "cipher" ? "Cryptograms" : "Anagrams"}
                    </button>
                  ))}
                </div>
                <CatalogSearch onChange={setQuery} value={query} />
                <span aria-live="polite" className="result-count">{filteredPuzzles.length} CHALLENGES</span>
              </div>
              {filteredPuzzles.length > 0 ? (
                <div className="puzzle-grid">
                  {filteredPuzzles.map((puzzle) => (
                    <PuzzleCard key={puzzle.id} onSolve={solvePuzzle} puzzle={puzzle} solved={vault.solved[puzzle.id]} />
                  ))}
                </div>
              ) : <EmptyState title="No messages in these margins." text="Try a different phrase or return to all puzzles." onReset={() => { setQuery(""); setPuzzleKind("All puzzles"); }} />}
            </div>
          </section>
        )}

        {view === "vault" && (
          <section aria-labelledby="vault-title" className="vault-page">
            <div className="section-inner mx-auto">
              <div className="section-kicker"><span>04</span> YOUR PRIVATE SHELF</div>
              <div className="vault-heading">
                <div><p className="eyebrow"><Icon name="lock" /> MY ISSUED VAULT</p><h1 id="vault-title">Kept close. <em>Kept yours.</em></h1><p>Books you have set aside, and the secrets you have earned.</p></div>
                <div className="coin-display"><Icon name="coins" /><strong>{vault.coins}</strong><span>OBSIDIAN COINS</span></div>
              </div>
              {!user && (
                <div className="guest-notice">
                  <Icon name="sparkles" /><p>Your vault is saved on this device. Create an account to carry it with you.</p>
                  <button className="text-button" onClick={() => setAccountOpen(true)} type="button">Keep my place <Icon name="arrow" /></button>
                </div>
              )}
              <div className="vault-section-heading"><h2>Issued tokens <span>{Object.keys(vault.solved).length}</span></h2></div>
              {Object.keys(vault.solved).length ? (
                <div className="token-grid">
                  {catalog.puzzles.filter((puzzle) => vault.solved[puzzle.id]).map((puzzle) => {
                    const solved = vault.solved[puzzle.id]!;
                    return <article className="token-card" key={puzzle.id}><span className="token-seal"><Icon name="lock" /></span><div><span>{puzzle.kind === "anagram" ? "ANAGRAM" : "CRYPTogram".toUpperCase()} · {solved.reward}% REWARD</span><h3>{puzzle.title}</h3><p>{solved.token}</p><small>Issued {new Date(solved.solvedAt).toLocaleDateString()}</small></div><Icon name="check" /></article>;
                  })}
                </div>
              ) : <EmptyState title="No secrets issued yet." text="Solve a cipher and its token will find a home here." onReset={() => navigate("ciphers")} action="Visit the cipher vault" />}

              <div className="vault-section-heading vault-books-heading"><h2>Books set aside <span>{vault.books.length}</span></h2></div>
              {vault.books.length ? (
                <div className="book-grid">
                  {imagesFirst(catalog.books.filter((book) => vault.books.includes(book.id))).map((book) => (
                    <BookCard book={book} key={book.id} onRead={setActiveBook} onToggleSaved={(selected) => void toggleBook(selected)} saved />
                  ))}
                </div>
              ) : <EmptyState title="A shelf with room to grow." text="Save a book from the archives and it will wait here." onReset={() => navigate("library")} action="Browse the archives" />}
            </div>
          </section>
        )}

        {view === "tools" && (
          <ScholarTools books={catalog.books} onRead={setActiveBook} />
        )}
      </main>

      <AmbientMusicPlayer />
      <footer className="site-footer">
        <div className="footer-inner mx-auto">
          <a aria-label="The Obsidian Athenaeum home" className="brand footer-brand" href="#top" onClick={(event) => { event.preventDefault(); navigate("library"); }}>
            <span aria-hidden="true" className="brand-mark"><Icon name="book" /></span><span className="brand-name">THE OBSIDIAN <span>ATHENAEUM</span></span>
          </a>
          <p>A little darkness. A little wonder. Always another story.</p>
          <a className="landing-concept-link" href="/landing">Explore the orbital concept</a>
          <span className="footer-colophon">© 2026 THE OBSIDIAN ATHENAEUM</span>
        </div>
      </footer>

      <ReadingDialog book={activeBook} onClose={() => setActiveBook(null)} onToggleSaved={toggleBook} saved={activeBook ? vault.books.includes(activeBook.id) : false} />
      <AccountDialog onAuthenticated={handleAuthenticated} onClose={() => setAccountOpen(false)} open={accountOpen} />
      <div aria-live="polite" className={`toast${notice ? " toast--visible" : ""}`} role="status">{notice}</div>
    </div>
  );
}

function CatalogSearch({ onChange, value }: { onChange: (value: string) => void; value: string }) {
  return (
    <div className="catalog-search">
      <Icon name="search" />
      <label className="sr-only" htmlFor="catalog-search">Search titles, authors, and themes</label>
      <input autoComplete="off" id="catalog-search" onChange={(event) => onChange(event.target.value)} placeholder="Search titles, authors, themes…" type="search" value={value} />
      {value && <button aria-label="Clear search" onClick={() => onChange("")} type="button"><Icon name="close" /></button>}
    </div>
  );
}

function EmptyState({ title, text, onReset, action = "Return to the collection" }: { title: string; text: string; onReset: () => void; action?: string }) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">✧</span><h3>{title}</h3><p>{text}</p>
      <button className="text-button" onClick={onReset} type="button">{action} <Icon name="arrow" /></button>
    </div>
  );
}

function CallToAction({ onClick }: { onClick: () => void }) {
  return (
    <section className="cta-section">
      <div className="section-inner mx-auto">
        <p className="section-kicker"><span>03</span> THE LOWER ARCHIVES</p>
        <div><h2>Some words are <em>meant to be found.</em></h2><p>Take a breath. Follow the clues. Leave with a new secret.</p></div>
        <button className="button button--gold" onClick={onClick} type="button">Enter the cipher vault <Icon name="arrow" /></button>
      </div>
    </section>
  );
}

export default App;

