import {
  CLAIM_STATUS_LABEL,
  HANDOVER_STATUS_LABEL,
  ITEM_STATUS_LABEL,
  label,
} from "@/lib/constants";

const ITEM_TONE: Record<string, string> = {
  PENDING_REVIEW: "badge-wait",
  OPEN: "badge-open",
  READY_FOR_PICKUP: "badge-ok",
  RETURNED: "badge-done",
  CLOSED: "badge-done",
};
const CLAIM_TONE: Record<string, string> = {
  PENDING: "badge-wait",
  APPROVED: "badge-ok",
  REJECTED: "badge-no",
};
const HANDOVER_TONE: Record<string, string> = {
  PENDING: "badge-wait",
  COMPLETED: "badge-ok",
};

export function ItemStatusBadge({ status }: { status: string }) {
  return <span className={`badge ${ITEM_TONE[status] ?? "badge-open"}`}>{label(ITEM_STATUS_LABEL, status)}</span>;
}

export function ClaimStatusBadge({ status }: { status: string }) {
  return <span className={`badge ${CLAIM_TONE[status] ?? "badge-open"}`}>{label(CLAIM_STATUS_LABEL, status)}</span>;
}

export function HandoverStatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${HANDOVER_TONE[status] ?? "badge-open"}`}>{label(HANDOVER_STATUS_LABEL, status)}</span>
  );
}
