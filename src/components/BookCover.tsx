import type { Book } from "../data/books";

const coverImages: Record<string, string> = {
  "asoiaf-game-of-thrones": "/images/covers/9780553573404-L.jpg",
  "orwell-1984": "/images/covers/9780451524935-L.jpg",
  "good-girls-guide": "/images/covers/9781984896391-L.jpg",
  "one-of-us-is-lying": "/images/covers/9781524714680-L.jpg",
  "mcmanus-one-of-us-is-lying": "/images/covers/9781524714680-L.jpg",
  "lord-of-the-flies": "/images/covers/9780399501487-L.jpg",
  "hound-of-baskervilles": "/images/covers/9780486282145-L.jpg",
  "murder-orient-express": "/images/covers/9780062693662-L.jpg",
  "christie-murder-on-the-orient-express": "/images/covers/9780062693662-L.jpg",
  "and-then-there-were-none": "/images/covers/9780062073488-L.jpg",
  "christie-and-then-there-were-none": "/images/covers/9780062073488-L.jpg",
  "sherlock-complete": "/images/covers/9780486474915-L.jpg",
  "brown-da-vinci-code": "/images/covers/9780307474278-L.jpg",
  "green-fault-in-our-stars": "/images/covers/9780525478812-L.jpg",
  "thomas-hate-u-give": "/images/covers/9780062498533-L.jpg",
  "chandler-the-big-sleep": "/images/covers/9780394758282-L.jpg",
};

type BookCoverProps = {
  book: Book;
  compact?: boolean;
};

export function BookCover({ book, compact = false }: BookCoverProps) {
  const image = coverImages[book.id];
  if (image) {
    return (
      <div
        aria-label={`Cover of ${book.title}`}
        className={`book-cover book-cover--photo${compact ? " book-cover--compact" : ""}`}
        role="img"
      >
        <img alt="" loading="lazy" src={image} />
      </div>
    );
  }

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
