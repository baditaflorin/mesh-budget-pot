import { useEffect, useState } from "react";
import { MeshNameInput, useNamedPeer, useSharedBudget } from "@baditaflorin/mesh-common";
import type { MeshConfig, YRoom } from "@baditaflorin/mesh-common";

type Props = { room: YRoom | null; config: MeshConfig };

const CURRENCIES = ["$", "€", "£", "lei"] as const;

export function money(amount: number, currency: string): string {
  return currency === "lei" ? `${amount.toFixed(2)} lei` : `${currency}${amount.toFixed(2)}`;
}

/** One currency for the whole room: $ until somebody chooses another. */
function useCurrency(room: YRoom | null) {
  const [, redraw] = useState(0);
  const settings = room?.doc.getMap<string>("budget-settings");
  useEffect(() => {
    const changed = () => redraw((n) => n + 1);
    settings?.observe(changed);
    return () => settings?.unobserve(changed);
  }, [settings]);
  const saved = settings?.get("currency");
  const currency = CURRENCIES.find((sign) => sign === saved) ?? "$";
  return [currency, (next: string) => settings?.set("currency", next)] as const;
}

export function Feature({ room, config }: Props) {
  const budget = useSharedBudget(room);
  const [currency, setCurrency] = useCurrency(room);
  const { name, setName, nameOf } = useNamedPeer(config, room);
  const mine = budget.contributions.find((entry) => entry.peerId === room?.peerId);
  const [amount, setAmount] = useState("");
  const contributionCount = budget.contributions.length;

  return (
    <main className="budget-pot">
      <h1>{config.appName}</h1>
      <p className="lede">
        Put one clear amount into the shared pot. Everyone can see the running total.
      </p>
      <section className="total" aria-labelledby="total-label">
        <span id="total-label">Shared total</span>
        <strong>{money(budget.total, currency)}</strong>
        <p aria-live="polite">
          {contributionCount} contribution{contributionCount === 1 ? "" : "s"}
        </p>
      </section>
      <form
        className="contribution-form"
        onSubmit={(event) => {
          event.preventDefault();
          const value = Number(amount);
          if (budget.setMine(value)) setAmount("");
        }}
      >
        <MeshNameInput label="Your name" placeholder="Alex" value={name} onChange={setName} />
        <label htmlFor="contribution">Your contribution</label>
        <div className="amount-row">
          <select
            aria-label="Currency for the whole room"
            value={currency}
            onChange={(event) => setCurrency(event.target.value)}
            disabled={!room}
          >
            {CURRENCIES.map((sign) => (
              <option key={sign}>{sign}</option>
            ))}
          </select>
          <input
            id="contribution"
            inputMode="decimal"
            min="0"
            max="1000000"
            step="0.01"
            type="number"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder={mine ? String(mine.amount) : "0.00"}
          />
          <button type="submit" disabled={!room || amount.trim() === ""}>
            Save amount
          </button>
        </div>
      </form>
      {mine && (
        <p className="mine" aria-live="polite">
          You added {money(mine.amount, currency)}.
        </p>
      )}
      <section className="contributors" aria-labelledby="contributors-title">
        <h2 id="contributors-title">Contributors</h2>
        {budget.contributions.length ? (
          <ul>
            {budget.contributions.map((entry) => (
              <li key={entry.peerId}>
                <span>
                  {nameOf(entry.peerId) ?? "No name yet"}
                  {entry === mine ? " (you)" : ""}
                </span>
                <strong>{money(entry.amount, currency)}</strong>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">Be the first person to add an amount.</p>
        )}
      </section>
      <button
        className="quiet-action"
        type="button"
        disabled={!budget.contributions.length}
        onClick={budget.clear}
      >
        Clear shared pot
      </button>
      <p className="feature-status">
        {!room
          ? "Connecting…"
          : room.peerCount === 0
            ? "Connected · only this phone is in the room"
            : `Connected · ${room.peerCount + 1} phones in the room`}
      </p>
    </main>
  );
}
