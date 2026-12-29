import { useEffect, useRef, useState } from "react";
import type { Book } from "../data/books";
import { BookCover } from "./BookCover";

type StudyState = {
  target: number;
  finishedBooks: string[];
  notes: string;
};

type LoreQuestion = {
  prompt: string;
  choices: string[];
  answer: string;
};

const STORAGE_KEY = "athenaeum-scholar-tools";
const initialStudyState: StudyState = { target: 12, finishedBooks: [], notes: "" };
const loreQuestions: LoreQuestion[] = [
  { prompt: "Who created the creature in Mary Shelley's famous novel?", choices: ["Victor Frankenstein", "Count Dracula", "Edgar Allan Poe"], answer: "Victor Frankenstein" },
  { prompt: "Which novel introduced the phrase 'Big Brother is watching you'?", choices: ["Brave New World", "1984", "Fahrenheit 451"], answer: "1984" },
  { prompt: "Who wrote The Picture of Dorian Gray?", choices: ["Oscar Wilde", "Bram Stoker", "Mary Shelley"], answer: "Oscar Wilde" },
];

function readStudyState(): StudyState {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) return initialStudyState;
    const parsed: unknown = JSON.parse(saved);
    if (!parsed || typeof parsed !== "object") return initialStudyState;
    const value = parsed as Partial<StudyState>;
    return {
      target: Number.isInteger(value.target) && value.target! > 0 ? value.target! : initialStudyState.target,
      finishedBooks: Array.isArray(value.finishedBooks)
        ? value.finishedBooks.filter((id): id is string => typeof id === "string")
        : [],
      notes: typeof value.notes === "string" ? value.notes : "",
    };
  } catch {
    return initialStudyState;
  }
}

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function ScholarTools({ books, onRead }: { books: Book[]; onRead: (book: Book) => void }) {
  const [study, setStudy] = useState<StudyState>(readStudyState);
  const [storageWarning, setStorageWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [pickedBook, setPickedBook] = useState<Book | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [selectedGenre, setSelectedGenre] = useState("All books");
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizChoice, setQuizChoice] = useState("");
  const [quizMessage, setQuizMessage] = useState("");
  const spinTimer = useRef<number | null>(null);
  const question = loreQuestions[quizIndex % loreQuestions.length];
  const progress = Math.min(100, Math.round((study.finishedBooks.length / study.target) * 100));

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(study));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [study]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return remaining - 1;
      });
      setElapsedSeconds((elapsed) => elapsed + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => () => {
    if (spinTimer.current !== null) window.clearTimeout(spinTimer.current);
  }, []);

  function chooseFromWheel() {
    if (!books.length || spinning) return;
    setSpinning(true);
    spinTimer.current = window.setTimeout(() => {
      setPickedBook(books[Math.floor(Math.random() * books.length)] ?? null);
      setSpinning(false);
    }, 1050);
  }

  function recommendByGenre() {
    const candidates = selectedGenre === "All books"
      ? books
      : books.filter((book) => book.genre === selectedGenre);
    setPickedBook(candidates[Math.floor(Math.random() * candidates.length)] ?? null);
  }

  function markFinished(book: Book) {
    setStudy((current) => current.finishedBooks.includes(book.id)
      ? current
      : { ...current, finishedBooks: [...current.finishedBooks, book.id] });
  }

  function checkAnswer() {
    if (!quizChoice) {
      setQuizMessage("Choose an answer to enter the arena.");
      return;
    }
    if (quizChoice === question.answer) {
      setQuizMessage("Correct. The archive remembers.");
      setQuizChoice("");
      setQuizIndex((current) => current + 1);
      return;
    }
    setQuizMessage("Not quite. Read the clue again and try once more.");
  }

  return (
    <section aria-labelledby="scholar-tools-title" className="scholar-tools-page">
      <div className="section-inner mx-auto">
        <div className="section-kicker"><span>05</span> THE SCRIPTORIUM</div>
        <div className="scholar-tools-intro">
          <p className="eyebrow">A room for focused minds</p>
          <h1 id="scholar-tools-title">Scholar’s <em>tools.</em></h1>
          <p>Set a quiet intention, find your next book, and leave a note in the margin.</p>
        </div>

        <div className="scholar-tools-grid">
          <article className="scholar-tool-card scholar-tool-card--goal">
            <p className="eyebrow">Your reading year</p>
            <h2>Small pages add up.</h2>
            <div className="goal-stats">
              <strong>{study.finishedBooks.length}</strong>
              <span>of {study.target} books completed</span>
            </div>
            <div aria-label={`${progress}% of annual reading goal`} className="goal-track" role="progressbar" aria-valuemax={100} aria-valuemin={0} aria-valuenow={progress}>
              <span style={{ width: `${progress}%` }} />
            </div>
            <label className="goal-input" htmlFor="annual-goal">Annual book goal
              <input
                id="annual-goal"
                max="365"
                min="1"
                onChange={(event) => {
                  const target = Math.min(365, Number(event.target.value));
                  if (Number.isInteger(target) && target > 0) setStudy((current) => ({ ...current, target }));
                }}
                type="number"
                value={study.target}
              />
            </label>
          </article>

          <article className="scholar-tool-card scholar-tool-card--timer">
            <p className="eyebrow">The focus room</p>
            <h2>One page at a time.</h2>
            <output aria-live="off" className="focus-clock">{formatTime(secondsLeft)}</output>
            <p className="focus-caption">{Math.floor(elapsedSeconds / 60)} focused minutes this session</p>
            <div className="focus-actions">
              <button className="button button--gold" disabled={secondsLeft === 0} onClick={() => setTimerRunning((current) => !current)} type="button">
                {timerRunning ? "Pause session" : secondsLeft === 0 ? "Session complete" : "Begin 25 minutes"}
              </button>
              <button aria-label="Reset focus timer" className="icon-button" onClick={() => { setTimerRunning(false); setSecondsLeft(25 * 60); setElapsedSeconds(0); }} type="button">↺</button>
            </div>
          </article>

          <article className="scholar-tool-card scholar-tool-card--wheel">
            <p className="eyebrow">The wheel of fate</p>
            <h2>Let the shelves decide.</h2>
            <button
              aria-label="Choose a random book from the archive"
              className={`fate-wheel${spinning ? " is-spinning" : ""}`}
              disabled={spinning || books.length === 0}
              onClick={chooseFromWheel}
              type="button"
            >
              <span aria-hidden="true">✦</span>
              <span>{spinning ? "Consulting the stacks…" : "Choose my next read"}</span>
            </button>
            {pickedBook && (
              <div className="fate-pick">
                <BookCover book={pickedBook} compact />
                <div>
                  <span>THE ORACLE CHOSE</span>
                  <h3>{pickedBook.title}</h3>
                  <p>{pickedBook.author}</p>
                  <button className="text-button" onClick={() => onRead(pickedBook)} type="button">Open this book →</button>
                </div>
              </div>
            )}
          </article>

          <article className="scholar-tool-card scholar-tool-card--oracle">
            <p className="eyebrow">A considered recommendation</p>
            <h2>Ask the Oracle.</h2>
            <label className="goal-input" htmlFor="oracle-genre">Choose a shelf
              <select id="oracle-genre" onChange={(event) => setSelectedGenre(event.target.value)} value={selectedGenre}>
                <option>All books</option>
                {[...new Set(books.map((book) => book.genre))].map((genre) => <option key={genre}>{genre}</option>)}
              </select>
            </label>
            <button className="button button--outline" onClick={recommendByGenre} type="button">Find a doorway</button>
            {pickedBook && <p className="oracle-result">Perhaps <strong>{pickedBook.title}</strong> by {pickedBook.author} is waiting for you.</p>}
          </article>

          <article className="scholar-tool-card scholar-tool-card--journal">
            <p className="eyebrow">The scriptorium journal</p>
            <h2>Keep a thought.</h2>
            <label className="sr-only" htmlFor="scholar-notes">Private reading notes</label>
            <textarea
              id="scholar-notes"
              onChange={(event) => setStudy((current) => ({ ...current, notes: event.target.value }))}
              placeholder="A line to remember, a question to return to…"
              value={study.notes}
            />
            <p aria-live="polite" className="journal-status">{storageWarning ? "Notes could not be saved in this browser." : "Saved privately on this device."}</p>
          </article>

          <article className="scholar-tool-card scholar-tool-card--quiz">
            <p className="eyebrow">Gothic quizzes & lore arena</p>
            <h2>Test the margins.</h2>
            <p className="lore-question">{question.prompt}</p>
            <div aria-label="Answer choices" className="lore-choices" role="group">
              {question.choices.map((choice) => (
                <button
                  aria-pressed={quizChoice === choice}
                  className={quizChoice === choice ? "is-selected" : ""}
                  key={choice}
                  onClick={() => { setQuizChoice(choice); setQuizMessage(""); }}
                  type="button"
                >
                  {choice}
                </button>
              ))}
            </div>
            <div className="quiz-footer">
              <button className="text-button" onClick={checkAnswer} type="button">Check answer →</button>
              <span aria-live="polite">{quizMessage}</span>
            </div>
          </article>

          <article className="scholar-tool-card scholar-tool-card--finish">
            <p className="eyebrow">Your issued vault</p>
            <h2>Mark a book finished.</h2>
            <label className="goal-input" htmlFor="finished-book">Recently completed
              <select id="finished-book" onChange={(event) => setPickedBook(books.find((book) => book.id === event.target.value) ?? null)} value={pickedBook?.id ?? ""}>
                <option value="">Choose from the archive</option>
                {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
              </select>
            </label>
            <button
              className="button button--outline"
              disabled={!pickedBook || study.finishedBooks.includes(pickedBook.id)}
              onClick={() => pickedBook && markFinished(pickedBook)}
              type="button"
            >
              {pickedBook && study.finishedBooks.includes(pickedBook.id) ? "Already in your reading year" : "Add to reading year"}
            </button>
          </article>
        </div>
        <p className="scholar-tools-footnote">Study notes, reading goals, and completed titles are stored locally in this browser.</p>
      </div>
    </section>
  );
}
