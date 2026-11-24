import Link from "next/link";

interface Props {
  page: number;
  pageCount: number;
  basePath: string;
  query: Record<string, string | undefined>;
}

function href(basePath: string, query: Record<string, string | undefined>, page: number) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) if (v) sp.set(k, v);
  sp.set("page", String(page));
  return `${basePath}?${sp.toString()}`;
}

export function Pagination({ page, pageCount, basePath, query }: Props) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="分頁" className="no-print mt-6 flex items-center justify-center gap-3">
      {page > 1 ? (
        <Link className="btn btn-quiet btn-small" href={href(basePath, query, page - 1)}>
          上一頁
        </Link>
      ) : null}
      <span className="text-sm">
        第 {page} 頁，共 {pageCount} 頁
      </span>
      {page < pageCount ? (
        <Link className="btn btn-quiet btn-small" href={href(basePath, query, page + 1)}>
          下一頁
        </Link>
      ) : null}
    </nav>
  );
}
