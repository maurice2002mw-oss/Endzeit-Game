import { useEffect, useRef, type ReactNode } from 'react';

/** Ohne `schliessen` muss eine der angebotenen Antworten gewählt werden. */
export function Dialog({ titel, schliessen, abbrechen = 'Abbrechen', children }: { titel: string; schliessen?: () => void; abbrechen?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={titel}
      onCancel={(e) => { e.preventDefault(); schliessen?.(); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && !schliessen) e.preventDefault(); }}
      onClick={(e) => { if (e.target === ref.current) schliessen?.(); }}
    >
      <div className="dialog">
        <h2>{titel}</h2>
        {children}
        {schliessen && <button onClick={schliessen}>{abbrechen}</button>}
      </div>
    </dialog>
  );
}
