import { AppShell } from "@/components/AppShell";
import { renderTierGate } from "@/lib/pageTierGate";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { StatusChip } from "@/components/StatusChip";
import { requirePartnerSessionForPage } from "@/lib/requirePartnerSession";
import { listLeaveRequestsPaginated } from "@/lib/hrms";
import { LeaveDecisionButtons } from "./LeaveDecisionButtons";
import { formatDate } from "@/lib/format";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "hrms.leave.list",
  moduleSlug: "hrms",
  title: "HRMS / Payroll — Leave",
  path: "/partner/[partnerId]/hrms/leave",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [],
  explanation: "Lists every LeaveRequest with an Approve/Reject action for Pending requests — approval increments the matching LeaveBalance.usedDays.",
  sourceFile: "src/app/partner/[partnerId]/hrms/leave/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function LeavePage({ params: requestParams, searchParams: requestSearchParams }: { params: Promise<{ partnerId: string }>; searchParams: Promise<{ page?: string }> }) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  await requirePartnerSessionForPage(params.partnerId);
  const tierGate = await renderTierGate(params.partnerId, "hrms.leave.list", "Leave");
  if (tierGate) return <AppShell topbarTitle="Leave — HRMS / Payroll">{tierGate}</AppShell>;
  const mod = await getModule("hrms");
  const result = await listLeaveRequestsPaginated(params.partnerId, { page: Number(searchParams.page) || 1 });
  const leaveRequests = result.rows;

  return (
    <AppShell
      topbarTitle={`Leave — ${mod?.label ?? "HRMS / Payroll"}`}
      topbarActions={
        <Link href={`/partner/${params.partnerId}/hrms/leave/new`} className="btn-accent">
          + Request Leave
        </Link>
      }
    >
      <div>
        {result.total === 0 && <p className="text-sm text-text-muted">No leave requests yet.</p>}
        <div className="space-y-2">
          {leaveRequests.map((l) => (
            <div key={l.id} className="flex items-center justify-between rounded-md border border-border bg-bg-raised px-4 py-3 text-sm">
              <div>
                <span className="font-semibold text-text">{l.employee.name}</span>
                <span className="ml-2 text-text-muted">
                  {l.leaveType}: {formatDate(String(l.startDate))} → {formatDate(String(l.endDate))}
                  {l.reason ? ` — ${l.reason}` : ""}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <StatusChip label={l.status} variant={l.status === "Approved" ? "success" : l.status === "Rejected" ? "danger" : "warning"} />
                {l.status === "Pending" && <LeaveDecisionButtons partnerId={params.partnerId} leaveId={l.id} />}
              </div>
            </div>
          ))}
        </div>
        <PaginationControls page={result.page} totalPages={result.totalPages} total={result.total} pageSize={result.pageSize} buildHref={(page) => `/partner/${params.partnerId}/hrms/leave${buildPageQueryString(searchParams, { page: String(page) })}`} />
      </div>
    </AppShell>
  );
}
