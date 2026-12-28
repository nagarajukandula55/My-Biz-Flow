"use client";
import { useState } from "react";
import { createBizFlowTelegramLink, disconnectBizFlowTelegram } from "@/lib/bizFlowLogisticsActions";
import { useRouter } from "next/navigation";

export function BizFlowTelegramConnection({ partnerId, linked, locationId, title = "Main admin chat" }: { partnerId: string; linked: boolean; locationId?: string; title?: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(""), [message, setMessage] = useState(""), [pending, setPending] = useState(false);
  async function connect(kind: "personal" | "group") {
    setPending(true); setUrl(""); setMessage("");
    try {
      const result = await createBizFlowTelegramLink(partnerId, kind, locationId);
      setMessage(result.message);
      if (result.ok && result.url) setUrl(result.url);
    } catch { setMessage("Telegram is unavailable. Retry or contact AN Logistics."); }
    finally { setPending(false); }
  }
  async function disconnect() {
    setPending(true); setUrl("");
    try { const result = await disconnectBizFlowTelegram(partnerId, locationId); setMessage(result.message); if (result.ok) router.refresh(); }
    catch { setMessage("Could not disconnect Telegram."); } finally { setPending(false); }
  }
  return <div className="space-y-3 border-t border-border pt-3">
    <h3 className="font-semibold">{title}</h3>
    <p className="text-sm">{linked ? "A Telegram chat is connected." : "Connect a personal chat or a group for shipment updates and messages."}</p>
    {linked && <p className="text-sm">Connecting another chat replaces the current connection.</p>}
    <div className="flex flex-wrap gap-2">
      <button className="btn-outline" disabled={pending} onClick={() => connect("personal")}>Connect personal chat</button>
      <button className="btn-outline" disabled={pending} onClick={() => connect("group")}>Connect group</button>
      {linked && <button className="btn-outline" disabled={pending} onClick={disconnect}>Disconnect</button>}
    </div>
    {message && <p role="status" className="text-sm">{message}</p>}
    {url && <a className="btn-accent inline-block" href={url} target="_blank" rel="noopener noreferrer">Open Telegram</a>}
    {url && <p className="text-sm">Complete the connection in Telegram within 15 minutes, then refresh this page.</p>}
  </div>;
}
