// A small coloured label that shows the status of a document.

import { STATUS_LABELS } from "../config";

function StatusBadge({ status }) {
  const text = STATUS_LABELS[status] || status;
  return <span className={"badge badge-" + status}>{text}</span>;
}

export default StatusBadge;
