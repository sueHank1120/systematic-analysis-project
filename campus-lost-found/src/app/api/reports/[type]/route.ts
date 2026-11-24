import { NextResponse } from "next/server";
import { ok, withApi } from "@/lib/api";
import { toCsv } from "@/lib/csv";
import { badRequest } from "@/lib/errors";
import { buildReport, isReportType } from "@/lib/services/reports";

export const GET = withApi<{ type: string }>(
  async (req, { params }) => {
    if (!isReportType(params.type)) throw badRequest("沒有這種報表");
    const url = new URL(req.url);
    const report = await buildReport(params.type, {
      from: url.searchParams.get("from") || undefined,
      to: url.searchParams.get("to") || undefined,
    });

    if (url.searchParams.get("format") === "csv") {
      return new NextResponse(toCsv(report.columns, report.rows), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${params.type}.csv"`,
        },
      });
    }
    return ok(report);
  },
  { roles: ["ADMIN"] },
);
