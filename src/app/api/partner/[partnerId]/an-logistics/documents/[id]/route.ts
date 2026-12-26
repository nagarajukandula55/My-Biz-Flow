import { getSessionPartnerId } from "@/lib/requirePartnerSession";
import { bizFlowFetch } from "@/lib/bizFlowLogistics";
import { getPartner } from "@/lib/partnerData";
export const dynamic = "force-dynamic";
export async function GET(_: Request, { params }: { params: Promise<{ partnerId: string; id: string }> }) {
  const { partnerId, id } = await params;
  if (await getSessionPartnerId() !== partnerId) return new Response("Unauthorized", { status: 401 });
  if ((await getPartner(partnerId))?.status !== "Active") return new Response("Forbidden", { status: 403 });
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(id)) return new Response("Not found", { status: 404 });
  try {
    const response = await bizFlowFetch("document/" + encodeURIComponent(id), partnerId);
    return new Response(response.body, { headers: { "Content-Type": response.headers.get("Content-Type") || "application/octet-stream",
      "Content-Disposition": response.headers.get("Content-Disposition") || "attachment", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  } catch { return new Response("Document unavailable", { status: 404 }); }
}
