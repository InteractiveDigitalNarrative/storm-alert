import { useEffect, useRef, useState } from 'react';

const FOCUSABLE =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

// Parts that stay usable on top of any pop-up (the notebook and settings in the
// top bar): the player may need their notes while, say, the radio is talking.
const KEEP_ACTIVE = '[data-keep-active]';
// Focusable things inside, or being, a kept-active part. Each part of FOCUSABLE
// gets the prefix: gluing the prefix to the whole list was not a valid selector,
// so the Tab trap failed on every key press.
const KEPT_FOCUSABLE = FOCUSABLE.split(', ')
  .flatMap((f) => [`${KEEP_ACTIVE} ${f}`, `${f}${KEEP_ACTIVE}`])
  .join(', ');

// Inert every sibling along the path from the dialog up to <body>,
// skipping anything that is (or holds) a kept-active part. Returns what it changed.
function isolate(node) {
  const madeInert = [];
  for (let el = node; el && el !== document.body; el = el.parentElement) {
    const parent = el.parentElement;
    if (!parent) break;
    for (const sib of parent.children) {
      if (sib === el || sib.inert || sib.tagName === 'SCRIPT') continue;
      if (sib.matches(KEEP_ACTIVE)) continue;
      if (sib.querySelector(KEEP_ACTIVE)) {
        // Inert the children of this branch instead, sparing the kept parts.
        for (const child of sib.querySelectorAll(':scope > *')) {
          if (child.matches(KEEP_ACTIVE) || child.querySelector(KEEP_ACTIVE) || child.inert) continue;
          child.inert = true;
          madeInert.push(child);
        }
        continue;
      }
      sib.inert = true;
      madeInert.push(sib);
    }
  }
  return madeInert;
}

/**
 * Modal-dialog accessibility helper.
 * Returns a (callback) ref to put on the dialog root. While mounted it:
 *  - makes everything outside the dialog inert (no clicks, no focus, hidden
 *    from screen readers), except parts marked data-keep-active,
 *  - moves keyboard focus into the dialog,
 *  - keeps Tab / Shift+Tab inside the dialog (plus the kept-active parts),
 *  - optionally closes on Escape (pass onEscape),
 *  - restores focus to the previously-focused element on unmount.
 *
 * Pair it with role="dialog" aria-modal="true" and an aria-label on the root.
 */
export function useDialog({ onEscape } = {}) {
  // A callback ref: the setup runs whenever the dialog element appears or is
  // swapped (e.g. a component that renders null until opened, or two views).
  const [node, setNode] = useState(null);
  const escRef = useRef(onEscape);
  useEffect(() => { escRef.current = onEscape; }, [onEscape]);

  useEffect(() => {
    if (!node) return;

    const previouslyFocused = document.activeElement;

    const madeInert = isolate(node);

    const focusables = () => {
      const inside = Array.from(node.querySelectorAll(FOCUSABLE));
      const kept = Array.from(document.querySelectorAll(KEPT_FOCUSABLE))
        .filter((el) => !node.contains(el));
      // In page order, so Tab wraps from the real last item (the top-bar tools come
      // before the pop-up in the page) instead of leaving the page first
      return [...inside, ...kept]
        .filter((el) => !el.disabled && el.offsetParent !== null && !el.closest('[inert]'))
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    };

    // Move focus inside on open.
    const first = Array.from(node.querySelectorAll(FOCUSABLE)).find((el) => !el.disabled && el.offsetParent !== null);
    if (first) {
      first.focus();
    } else {
      node.setAttribute('tabindex', '-1');
      node.focus();
    }

    const onKeyDown = (e) => {
      // Ignore keys while another pop-up (e.g. the notebook) is on top.
      if (!node.contains(document.activeElement) && document.activeElement?.closest('[role="dialog"]')) return;
      if (e.key === 'Escape' && escRef.current) {
        e.stopPropagation();
        escRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const inList = items.includes(document.activeElement);
      if (!inList) {
        e.preventDefault();
        (e.shiftKey ? lastEl : firstEl).focus();
      } else if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      madeInert.forEach((el) => { el.inert = false; });
      if (previouslyFocused && typeof previouslyFocused.focus === 'function' && previouslyFocused.isConnected) {
        previouslyFocused.focus();
      }
    };
  }, [node]);

  return setNode;
}
