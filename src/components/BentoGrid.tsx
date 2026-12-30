import { type ReactNode } from "react";

const icon = (symbol: string) =>
  function Icon({ className = "" }: { className?: string }) {
    return <span aria-hidden className={`inline-grid place-items-center leading-none ${className}`}>{symbol}</span>;
  };
const BookOpen = icon("📖"), Feather = icon("🪶"), KeyRound = icon("🗝️"),
  Lamp = icon("💡"), Library = icon("📚");

type Props = {
  solved?: number;
  total?: number;
  onStart?: () => void;
  onVault?: () => void;
  onTools?: () => void;
  onBrowse?: () => void;
  onToggleTheme?: () => void;
};

const muted = "opacity-70";
const title = "font-semibold tracking-tight";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c9a45c]";

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <article
      className={`relative overflow-hidden rounded-3xl border border-current/15 bg-current/[0.03] p-6 transition duration-300 hover:border-[#c9a45c]/60 motion-safe:hover:-translate-y-1 lg:p-8 ${className}`}
    >
      {children}
    </article>
  );
}

function HeroCard({ onStart }: { onStart?: () => void }) {
  return (
    <Card className="flex flex-col justify-between gap-10 md:col-span-6 lg:col-span-8">
      <div className="relative max-w-lg">
        <h2 className={`${title} text-3xl sm:text-5xl`}>Every locked shelf has a cipher</h2>
        <p className={`${muted} mt-4`}>
          Browse the archive, keep a private vault and solve literary puzzles to earn tokens.
        </p>
      </div>
      <button
        type="button"
        onClick={onStart}
        className={`button button--gold relative self-start ${focus}`}
      >
        Solve a puzzle
      </button>
    </Card>
  );
}

function ReadingRoomCard({ onToggleTheme, onTools, onBrowse }: Props) {
  const actions = [
    { label: "Switch light or dark", Icon: Lamp, run: onToggleTheme },
    { label: "Open Scholar Tools", Icon: Feather, run: onTools },
    { label: "Browse the archives", Icon: Library, run: onBrowse },
  ];
  return (
    <Card className="flex flex-col gap-6 md:col-span-3 md:row-span-2 lg:col-span-4">
      <h3 className={`${title} text-xl`}>Reading room</h3>
      <div aria-hidden className="grid min-h-40 flex-1 place-items-center rounded-2xl border border-current/15 bg-[#c9a45c]/15">
        <BookOpen className="text-5xl" />
      </div>
      <ul className="space-y-2">
        {actions.map(({ label, Icon, run }) => (
          <li key={label}>
            <button type="button" onClick={run} className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-current/5 p-3 text-left text-sm transition hover:bg-current/10 ${focus}`}>
              <Icon />
              {label}
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function StatCard({ solved = 0, total = 16 }: Props) {
  return (
    <Card className="md:col-span-3 lg:col-span-4">
      <h3 className={`${muted} text-sm`}>Puzzles solved</h3>
      <p className={`${title} mt-2 text-6xl tabular-nums`}>
        {solved}
        <span className="text-2xl opacity-50">/{total}</span>
      </p>
    </Card>
  );
}

function MediaCard() {
  return (
    <Card className="flex flex-col justify-between gap-6 md:col-span-3 lg:col-span-4">
      <div className="flex justify-center gap-3" aria-hidden>
        {[Library, Feather, KeyRound].map((Icon, i) => (
          <span key={i} className={`grid h-16 w-16 place-items-center rounded-2xl border border-current/15 bg-current/5 ${i === 1 ? "-translate-y-2" : ""}`}>
            <Icon className="text-2xl" />
          </span>
        ))}
      </div>
      <ul className="flex flex-wrap justify-center gap-2 text-xs">
        {["Book archive", "Study tools", "Ciphers", "Anagrams"].map((t) => (
          <li key={t} className="rounded-full border border-current/15 px-3 py-1">{t}</li>
        ))}
      </ul>
    </Card>
  );
}

function CodeCard() {
  return (
    <Card className="grid items-center gap-6 md:col-span-6 sm:grid-cols-2 lg:col-span-8">
      <div>
        <h3 className={`${title} text-2xl`}>Answers stay on the server</h3>
        <p className={`${muted} mt-3 text-sm`}>A reward is issued only after the server verifies your answer.</p>
      </div>
      <pre className="min-w-0 overflow-x-auto rounded-2xl border border-current/15 bg-current/5 p-4 text-xs leading-6">
        <code>{`POST /api/puzzles/:id/solve
X-Requested-With: Athenaeum

{ "answer": "your guess" }`}</code>
      </pre>
    </Card>
  );
}

function VaultCard({ solved = 0, total = 16, onVault }: Props) {
  const percent = total ? Math.round((solved / total) * 100) : 0;
  return (
    <Card className="flex flex-col items-start justify-between gap-6 md:col-span-6 lg:col-span-4">
      <h3 className={`${title} text-xl`}>Your vault</h3>
      <div className="w-full">
        <p className={`${muted} mb-3 text-sm`}>{percent}% of tokens collected</p>
        <div role="progressbar" aria-label="Tokens collected" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 rounded-full bg-current/10">
          <div className="h-full rounded-full bg-[#c9a45c]" style={{ width: `${percent}%` }} />
        </div>
      </div>
      <button type="button" onClick={onVault} className={`button button--gold cursor-pointer ${focus}`}>Open my vault</button>
    </Card>
  );
}

export default function BentoGrid(props: Props) {
  return (
    <section className="px-4 py-12">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-6">
        <HeroCard onStart={props.onStart} />
        <ReadingRoomCard {...props} />
        <StatCard {...props} />
        <MediaCard />
        <CodeCard />
        <VaultCard {...props} />
      </div>
    </section>
  );
}
