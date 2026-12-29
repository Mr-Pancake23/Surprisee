import type { Book } from "../data/books";
import { bookRarities } from "../data/rarities";
import { BookCover } from "./BookCover";
import { Icon } from "./Icon";

type BookCardProps = {
  book: Book;
  saved: boolean;
  onRead: (book: Book) => void;
  onToggleSaved: (book: Book) => void;
};

export function BookCard({ book, saved, onRead, onToggleSaved }: BookCardProps) {
  const rarity = bookRarities[book.id] ?? "Curated";
  return (
    <article className="book-card group">
      <button
        aria-label={`Read ${book.title}`}
        className="cover-button"
        onClick={() => onRead(book)}
        type="button"
      >
        <BookCover book={book} />
        <span className={`book-rarity${rarity === "Curated" ? " book-rarity--curated" : ""}`}>{rarity}</span>
        <span className="cover-read-link">
          <span>Open book</span>
          <Icon name="arrow" />
        </span>
      </button>
      <div className="book-card__details">
        <div className="book-card__eyebrow">
          <span>{book.genre}</span>
          <span className="rating"><Icon name="star" /> {book.rating}</span>
        </div>
        <h3>{book.title}</h3>
        <p>{book.author}</p>
        <div className="book-card__bottom">
          <span>{book.pages ? `${book.pages} pages` : "In the archives"}</span>
          <button
            aria-label={`${saved ? "Remove from" : "Add to"} my vault: ${book.title}`}
            aria-pressed={saved}
            className={`save-button${saved ? " is-saved" : ""}`}
            onClick={() => onToggleSaved(book)}
            type="button"
          >
            <Icon name={saved ? "check" : "bookmark"} />
            <span>{saved ? "In vault" : "Save"}</span>
          </button>
        </div>
      </div>
    </article>
  );
}
