import catalogPuzzles from "../../shared/puzzles.json";

export type PuzzleKind = "cipher" | "anagram";

export type Puzzle = {
  id: string;
  title: string;
  encoded: string;
  hint: string;
  reward: number;
  kind: PuzzleKind;
  motif: string;
};

export const puzzles: Puzzle[] = catalogPuzzles.map((puzzle) => {
  let kind: PuzzleKind;
  switch (puzzle.kind) {
    case "cipher":
      kind = "cipher";
      break;
    case "anagram":
      kind = "anagram";
      break;
    default:
      throw new Error(`Unsupported puzzle type: ${puzzle.kind}`);
  }
  return { ...puzzle, kind };
});
