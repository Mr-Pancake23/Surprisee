import catalogBooks from "../../shared/books.json";

export type Book = {
  id: string;
  title: string;
  author: string;
  genre: string;
  pages: number;
  rating: string;
  description: string;
  palette: string;
  emblem: string;
  featured?: boolean;
};

export const books: Book[] = catalogBooks;
export const genres = ["All books", ...new Set(catalogBooks.map((book) => book.genre))];
