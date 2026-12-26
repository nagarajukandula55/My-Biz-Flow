import { AnLogisticsPage } from "@/components/AnLogisticsPage";
export const dynamic = "force-dynamic";
export default async function Page({ params, searchParams }: { params: Promise<{ partnerId: string }>; searchParams: Promise<{ awb?: string }> }) {
  return <AnLogisticsPage partnerId={(await params).partnerId} mode="service" awb={(await searchParams).awb}/>;
}
