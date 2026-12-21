import {
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_COLORS,
  MEMBER_STATUS_LABELS,
  MEMBER_STATUS_COLORS,
  INVITATION_STATUS_LABELS,
  INVITATION_STATUS_COLORS,
} from "../../lib/constants.js";

const BADGES = {
  request: { labels: REQUEST_STATUS_LABELS, colors: REQUEST_STATUS_COLORS },
  member: { labels: MEMBER_STATUS_LABELS, colors: MEMBER_STATUS_COLORS },
  invitation: {
    labels: INVITATION_STATUS_LABELS,
    colors: INVITATION_STATUS_COLORS,
  },
};

const DEFAULT_COLOR = "bg-gray-100 text-gray-800";

export function StatusBadge({ type, value, status, label: labelOverride, className = "" }) {
  const raw = value ?? status;
  const safeValue =
    typeof raw === "string" || typeof raw === "number"
      ? raw
      : raw?.code || raw?.value || raw?.label || "—";
  const map = BADGES[type];
  const label = map?.labels?.[safeValue] ?? labelOverride ?? safeValue ?? "—";
  const color = map?.colors?.[safeValue] ?? DEFAULT_COLOR;

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${color} ${className}`}
    >
      {label}
    </span>
  );
}
