import { useState, type FormEvent } from "react";
import type { Puzzle } from "../data/puzzles";
import { Icon } from "./Icon";

type PuzzleCardProps = {
  puzzle: Puzzle;
  solved?: { token: string; reward: number };
  onSolve: (puzzle: Puzzle, answer: string) => Promise<{ token: string; reward: number }>;
};

export function PuzzleCard({ puzzle, solved, onSolve }: PuzzleCardProps) {
  const [answer, setAnswer] = useState("");
  const [hintVisible, setHintVisible] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [isCorrect, setIsCorrect] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!answer.trim()) {
      setIsCorrect(false);
      setFeedback("Enter your solution to unlock the token.");
      return;
    }
    setIsSubmitting(true);
    try {
      await onSolve(puzzle, answer);
      setIsCorrect(true);
      setFeedback("Well deciphered. Your token is now in the vault.");
    } catch (error) {
      setIsCorrect(false);
      setFeedback(error instanceof Error ? error.message : "The answer could not be checked. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function reset() {
    setAnswer("");
    setFeedback("");
    setIsCorrect(false);
    setHintVisible(false);
  }

  const alreadySolved = Boolean(solved) || isCorrect;

  return (
    <article className={`puzzle-card${alreadySolved ? " puzzle-card--solved" : ""}`}>
      <div className={`puzzle-art puzzle-art--${puzzle.motif}`} aria-hidden="true">
        <span className="puzzle-art-rune">{puzzle.kind === "anagram" ? "✧" : "⌘"}</span>
        <span className="puzzle-art-index">{puzzle.kind === "anagram" ? "A" : "C"} / {puzzle.id.split("-").at(-1)?.slice(0, 3).toUpperCase()}</span>
      </div>
      <div className="puzzle-card__body">
        <div className="puzzle-card__heading">
          <div>
            <span className="puzzle-type">{puzzle.kind === "anagram" ? "ANAGRAM" : "CRYPTogram".toUpperCase()}</span>
            <h3>{puzzle.title}</h3>
          </div>
          {alreadySolved && <span className="solved-badge"><Icon name="check" /> SOLVED</span>}
        </div>
        <div className="cipher-box">
          <span>{puzzle.kind === "anagram" ? "SCRAMBLED MANUSCRIPT" : "ENCRYPTED MANUSCRIPT"}</span>
          <p>{puzzle.encoded}</p>
        </div>
        {alreadySolved ? (
          <div className="reward-unlocked">
            <span className="reward-icon"><Icon name="lock" /></span>
            <div><span>VAULT TOKEN · {solved?.reward ?? puzzle.reward}% REWARD</span><strong>{solved?.token ?? "UNLOCKED"}</strong></div>
            <Icon name="check" />
          </div>
        ) : (
          <>
            <form className="puzzle-form" onSubmit={verify}>
              <label className="sr-only" htmlFor={`${puzzle.id}-answer`}>
                {puzzle.kind === "anagram" ? "Unscramble the phrase" : "Enter the decoded message"}
              </label>
              <input
                aria-describedby={feedback ? `${puzzle.id}-feedback` : undefined}
                aria-invalid={feedback && !isCorrect ? true : undefined}
                autoComplete="off"
                id={`${puzzle.id}-answer`}
                onChange={(event) => {
                  setAnswer(event.target.value);
                  if (feedback) setFeedback("");
                }}
                placeholder={puzzle.kind === "anagram" ? "Unscramble the phrase…" : "Enter decoded message…"}
                type="text"
                value={answer}
              />
              <button className="verify-button" disabled={isSubmitting} type="submit">
                {isSubmitting ? "Checking…" : puzzle.kind === "anagram" ? "Unscramble" : "Verify"}
                {!isSubmitting && <Icon name="arrow" />}
              </button>
            </form>
            <div className="puzzle-card__tools">
              <button className="puzzle-tool" onClick={() => setHintVisible((current) => !current)} type="button">
                <Icon name="eye" /> {hintVisible ? "Hide hint" : "Reveal hint"}
              </button>
              <button className="puzzle-tool" onClick={reset} type="button">
                <Icon name="refresh" /> Reset
              </button>
              <span className="puzzle-reward"><Icon name="sparkles" /> {puzzle.reward}% token</span>
            </div>
            {hintVisible && <p className="puzzle-hint"><Icon name="sparkles" /> {puzzle.hint}</p>}
            {feedback && (
              <p aria-live="polite" className={`puzzle-feedback${isCorrect ? " is-success" : ""}`} id={`${puzzle.id}-feedback`}>
                {feedback}
              </p>
            )}
          </>
        )}
      </div>
    </article>
  );
}
