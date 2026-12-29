import { useEffect, useRef } from "react";
import type { Book } from "../data/books";
import { BookCover } from "./BookCover";
import { Icon } from "./Icon";

const publicDomainPdfs: Record<string, string> = {
  "shelley-frankenstein": "https://www.gutenberg.org/files/84/84-pdf.pdf",
  "stoker-dracula": "https://www.gutenberg.org/files/345/345-pdf.pdf",
  "poe-tales": "https://www.gutenberg.org/files/2147/2147-pdf.pdf",
  "wilde-dorian-gray": "https://www.gutenberg.org/files/174/174-pdf.pdf",
  "orwell-1984": "https://www.gutenberg.org/files/693/693-pdf.pdf",
  "hp-lovecraft-cthulhu": "https://www.gutenberg.org/files/68283/68283-pdf.pdf",
  "count-of-monte-cristo": "https://www.gutenberg.org/files/1184/1184-pdf.pdf",
  "hound-of-baskervilles": "https://www.gutenberg.org/files/2852/2852-pdf.pdf",
  "crime-and-punishment": "https://www.gutenberg.org/files/2554/2554-pdf.pdf",
  "paradise-lost-milton": "https://www.gutenberg.org/files/20/20-pdf.pdf",
  "machiavelli-prince": "https://www.gutenberg.org/files/1232/1232-pdf.pdf",
  "turn-of-the-screw": "https://www.gutenberg.org/files/209/209-pdf.pdf",
  "treasure-island": "https://www.gutenberg.org/files/120/120-pdf.pdf",
  "twenty-thousand-leagues": "https://www.gutenberg.org/files/164/164-pdf.pdf",
  "pride-prejudice": "https://www.gutenberg.org/files/1342/1342-pdf.pdf",
  "sherlock-complete": "https://www.gutenberg.org/files/1661/1661-pdf.pdf",
  "great-gatsby": "https://www.gutenberg.org/files/64317/64317-pdf.pdf",
  "romeo-juliet": "https://www.gutenberg.org/files/1112/1112-pdf.pdf",
  "odyssey-homer": "https://www.gutenberg.org/files/1727/1727-pdf.pdf",
  "shelley-last-man": "https://www.gutenberg.org/files/2758/2758-pdf.pdf",
  "tolstoy-war-and-peace": "https://www.gutenberg.org/files/2600/2600-pdf.pdf",
  "bronte-wuthering-heights": "https://www.gutenberg.org/files/768/768-pdf.pdf",
  "dickens-great-expectations": "https://www.gutenberg.org/files/1400/1400-pdf.pdf",
  "bronte-jane-eyre": "https://www.gutenberg.org/files/1260/1260-pdf.pdf",
  "hugo-les-miserables": "https://www.gutenberg.org/files/135/135-pdf.pdf",
  "melville-moby-dick": "https://www.gutenberg.org/files/2701/2701-pdf.pdf",
  "zarathustra": "https://www.gutenberg.org/files/43563/43563-pdf.pdf",
  "marcus-aurelius-meditations": "https://www.gutenberg.org/files/2680/2680-pdf.pdf",
  "plato-republic": "https://www.gutenberg.org/files/1497/1497-pdf.pdf",
  "aristotle-nicomachean-ethics": "https://www.gutenberg.org/files/8438/8438-pdf.pdf",
  "rousseau-social-contract": "https://www.gutenberg.org/files/46333/46333-pdf.pdf",
  "thoreau-walden": "https://www.gutenberg.org/files/2058/2058-pdf.pdf",
  "mill-on-liberty": "https://www.gutenberg.org/files/34901/34901-pdf.pdf",
  "sun-tzu-art-of-war": "https://www.gutenberg.org/files/132/132-pdf.pdf",
  "poe-murders-in-the-rue-morgue": "https://www.gutenberg.org/files/2302/2302-pdf.pdf",
};

type ReadingDialogProps = {
  book: Book | null;
  onClose: () => void;
  onToggleSaved: (book: Book) => void;
  saved: boolean;
};

export function ReadingDialog({ book, onClose, onToggleSaved, saved }: ReadingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pdfUrl = book ? publicDomainPdfs[book.id] : undefined;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (book && !dialog.open) dialog.showModal();
    if (!book && dialog.open) dialog.close();
  }, [book]);

  return (
    <dialog
      aria-labelledby="reader-title"
      className="reader-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      {book && (
        <div className="reader-layout">
          <button aria-label="Close reader" className="icon-button reader-close" onClick={onClose} type="button">
            <Icon name="close" />
          </button>
          <div className="reader-cover"><BookCover book={book} /></div>
          <div className="reader-copy">
            <p className="eyebrow">A quiet reading room</p>
            <h2 id="reader-title">{book.title}</h2>
            <p className="reader-author">by {book.author}</p>
            <div className="reader-rule" />
            <p className="reader-excerpt">
              {book.description} In the hush between one thought and the next, a story opens a little door.
              This is the beginning of your next favorite read.
            </p>
            <p className="reader-note">
              {pdfUrl
                ? "A public-domain edition is available from Project Gutenberg."
                : "This preview is a reading-room sample. The full text is not included in this collection."}
            </p>
            {pdfUrl && (
              <a className="button button--outline reader-save" href={pdfUrl} rel="noreferrer" target="_blank">
                Open the full text <Icon name="arrow" />
              </a>
            )}
            <button className="button button--outline reader-save" onClick={() => onToggleSaved(book)} type="button">
              <Icon name={saved ? "check" : "bookmark"} />
              {saved ? "Saved in your vault" : "Keep in my vault"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
