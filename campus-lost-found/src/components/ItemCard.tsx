import Link from "next/link";
import { formatDate, itemCode } from "@/lib/format";
import { ItemStatusBadge } from "./StatusBadge";

export interface ItemCardData {
  id: number;
  name: string;
  itemType: string;
  status: string;
  foundDate: Date;
  category: { name: string };
  location: { name: string };
  photos: { id: number }[];
}

export function ItemCard({ item }: { item: ItemCardData }) {
  const isLost = item.itemType === "LOST";
  return (
    <Link href={`/items/${item.id}`} className="item-card">
      {item.photos[0] ? (
        // 照片需要登入才能讀取，所以使用一般 img 而不是 next/image 的最佳化服務
        // eslint-disable-next-line @next/next/no-img-element
        <img src={`/api/photos/${item.photos[0].id}`} alt={`${item.name} 的照片`} className="item-thumb" loading="lazy" />
      ) : (
        <div className="item-thumb-empty" aria-hidden="true">
          沒有照片
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className={`tag ${isLost ? "tag-lost" : ""}`}>{itemCode(item.itemType, item.id)}</span>
          <ItemStatusBadge status={item.status} />
        </div>
        <h3 className="text-lg font-bold">{item.name}</h3>
        <p className="text-sm text-ink-soft">
          {item.category.name}
          <br />
          {item.location.name}，{isLost ? "遺失於" : "拾獲於"} {formatDate(item.foundDate)}
        </p>
      </div>
    </Link>
  );
}
