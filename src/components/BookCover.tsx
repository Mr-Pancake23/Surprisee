import type { Book } from "../data/books";

type BookCoverProps = {
  book: Book;
  compact?: boolean;
};

export function BookCover({ book, compact = false }: BookCoverProps) {
  return (
    <div
      aria-label={`Cover of ${book.title}`}
      className={`book-cover cover-${book.palette}${compact ? " book-cover--compact" : ""}`}
      role="img"
    >
      <span className="cover-frame" />
      <span aria-hidden="true" className="cover-emblem">{book.emblem}</span>
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{book.author}</span>
      <span className="cover-publisher">ATHENAEUM EDITIONS</span>
    </div>
  );
}
