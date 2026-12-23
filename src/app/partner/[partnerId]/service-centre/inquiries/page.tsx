import { AppShell } from "@/components/AppShell";
import { registerPage } from "@/lib/designer/registry";
import { InquiryClientTable } from "./InquiryClientTable";
import { InquiryNewButton } from "./InquiryNewButton";
import { RecordCsvExportButton } from "@/components/RecordCsvExportButton";
import { applyCustomizations } from "@/lib/designer/customizations";
import { inquiryColumns } from "@/lib/sample-data/service-centre-inquiry";
import { listServiceCentrePage } from "@/lib/serviceCentreListData";
import { loadInquiryExportRows } from "../exportActions";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "service-centre.inquiries.list",
  moduleSlug: "service-centre",
  title: "Inquiries — List",
  path: "/partner/[partnerId]/service-centre/inquiries",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
  ],
  explanation:
    "Inquiries logged before a workorder exists — staff-entered, or auto-created by the public, no-login Book Appointment form and auto-assigned to this partner by serviceable area. Row-click opens the detail view, where staff accept/convert to a workorder or close with a reason.",
  sourceFile: "src/app/partner/[partnerId]/service-centre/inquiries/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function InquiryListPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const columns = await applyCustomizations("service-centre.inquiries.list", inquiryColumns);
  const { rows, total, totalPages, pageSize, page } = await listServiceCentrePage(params.partnerId, "service-centre-inquiry", searchParams.page);

  return (
    <AppShell
      topbarTitle="Inquiries"
      topbarActions={
        <div className="flex items-center gap-3">
          <RecordCsvExportButton
            columns={columns.map((c) => ({ key: c.key, type: c.type === "date" ? "date" : c.type === "datetime" ? "datetime" : undefined }))}
            loadRows={loadInquiryExportRows.bind(null, params.partnerId)}
            filename={`inquiries-${params.partnerId}-${new Date().toISOString().slice(0, 10)}.csv`}
          />
          <InquiryNewButton partnerId={params.partnerId} />
        </div>
      }
    >
      <div>
        <div className="mt-2">
          <InquiryClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
        </div>
        <PaginationControls
          page={page}
          totalPages={totalPages}
          total={total}
          pageSize={pageSize}
          buildHref={(p) => buildPageQueryString(searchParams, { page: String(p) })}
        />
      </div>
    </AppShell>
  );
}
