import { useEffect, useRef } from "react";
import type { Book } from "../data/books";
import { BookCover } from "./BookCover";
import { Icon } from "./Icon";

type ReadingDialogProps = {
  book: Book | null;
  onClose: () => void;
  onToggleSaved: (book: Book) => void;
  saved: boolean;
};

export function ReadingDialog({ book, onClose, onToggleSaved, saved }: ReadingDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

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
              This preview is a reading-room sample. The full text is not included in this collection.
            </p>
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
