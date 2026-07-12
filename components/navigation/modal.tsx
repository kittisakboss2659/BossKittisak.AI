"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
};

/** Reusable Dialog/Modal/Drawer/Popup base: closes on ESC, closes on a
 * click outside the content area, and always has a visible X close button.
 * No existing UI in this app currently uses an overlay-style dialog (every
 * current "form toggle" is inline, in-flow content, not an overlay), so
 * nothing was retrofitted into this — this is the shared component any
 * future modal/drawer/popup should be built on. */
export function Modal({ open, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-white/80 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div role="dialog" aria-modal="true" aria-label={title} className="glass-card relative w-full max-w-lg p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/[0.08] bg-slate-900/[0.03] text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple"
        >
          <X className="h-4 w-4" />
        </button>
        {title && <h2 className="pr-8 text-lg font-semibold text-slate-900">{title}</h2>}
        <div className={title ? "mt-4" : ""}>{children}</div>
      </div>
    </div>
  );
}
