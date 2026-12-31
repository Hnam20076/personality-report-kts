import { NextResponse } from "next/server";
import { getReportDetail } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  if (!id || id.length > 64) {
    return NextResponse.json({ error: "Mã báo cáo không hợp lệ." }, { status: 400 });
  }

  try {
    const report = await getReportDetail(id);
    if (!report) {
      return NextResponse.json({ error: "Không tìm thấy báo cáo." }, { status: 404 });
    }
    return NextResponse.json({ report });
  } catch (error) {
    console.error("Failed to fetch report:", error);
    return NextResponse.json({ error: "Không thể tải chi tiết báo cáo." }, { status: 500 });
  }
}
