import { useRef } from "react";
import { Dialog } from "./primitives/Dialog";

interface SaveConfirmModalProps {
  title: string;
  mode: "close" | "quit";
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export function SaveConfirmModal({ title, mode, onSave, onDiscard, onCancel }: SaveConfirmModalProps) {
  const saveRef = useRef<HTMLButtonElement>(null);
  const quitting = mode === "quit";

  return (
    <Dialog
      onClose={onCancel}
      role="alertdialog"
      labelledBy="saveconfirm-title"
      describedBy="saveconfirm-body"
      initialFocus={saveRef}
      width={420}
    >
      <div className="zp-dialog-pad">
        <h2 id="saveconfirm-title" className="zp-dialog-title">
          Save changes to <span style={{ overflowWrap: "anywhere" }}>{title}</span>?
        </h2>
        <p id="saveconfirm-body" className="zp-dialog-body">
          {quitting
            ? "If you quit without saving, ZPad keeps your edits and brings them back the next time it opens."
            : "If you close without saving, the edits in this tab are lost."}
        </p>
        <div className="zp-dialog-actions">
          <button type="button" className={`zp-btn ${quitting ? "zp-btn-quiet" : "zp-btn-danger"}`} onClick={onDiscard}>
            {quitting ? "Quit without saving" : "Don't save"}
          </button>
          <span className="zp-spacer" />
          <button type="button" className="zp-btn" onClick={onCancel}>
            Cancel
          </button>
          <button ref={saveRef} type="button" className="zp-btn zp-btn-primary" onClick={onSave}>
            Save
          </button>
        </div>
      </div>
    </Dialog>
  );
}
