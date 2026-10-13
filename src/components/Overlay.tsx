import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Overlay({ title, closeLabel, drawer = false, onClose, children }: {
  title: string; closeLabel: string; drawer?: boolean; onClose: () => void; children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    const containFocus = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialog) return;
      const controls = Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]'));
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;
      if (!dialog.contains(document.activeElement) || (event.shiftKey && document.activeElement === first) || (!event.shiftKey && document.activeElement === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };
    document.addEventListener('keydown', containFocus);
    return () => {
      document.removeEventListener('keydown', containFocus);
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialogRef} aria-labelledby="overlay-title" onCancel={onClose}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}
    className={`app-overlay ${drawer ? 'audit-drawer' : 'card-modal'} bg-[#FBF9F4] text-[#14231B] dark:bg-[#0A140E] dark:text-[#E8EFEA]`}>
    <div className="p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id="overlay-title" className="font-serif-title text-xl font-bold">{title}</h2>
        <button type="button" autoFocus onClick={onClose} aria-label={closeLabel}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-current/20 hover:bg-black/5 dark:hover:bg-white/5"><X size={20} /></button>
      </div>
      {children}
    </div>
  </dialog>;
}
