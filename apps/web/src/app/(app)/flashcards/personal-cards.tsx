"use client";
import { Plus, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";
import { addPersonalCard, deletePersonalCard } from "./actions";

interface Card {
  id: string;
  front: string;
  back: string;
  objectiveKey: string | null;
}

export function PersonalCards({ cards, objectives }: { cards: Card[]; objectives: Array<{ key: string; title: string }> }) {
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [objective, setObjective] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    start(async () => {
      const r = await addPersonalCard({ front, back, objectiveKey: objective || null });
      if ("error" in r) return setError(r.error);
      setFront("");
      setBack("");
      setSaved(true);
    });
  }

  return (
    <section aria-labelledby="mine-h" className="flex flex-col gap-4">
      <h2 id="mine-h" className="text-[18px] font-semibold">
        Your own cards
      </h2>
      <form onSubmit={submit} className="cfx-card flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="card-front" className="text-[14px] font-medium">
            Front (the prompt)
          </label>
          <textarea id="card-front" value={front} onChange={(e) => setFront(e.target.value)} maxLength={1000} rows={2} required className="rounded-xl border border-border-strong bg-surface-2 px-3 py-2 text-[15px] focus:border-accent focus:outline-none" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="card-back" className="text-[14px] font-medium">
            Back (the answer)
          </label>
          <textarea id="card-back" value={back} onChange={(e) => setBack(e.target.value)} maxLength={2000} rows={3} required className="rounded-xl border border-border-strong bg-surface-2 px-3 py-2 text-[15px] focus:border-accent focus:outline-none" />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="card-objective" className="text-[14px] font-medium">
            Objective (optional)
          </label>
          <select id="card-objective" value={objective} onChange={(e) => setObjective(e.target.value)} className="h-12 rounded-xl border border-border-strong bg-surface-2 px-3 text-[15px] focus:border-accent focus:outline-none">
            <option value="">None</option>
            {objectives.map((o) => (
              <option key={o.key} value={o.key}>
                {o.key} {o.title}
              </option>
            ))}
          </select>
        </div>
        {error ? (
          <p role="alert" className="text-[14px] text-[#ff8a87]">
            {error}
          </p>
        ) : null}
        {saved ? (
          <p role="status" className="text-[14px] text-success">
            Card added. It comes up first among new cards.
          </p>
        ) : null}
        <button type="submit" disabled={pending} className="cfx-btn cfx-btn-primary self-start">
          <Plus /> {pending ? "Adding…" : "Add card"}
        </button>
      </form>
      {cards.length ? (
        <ul className="flex flex-col gap-2">
          {cards.map((c) => (
            <li key={c.id} className="cfx-card flex items-start gap-3 p-4">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium break-words whitespace-pre-wrap">{c.front}</p>
                <p className="mt-1 text-[14px] break-words whitespace-pre-wrap text-text-2">{c.back}</p>
                {c.objectiveKey ? <p className="mt-1 text-[12px] text-text-3">Objective {c.objectiveKey}</p> : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Delete this card and its review history?")) start(async () => void (await deletePersonalCard(c.id)));
                }}
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-text-2 hover:bg-surface-2 hover:text-text"
                aria-label={`Delete card: ${c.front.slice(0, 60)}`}
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-[14px] text-text-2">Cards you write stay private to you and are scheduled the same way.</p>
      )}
    </section>
  );
}
