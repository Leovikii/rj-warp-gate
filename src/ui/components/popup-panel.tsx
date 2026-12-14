import type { ComponentChildren, CSSProperties, RefObject } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { usePopupViewport } from '../hooks/use-popup-position';

const POPUP_EXIT_FALLBACK_MS = 220;
const FAB_GAP = 8;
const MIN_SHEET_HEIGHT = 280;

interface PopupPanelProps {
  display: boolean;
  title?: string;
  ariaLabel?: string;
  headerIcon?: ComponentChildren;
  headerMeta?: ComponentChildren;
  theme?: 'maniax' | 'girls' | 'default';
  className?: string;
  position?: CSSProperties;
  onClose(): void;
  dismissOnViewportScroll?: boolean;
  triggerRef?: RefObject<HTMLElement | null>;
  dismissOnMobileOutsidePress?: boolean;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
  children: ComponentChildren;
}

export function PopupPanel({
  display,
  title,
  ariaLabel,
  headerIcon,
  headerMeta,
  theme = 'default',
  className,
  position,
  onClose,
  dismissOnViewportScroll = false,
  triggerRef,
  dismissOnMobileOutsidePress = false,
  onMouseEnter,
  onMouseLeave,
  children,
}: PopupPanelProps) {
  const viewport = usePopupViewport(display);
  const popupRef = useRef<HTMLElement>(null);
  const [rendered, setRendered] = useState(display);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const trigger = triggerRef?.current;
    const panel = popupRef.current;
    if (!display || !viewport.mobile || !trigger || !panel) return;
    const { bottom, inverseScale, maxHeight } = viewport.metrics;
    const align = () => {
      const height = window.visualViewport?.height ?? window.innerHeight;
      const available = height - trigger.offsetHeight - 2 * FAB_GAP;
      // Keep enough room for results on short screens. Ignore the entry animation.
      const limit = Math.min(maxHeight, Math.max(MIN_SHEET_HEIGHT, Math.floor(available / inverseScale)));
      panel.style.setProperty('--rwg-sheet-limit', limit + 'px');
      const sheetHeight = panel.offsetHeight * inverseScale;
      trigger.toggleAttribute('data-rwg-hidden', sheetHeight > available);
      trigger.style.setProperty('--rwg-sheet-offset', bottom + sheetHeight + FAB_GAP + 'px');
    };
    align();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(panel);
    observer?.observe(trigger);
    return () => {
      observer?.disconnect();
      trigger.removeAttribute('data-rwg-hidden');
      trigger.style.removeProperty('--rwg-sheet-offset');
      panel.style.removeProperty('--rwg-sheet-limit');
    };
  }, [display, rendered, triggerRef, viewport]);

  useEffect(() => {
    if (!display) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) onClose();
    };
    document.addEventListener('keydown', escape);
    return () => document.removeEventListener('keydown', escape);
  }, [display, onClose]);

  useEffect(() => {
    if (display) {
      setRendered(true);
      setClosing(false);
      return undefined;
    }
    if (!rendered) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setRendered(false);
      setClosing(false);
      return undefined;
    }
    setClosing(true);
    const fallback = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, POPUP_EXIT_FALLBACK_MS);
    return () => window.clearTimeout(fallback);
  }, [display, rendered]);

  useEffect(() => {
    if (!display || !viewport.mobile || !dismissOnViewportScroll) return undefined;
    const dismiss = () => onClose();
    window.addEventListener('scroll', dismiss, { passive: true });
    window.visualViewport?.addEventListener('scroll', dismiss, { passive: true });
    return () => {
      window.removeEventListener('scroll', dismiss);
      window.visualViewport?.removeEventListener('scroll', dismiss);
    };
  }, [dismissOnViewportScroll, display, onClose, viewport.mobile]);

  useEffect(() => {
    if (!display || !viewport.mobile || !dismissOnMobileOutsidePress) return undefined;
    const dismiss = (event: PointerEvent) => {
      const target = event.target;
      if (target instanceof Node && !triggerRef?.current?.contains(target) && !popupRef.current?.contains(target)) onClose();
    };
    document.addEventListener('pointerdown', dismiss, true);
    return () => document.removeEventListener('pointerdown', dismiss, true);
  }, [triggerRef, dismissOnMobileOutsidePress, display, onClose, viewport.mobile]);

  if (!rendered) return null;
  return (
    <section
      ref={popupRef}
      class={`rwg-popup rwg-theme-${theme}${viewport.mobile ? ' rwg-popup--mobile' : ''}${closing ? ' rwg-popup--closing' : ''}${className ? ` ${className}` : ''}`}
      style={viewport.mobile ? viewport.style : position}
      role="dialog"
      aria-modal="false"
      aria-label={ariaLabel || title || 'RJ Warp Gate'}
      aria-hidden={closing}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget || !closing || display) return;
        setRendered(false);
        setClosing(false);
      }}
    >
      <header class="rwg-popup__header">
        <div class="rwg-popup__heading">
          {headerIcon}
          <strong>{title}</strong>
          {headerMeta}
        </div>
        <button class="rwg-popup__close" type="button" onClick={onClose} aria-label="Close">
          <svg class="rwg-popup__close-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 7l10 10" />
            <path d="M17 7L7 17" />
          </svg>
        </button>
      </header>
      <div class="rwg-popup__body">{children}</div>
    </section>
  );
}
