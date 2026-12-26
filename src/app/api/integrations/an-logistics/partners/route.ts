import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

function authorized(request: Request) {
  const expected = process.env.AN_LOGISTICS_INTEGRATION_KEY;
  const provided = request.headers.get("x-biz-flow-key");
  if (!expected || expected.length < 32 || !provided) return false;
  const a = Buffer.from(expected), b = Buffer.from(provided);
  return a.length === b.length && timingSafeEqual(a, b);
}

// The shared integration key grants the Logistics administrator access to
// active partner billing profiles. Never return passwords or session data.
export async function GET(request: Request) {
  if (!authorized(request)) return reply({ error: "Unauthorized." }, 401);
  const query = new URL(request.url).searchParams;
  const id = query.get("id"), cursor = query.get("cursor"), search = (query.get("search") ?? "").trim();
  if ((id && !/^[A-Za-z0-9_-]{1,80}$/.test(id)) || (cursor && !/^[A-Za-z0-9_-]{1,80}$/.test(cursor)) || search.length > 100)
    return reply({ error: "Invalid query." }, 400);
  const select = { id: true, businessName: true, businessEmail: true, businessContact: true, addressLine: true,
    city: true, state: true, pincode: true, gstin: true } as const;
  if (id) {
    const partner = await prisma.partner.findFirst({ where: { id, status: "Active" }, select });
    return partner ? reply({ partner }) : reply({ error: "Active partner not found." }, 404);
  }
  const partners = await prisma.partner.findMany({
    where: { status: "Active", ...(search ? { OR: [{ id: { contains: search, mode: "insensitive" } },
      { businessName: { contains: search, mode: "insensitive" } }, { businessEmail: { contains: search, mode: "insensitive" } }] } : {}) },
    orderBy: { id: "asc" }, take: 51, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), select,
  });
  return reply({ partners: partners.slice(0, 50), nextCursor: partners.length > 50 ? partners[49].id : null });
}
