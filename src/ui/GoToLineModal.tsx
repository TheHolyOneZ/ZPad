import { useRef, useState } from "react";
import { Dialog } from "./primitives/Dialog";

interface GoToLineModalProps {
  maxLine: number;
  onGo: (line: number) => void;
  onClose: () => void;
}

export function GoToLineModal({ maxLine, onGo, onClose }: GoToLineModalProps) {
  const [value, setValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const n = parseInt(value, 10);
  const valid = !isNaN(n) && n >= 1;
  const clamped = valid ? Math.min(n, maxLine) : null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (clamped == null) return;
    onClose();
    onGo(clamped);
  }

  return (
    <Dialog onClose={onClose} labelledBy="goto-title" placement="top" initialFocus={inputRef} width={340}>
      <form className="zp-dialog-pad" onSubmit={handleSubmit}>
        <label id="goto-title" htmlFor="goto-input" className="zp-dialog-title" style={{ display: "block" }}>
          Go to line
        </label>
        <input
          id="goto-input"
          ref={inputRef}
          className="zp-field"
          type="number"
          inputMode="numeric"
          min={1}
          max={maxLine}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={`1 to ${maxLine.toLocaleString()}`}
          style={{ marginTop: 12, fontFamily: "var(--font-mono)" }}
        />
        <p className="zp-dialog-body" role="status" style={{ minHeight: 21 }}>
          {valid && n > maxLine ? `This file has ${maxLine.toLocaleString()} lines. Enter jumps to the last one.` : ""}
        </p>
        <div className="zp-dialog-actions" style={{ marginTop: 10 }}>
          <button type="button" className="zp-btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="zp-btn zp-btn-primary" disabled={!valid}>Go</button>
        </div>
      </form>
    </Dialog>
  );
}
