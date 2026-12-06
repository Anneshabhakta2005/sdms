// Modal.jsx - the pop-up window used for every important message.
// Use:  <Modal open={true} title="Error" message="Something" type="error" onClose={() => ...} />
export default function Modal({ open, title, message, type = "info", onClose, children }) {
  if (!open) return null;
  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className={"modal modal-" + type}>
        <h3>{title}</h3>
        <p>{message}</p>
        {children}
        <div className="modal-buttons">
          <button className="btn" onClick={onClose}>OK</button>
        </div>
      </div>
    </div>
  );
}
