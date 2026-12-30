import { useState, type ReactNode } from "react";

const icon = (symbol: string) =>
  function Icon({ className = "" }: { className?: string }) {
    return <span aria-hidden className={`inline-grid place-items-center leading-none ${className}`}>{symbol}</span>;
  };
const BookOpen = icon("📖"), Feather = icon("🪶"), KeyRound = icon("🗝️"),
  Lamp = icon("💡"), Library = icon("📚"), Music = icon("🎵");

// Sample values: replace with real data.
const solved = 6;
const total = 16;
const week = [2, 3, 3, 5, 4, 7, 9];

const muted = "text-[#A1A1AA]";
const title = "font-semibold tracking-tight text-white";
const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400";

function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return (
    <article
      className={`relative overflow-hidden rounded-3xl border border-white/10 bg-[#121215] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] transition duration-300 hover:border-white/20 motion-safe:hover:-translate-y-1 lg:p-8 ${className}`}
    >
      {children}
    </article>
  );
}

function HeroCard({ onStart }: { onStart?: () => void }) {
  return (
    <Card className="flex flex-col justify-between gap-10 md:col-span-6 lg:col-span-8">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-violet-600/30 blur-3xl" />
      <div className="relative max-w-lg">
        <h2 className={`${title} text-3xl sm:text-5xl`}>Every locked shelf has a cipher</h2>
        <p className={`${muted} mt-4`}>
          Browse the archive, keep a private vault and solve literary puzzles to earn tokens.
        </p>
      </div>
      <button
        type="button"
        onClick={onStart}
        className={`relative self-start rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-black transition hover:bg-violet-200 ${focus}`}
      >
        Solve a puzzle
      </button>
    </Card>
  );
}

function ReadingRoomCard() {
  const [on, setOn] = useState({ lamp: true, sound: false, focus: false });
  const rows = [
    { key: "lamp", label: "Reading lamp", Icon: Lamp },
    { key: "sound", label: "Soundscape", Icon: Music },
    { key: "focus", label: "Focus mode", Icon: BookOpen },
  ] as const;

  return (
    <Card className="flex flex-col gap-6 md:col-span-3 md:row-span-2 lg:col-span-4">
      <h3 className={`${title} text-xl`}>Reading room</h3>
      <div
        aria-hidden
        className={`grid min-h-40 flex-1 place-items-center rounded-2xl border border-white/10 transition duration-500 ${
          on.lamp ? "bg-[radial-gradient(circle_at_top,rgba(251,191,36,0.3),transparent_70%)]" : "bg-black/40"
        }`}
      >
        <BookOpen className={`text-5xl transition ${on.lamp ? "" : "opacity-30 grayscale"}`} />
      </div>
      <ul className="space-y-2">
        {rows.map(({ key, label, Icon }) => (
          <li key={key}>
            <button
              type="button"
              role="switch"
              aria-checked={on[key]}
              onClick={() => setOn((s) => ({ ...s, [key]: !s[key] }))}
              className={`flex w-full items-center gap-3 rounded-2xl bg-white/5 p-3 text-sm text-white transition hover:bg-white/10 ${focus}`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              <span className="flex-1 text-left">{label}</span>
              <span className={`h-5 w-9 rounded-full p-0.5 transition ${on[key] ? "bg-violet-500" : "bg-zinc-700"}`}>
                <span className={`block h-4 w-4 rounded-full bg-white transition ${on[key] ? "translate-x-4" : ""}`} />
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className={`${muted} text-xs`}>Preview switches. Connect them to your app state.</p>
    </Card>
  );
}

function StatCard() {
  const max = Math.max(...week);
  const points = week.map((v, i) => `${(i / (week.length - 1)) * 100},${30 - (v / max) * 28}`).join(" ");
  return (
    <Card className="md:col-span-3 lg:col-span-4">
      <h3 className={`${muted} text-sm`}>Puzzles solved</h3>
      <p className={`${title} mt-2 text-6xl tabular-nums`}>
        {solved}
        <span className="text-2xl text-zinc-500">/{total}</span>
      </p>
      <svg viewBox="0 0 100 32" preserveAspectRatio="none" className="mt-6 h-12 w-full" aria-hidden>
        <polyline points={points} fill="none" stroke="#a78bfa" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
    </Card>
  );
}

function MediaCard() {
  return (
    <Card className="flex flex-col justify-between gap-6 md:col-span-3 lg:col-span-4">
      <div className="flex justify-center gap-3" aria-hidden>
        {[Library, Feather, KeyRound].map((Icon, i) => (
          <span key={i} className={`grid h-16 w-16 place-items-center rounded-2xl border border-white/10 bg-white/5 text-violet-200 ${i === 1 ? "-translate-y-2" : ""}`}>
            <Icon className="text-2xl" />
          </span>
        ))}
      </div>
      <ul className="flex flex-wrap justify-center gap-2 text-xs text-zinc-300">
        {["Book archive", "Study tools", "Ciphers", "Anagrams"].map((t) => (
          <li key={t} className="rounded-full border border-white/10 px-3 py-1">{t}</li>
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
      <pre className="min-w-0 overflow-x-auto rounded-2xl border border-white/10 bg-black/50 p-4 text-xs leading-6 text-zinc-300">
        <code>{`POST /api/puzzles/:id/solve
X-Requested-With: Athenaeum

{ "answer": "your guess" }`}</code>
      </pre>
    </Card>
  );
}

function VaultCard() {
  const percent = Math.round((solved / total) * 100);
  return (
    <Card className="flex flex-col justify-between gap-6 md:col-span-6 lg:col-span-4">
      <h3 className={`${title} text-xl`}>Your vault</h3>
      <div>
        <p className={`${muted} mb-3 text-sm`}>{percent}% of tokens collected</p>
        <div role="progressbar" aria-label="Tokens collected" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2 rounded-full bg-white/10">
          <div className="h-full rounded-full bg-violet-500" style={{ width: `${percent}%` }} />
        </div>
      </div>
    </Card>
  );
}

export default function BentoGrid({ onStart }: { onStart?: () => void }) {
  return (
    <section className="bg-[#09090B] px-4 py-12 font-['Plus_Jakarta_Sans',Inter,system-ui,sans-serif]">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-4 md:grid-cols-6 lg:grid-cols-12 lg:gap-6">
        <HeroCard onStart={onStart} />
        <ReadingRoomCard />
        <StatCard />
        <MediaCard />
        <CodeCard />
        <VaultCard />
      </div>
    </section>
  );
}
