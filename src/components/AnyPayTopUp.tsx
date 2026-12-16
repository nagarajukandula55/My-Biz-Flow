"use client";
import { useState, useRef } from "react";

export function AnyPayTopUp({ partnerId }: { partnerId: string }) {
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ amount: number; key: string } | null>(null);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const value = Number(amount);
    if (!attempt.current || attempt.current.amount !== value) attempt.current = { amount: value, key: crypto.randomUUID() };
    try {
      const res = await fetch("/api/any-pay/top-up", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ partnerId, amount: value, requestKey: attempt.current.key }) });
      const data = await res.json();
      if (!res.ok || !data.checkoutUrl) throw new Error(data.error || "Could not open top-up.");
      window.location.assign(data.checkoutUrl);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not open top-up."); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-3 rounded-lg border border-border bg-bg-raised p-5">
    <h2 className="font-display text-lg font-bold text-text">Top up with ANy Pay</h2>
    <p className="text-sm text-text-muted">Pay by UPI. Your wallet is credited after the accounts team confirms receipt. Return here to refresh your balance, then purchase your plan.</p>
    <label className="block text-sm text-text">Amount in rupees
      <input className="mt-1 block rounded-md border border-border bg-bg p-2" type="number" min="1" max="9999999999" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} />
    </label>
    <button className="btn-accent" disabled={busy}>{busy ? "Opening…" : "Continue to ANy Pay"}</button>
    {error && <p role="alert" className="text-sm text-danger">{error}</p>}
  </form>;
}
