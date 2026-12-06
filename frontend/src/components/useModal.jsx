// useModal.jsx - a tiny helper so every page can show a pop-up in one line.
//
//   const { show, element } = useModal();
//   show("error", "Title", "Message text");        // opens the pop-up
//   ...and put {element} somewhere inside the page's JSX.
import { useState } from "react";
import Modal from "./Modal";

export default function useModal() {
  const [state, setState] = useState({ open: false, type: "info", title: "", message: "", after: null });

  // type is "error", "success", "warning" or "info"; "after" (optional) runs when the user clicks OK
  function show(type, title, message, after) {
    setState({ open: true, type, title, message, after: after || null });
  }

  function close() {
    const after = state.after;
    setState({ ...state, open: false, after: null });
    if (after) after();
  }

  const element = <Modal open={state.open} type={state.type} title={state.title} message={state.message} onClose={close} />;
  return { show, element };
}
