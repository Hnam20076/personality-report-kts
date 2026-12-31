import { NextResponse } from "next/server";
import { listPublicReports } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const reports = await listPublicReports(50);
    return NextResponse.json({ reports });
  } catch (error) {
    console.error("Failed to list reports:", error);
    return NextResponse.json({ error: "Không thể tải danh sách báo cáo." }, { status: 500 });
  }
}
