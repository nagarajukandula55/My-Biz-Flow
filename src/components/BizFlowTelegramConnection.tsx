"use client";
import { useState } from "react";
import { createBizFlowTelegramLink } from "@/lib/bizFlowLogisticsActions";

export function BizFlowTelegramConnection({ partnerId, linked }: { partnerId: string; linked: boolean }) {
  const [url, setUrl] = useState(""), [message, setMessage] = useState(""), [pending, setPending] = useState(false);
  async function connect(kind: "personal" | "group") {
    setPending(true); setUrl(""); setMessage("");
    try {
      const result = await createBizFlowTelegramLink(partnerId, kind);
      setMessage(result.message);
      if (result.ok && result.url) setUrl(result.url);
    } catch { setMessage("Telegram is unavailable. Retry or contact AN Logistics."); }
    finally { setPending(false); }
  }
  return <section className="space-y-3 rounded-md border border-border bg-bg-raised p-4">
    <h2 className="font-semibold">Telegram connection</h2>
    <p className="text-sm">{linked ? "A Telegram chat is connected." : "Connect a personal chat or a group for shipment updates and messages."}</p>
    {linked && <p className="text-sm">Connecting another chat replaces the current connection.</p>}
    <div className="flex flex-wrap gap-2">
      <button className="btn-outline" disabled={pending} onClick={() => connect("personal")}>Connect personal chat</button>
      <button className="btn-outline" disabled={pending} onClick={() => connect("group")}>Connect group</button>
    </div>
    {message && <p role="status" className="text-sm">{message}</p>}
    {url && <a className="btn-accent inline-block" href={url} target="_blank" rel="noopener noreferrer">Open Telegram</a>}
    {url && <p className="text-sm">Complete the connection in Telegram within 15 minutes, then refresh this page.</p>}
  </section>;
}
