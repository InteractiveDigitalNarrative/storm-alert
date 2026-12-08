import { useDialog } from '../../hooks/useDialog';

// A pop-up root for screens that render their pop-up inline (no component of
// their own): a real dialog for keyboard and screen-reader users.
export default function ModalShell({ label, className, onEscape, onClick, children }) {
  const ref = useDialog({ onEscape });
  return (
    <div ref={ref} className={className} role="dialog" aria-modal="true" aria-label={label} onClick={onClick}>
      {children}
    </div>
  );
}
