import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PrintButton } from "@/components/PrintButton";
import { HttpError } from "@/lib/errors";
import { formatTwDate } from "@/lib/format";
import { buildReport, isReportType, type Report } from "@/lib/services/reports";
import { requirePageUser } from "@/lib/session";

export const metadata: Metadata = { title: "報表" };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await requirePageUser(["ADMIN"]);
  const { type } = await params;
  if (!isReportType(type)) notFound();
  const sp = await searchParams;

  let report: Report;
  let errorMessage: string | undefined;
  try {
    report = await buildReport(type, { from: sp.from || undefined, to: sp.to || undefined });
  } catch (err) {
    if (err instanceof HttpError && err.status === 400) {
      errorMessage = err.message;
      report = await buildReport(type);
    } else {
      throw err;
    }
  }

  const dateLabel = type === "claims" ? "申請日期" : "拾獲日期";
  const csvParams = new URLSearchParams({ format: "csv" });
  if (!errorMessage && sp.from) csvParams.set("from", sp.from);
  if (!errorMessage && sp.to) csvParams.set("to", sp.to);

  return (
    <div className="page">
      <p className="no-print mb-4">
        <Link href="/reports" className="underline">← 回到報表總覽</Link>
      </p>
      <h1 className="text-3xl font-bold">{report.title}</h1>
      <p className="mb-4 mt-1 text-sm text-ink-soft">
        產生時間：{formatTwDate(new Date())}，製表人：{user.name}
        {sp.from || sp.to ? `，${dateLabel}範圍：${sp.from || "不限"} 到 ${sp.to || "不限"}` : ""}
      </p>

      <form action={`/reports/${type}`} method="get" className="no-print panel mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="from" className="field-label">{dateLabel}從</label>
          <input id="from" name="from" type="date" defaultValue={sp.from} className="input" />
        </div>
        <div>
          <label htmlFor="to" className="field-label">{dateLabel}到</label>
          <input id="to" name="to" type="date" defaultValue={sp.to} className="input" />
        </div>
        <button type="submit" className="btn">套用</button>
        <Link href={`/reports/${type}`} className="btn btn-quiet">清除</Link>
        <span className="flex-1" />
        <a href={`/api/reports/${type}?${csvParams.toString()}`} className="btn btn-quiet" download>
          下載 CSV
        </a>
        <PrintButton />
      </form>

      {errorMessage ? (
        <div className="alert alert-error no-print mb-4" role="alert">{errorMessage}</div>
      ) : null}

      <p className="mb-2" aria-live="polite">共 {report.rows.length} 筆</p>

      <div className="table-wrap">
        <table className="data-table">
          <caption className="sr-only">{report.title}</caption>
          <thead>
            <tr>
              {report.columns.map((c) => (
                <th key={c} scope="col">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.rows.length === 0 ? (
              <tr>
                <td colSpan={report.columns.length} className="text-center text-ink-soft">
                  沒有符合條件的資料
                </td>
              </tr>
            ) : (
              report.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((cell, j) => (
                    <td key={j} className={j === 0 ? "font-mono" : undefined}>{cell}</td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
