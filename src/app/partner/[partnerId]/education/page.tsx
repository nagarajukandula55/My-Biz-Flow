import { AppShell } from "@/components/AppShell";
import { getModule } from "@/lib/designer/moduleRegistry";
import { registerPage } from "@/lib/designer/registry";
import Link from "@/components/NoPrefetchLink";
import { EducationClientTable } from "./EducationClientTable";
import { EducationNewButton } from "./EducationNewButton";
import { applyCustomizations } from "@/lib/designer/customizations";
import { educationColumns } from "@/lib/sample-data/education";
import { listBusinessRecordsPaginated } from "@/lib/businessRecords";
import { PaginationControls, buildPageQueryString } from "@/components/PaginationControls";

registerPage({
  id: "education.list",
  moduleSlug: "education",
  title: "Education / Coaching — List",
  path: "/partner/[partnerId]/education",
  kind: "list",
  superAdminOnly: false,
  customizableRegions: [
    { key: "columns", label: "Table columns" },
    { key: "filters", label: "List filters" },
    { key: "view-toggle", label: "List / Kanban view options" },
  ],
  explanation: "Lists every enrollment record for the education module in a sortable table, with a \"+ New\" action to create one and row-click navigation into the record's detail view.",
  sourceFile: "src/app/partner/[partnerId]/education/page.tsx",
});

export const dynamic = "force-dynamic";

export default async function EducationPage({
  params: requestParams,
  searchParams: requestSearchParams,
}: {
  params: Promise<{ partnerId: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await requestParams;
  const searchParams = await requestSearchParams;

  const mod = await getModule("education");
  const columns = await applyCustomizations("education.list", educationColumns);
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { rows, total, totalPages, pageSize } = await listBusinessRecordsPaginated(params.partnerId, "education", { page });

  return (
    <AppShell
      topbarTitle={mod?.label ?? "Education / Coaching"}
      topbarActions={
        <div className="flex items-center gap-2">
          <Link href={`/partner/${params.partnerId}/education/courses`} className="btn-outline">
            Courses
          </Link>
          <Link href={`/partner/${params.partnerId}/education/students`} className="btn-outline">
            Students
          </Link>
          <Link href={`/partner/${params.partnerId}/education/batches`} className="btn-outline">
            Batches
          </Link>
          <EducationNewButton partnerId={params.partnerId} />
        </div>
      }
    >
      <div>
        <p className="text-sm text-text-muted">{mod?.description}</p>
        <div className="mt-6">
          <EducationClientTable partnerId={params.partnerId} columns={columns} rows={rows} />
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

