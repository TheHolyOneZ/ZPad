import { useRef } from "react";
import { Dialog } from "./primitives/Dialog";

interface DiskChangeModalProps {
  open: boolean;
  filename: string;
  dirty: boolean;
  onReload: () => void;
  onKeep: () => void;
  onCancel: () => void;
}

export function DiskChangeModal({ open, filename, dirty, onReload, onKeep, onCancel }: DiskChangeModalProps) {
  const keepRef = useRef<HTMLButtonElement>(null);
  if (!open) return null;

  return (
    <Dialog
      onClose={dirty ? onCancel : onKeep}
      role="alertdialog"
      labelledBy="diskchange-title"
      describedBy="diskchange-body"
      initialFocus={keepRef}
      width={440}
    >
      <div className="zp-dialog-pad">
        <h2 id="diskchange-title" className="zp-dialog-title">
          <span style={{ overflowWrap: "anywhere" }}>{filename}</span> changed on disk
        </h2>
        <p id="diskchange-body" className="zp-dialog-body">
          {dirty
            ? "Another program changed this file while you have unsaved edits here. Reloading replaces your edits with the version on disk."
            : "Another program changed this file. Reload to see the new version."}
        </p>
        <div className="zp-dialog-actions">
          <button type="button" className={`zp-btn ${dirty ? "zp-btn-danger" : ""}`} onClick={onReload}>
            {dirty ? "Reload and lose my edits" : "Reload"}
          </button>
          <span className="zp-spacer" />
          <button ref={keepRef} type="button" className="zp-btn zp-btn-primary" onClick={onKeep}>
            {dirty ? "Keep my version" : "Keep current"}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
