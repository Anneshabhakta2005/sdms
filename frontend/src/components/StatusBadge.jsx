// StatusBadge.jsx - a small square label that shows the status of a document.
import { STATUS_LABELS } from "../utils";

export default function StatusBadge({ status }) {
  return <span className={"badge badge-" + status}>{STATUS_LABELS[status] || status}</span>;
}
