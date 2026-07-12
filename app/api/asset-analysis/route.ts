import { NextResponse } from "next/server";
import { getAssetAnalysisData } from "@/lib/asset-analysis";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get("symbol") ?? "btc";
  const data = await getAssetAnalysisData(symbol);

  if (!data) {
    return NextResponse.json({ error: "Data unavailable" }, { status: 503 });
  }

  return NextResponse.json(data);
}
