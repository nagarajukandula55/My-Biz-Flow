"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
export function AnyPayBookingButton({ partnerId, bookingId }: { partnerId: string; bookingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refreshStatus() {
      try {
        const res = await fetch("/api/any-pay/booking", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ partnerId, bookingId, checkOnly: true }) });
        const data = await res.json();
        if (cancelled || !res.ok) return;
        if (data.status === "Paid") router.refresh();
        else if (data.status === "Pending") timer = setTimeout(refreshStatus, 15000);
      } catch { /* Manual status check remains available. */ }
    }
    void refreshStatus();
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [partnerId, bookingId, router]);
  async function run(checkOnly: boolean) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/any-pay/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ partnerId, bookingId, checkOnly }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Payment unavailable.");
      if (data.checkoutUrl) { window.location.assign(data.checkoutUrl); return; }
      if (data.status === "Paid") { setMessage("Payment confirmed."); router.refresh(); }
      else setMessage(data.status === "Pending" ? "Awaiting accounts confirmation." : "No checkout has been started.");
    } catch (e) { setMessage(e instanceof Error ? e.message : "Payment unavailable."); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2">
    <button type="button" className="btn-accent" disabled={busy} onClick={() => run(false)}>Pay with ANy Pay</button>
    <button type="button" className="ml-3 text-sm text-accent underline" disabled={busy} onClick={() => run(true)}>Check payment status</button>
    {message && <p role="status" className="text-sm text-text-muted">{message}</p>}
  </div>;
}
