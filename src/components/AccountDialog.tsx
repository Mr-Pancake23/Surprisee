import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type User, type Vault } from "../api/client";
import { Icon } from "./Icon";

type AccountDialogProps = {
  onAuthenticated: (user: User, vault: Vault) => void;
  onClose: () => void;
  open: boolean;
};

export function AccountDialog({ onAuthenticated, onClose, open }: AccountDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = mode === "register"
        ? await api.register(name, email, password)
        : await api.login(email, password);
      onAuthenticated(result.user, result.vault);
      setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Your account could not be opened. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      aria-labelledby="account-title"
      className="account-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      ref={dialogRef}
    >
      <button aria-label="Close account window" className="icon-button account-close" onClick={onClose} type="button">
        <Icon name="close" />
      </button>
      <div aria-hidden="true" className="account-sigil"><Icon name="book" /></div>
      <p className="eyebrow">YOUR PLACE IN THE ATHENAEUM</p>
      <h2 id="account-title">{mode === "register" ? "Keep your place." : "Welcome back."}</h2>
      <p className="account-intro">
        {mode === "register"
          ? "Create an account to carry your vault and discoveries between visits."
          : "Return to your vault, saved books, and collected tokens."}
      </p>
      <form className="account-form" onSubmit={submit}>
        {mode === "register" && (
          <label>
            Name
            <input autoComplete="name" maxLength={80} onChange={(event) => setName(event.target.value)} required value={name} />
          </label>
        )}
        <label>
          Email
          <input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} />
        </label>
        <label>
          Password
          <input
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            minLength={mode === "register" ? 10 : undefined}
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
          {mode === "register" && <span className="field-note">Use at least 10 characters.</span>}
        </label>
        {error && <p aria-live="polite" className="account-error" role="alert">{error}</p>}
        <button className="button button--gold account-submit" disabled={busy} type="submit">
          {busy ? "One moment…" : mode === "register" ? "Create my account" : "Sign in"}
          {!busy && <Icon name="arrow" />}
        </button>
      </form>
      <p className="account-switch">
        {mode === "register" ? "Already have a place here?" : "New to the Athenaeum?"}{" "}
        <button
          onClick={() => {
            setMode((current) => current === "register" ? "login" : "register");
            setError("");
          }}
          type="button"
        >
          {mode === "register" ? "Sign in" : "Create an account"}
        </button>
      </p>
    </dialog>
  );
}
