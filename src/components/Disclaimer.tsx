import { useState } from "react";

const KEY = "neuroatlas3d.disclaimerAccepted";

export default function Disclaimer({ forceOpen, onClose }: { forceOpen: boolean; onClose: () => void }) {
  const [accepted, setAccepted] = useState(() => {
    try { return localStorage.getItem(KEY) === "1"; } catch { return false; }
  });
  if (!forceOpen && accepted) return null;

  const accept = () => {
    try { localStorage.setItem(KEY, "1"); } catch { /* Session-only acknowledgement */ }
    setAccepted(true);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-ink-700 bg-ink-900 p-5 shadow-2xl">
        <div className="mb-2 flex items-center gap-2 text-amber-300">
          <span className="text-xl">⚠️</span>
          <h2 className="text-sm font-semibold uppercase tracking-widest">
            Educational tool only
          </h2>
        </div>
        <div className="space-y-2 text-[13px] leading-relaxed text-ink-200">
          <p>
            <strong>NeuroAtlas 3D</strong> is a learning aid for students and
            clinicians. It is <strong>not</strong> a medical device and must not
            be used for diagnosis, treatment planning, or surgery.
          </p>
          <p>
            Anatomy combines average template meshes and illustrative placeholders.
            Content is summarised for study and may contain
            errors. Always confirm against current textbooks, atlases and
            institutional protocols.
          </p>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          {!forceOpen && (
            <button
              onClick={accept}
              className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-ink-950 transition-colors hover:bg-sky-400"
            >
              I understand
            </button>
          )}
          {forceOpen && (
            <button
              onClick={onClose}
              className="rounded-lg bg-ink-700 px-4 py-2 text-sm font-semibold text-ink-100 transition-colors hover:bg-ink-600"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
