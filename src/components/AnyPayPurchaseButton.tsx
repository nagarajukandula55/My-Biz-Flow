"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AnyPayPurchaseButton({ partnerId, amount, renewal = false }: { partnerId: string; amount: number; renewal?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needsFunds, setNeedsFunds] = useState(false);
  async function purchase() {
    let renewalKey: string | undefined;
    if (renewal) {
      if (!window.confirm("Renew this plan using your ANy Pay wallet?")) return;
      const storageKey = "anypay-renewal:" + partnerId;
      renewalKey = sessionStorage.getItem(storageKey) || crypto.randomUUID();
      sessionStorage.setItem(storageKey, renewalKey);
    }
    setBusy(true); setMessage(""); setNeedsFunds(false);
    try {
      const res = await fetch("/api/any-pay/subscription", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ partnerId, renewalKey }) });
      const data = await res.json();
      if (data.needsFunds) { setNeedsFunds(true); setMessage("Your wallet needs more funds to purchase this plan."); return; }
      if (!res.ok) throw new Error(data.error || "Unable to confirm payment.");
      if (renewal) sessionStorage.removeItem("anypay-renewal:" + partnerId);
      setMessage("Payment recorded and subscription activated."); router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Payment could not be confirmed. Retry safely."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-3">
    <button type="button" className="btn-accent" disabled={busy} onClick={purchase}>{busy ? "Processing…" : (renewal ? "Renew for ₹" : "Pay ₹") + amount.toLocaleString("en-IN") + " from ANy Pay wallet"}</button>
    {message && <p role="status" className="text-sm text-text">{message}</p>}
    {needsFunds && <a className="btn-accent" href={"/partner/" + encodeURIComponent(partnerId) + "/wallet"}>Top up wallet</a>}
    {!needsFunds && <a className="block text-sm text-accent underline" href={"/partner/" + encodeURIComponent(partnerId) + "/wallet"}>View wallet and top up</a>}
  </div>;
}
