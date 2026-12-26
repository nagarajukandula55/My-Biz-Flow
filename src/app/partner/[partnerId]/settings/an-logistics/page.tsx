import { AnLogisticsPage } from "@/components/AnLogisticsPage";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ partnerId: string }> }) {
  return <AnLogisticsPage partnerId={(await params).partnerId} mode="settings"/>;
}
