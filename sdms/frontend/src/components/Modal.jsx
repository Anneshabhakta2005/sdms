// The popup box.
// type can be "error", "success" or "info" (changes the top border colour).
// "actions" is optional: pass your own buttons. If you skip it, one OK button is shown.

function Modal({ title, type, children, onClose, actions }) {
  return (
    <div className="modal-overlay">
      <div className={"modal modal-" + (type || "info")} role="dialog" aria-modal="true">
        <h3 className="modal-title">{title}</h3>
        <div className="modal-body">{children}</div>
        <div className="modal-actions">
          {actions ? actions : <button className="btn" onClick={onClose}>OK</button>}
        </div>
      </div>
    </div>
  );
}

export default Modal;
