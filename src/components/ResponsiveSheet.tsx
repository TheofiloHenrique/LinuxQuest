import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Drawer } from 'vaul';
import { CloseIcon } from './Icons';

interface ResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  closeLabel: string;
  hideHeader?: boolean;
  maxWidthClass?: string;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return true;
    }
    return window.matchMedia('(min-width: 768px)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mql = window.matchMedia('(min-width: 768px)');
    const onChange = (e: MediaQueryListEvent) => setIsDesktop(e.matches);
    setIsDesktop(mql.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  return isDesktop;
}

function DesktopDialog({
  open,
  onOpenChange,
  title,
  description,
  closeLabel,
  hideHeader = false,
  maxWidthClass = 'max-w-[460px]',
  children,
}: ResponsiveSheetProps) {
  const titleId = useId();
  const descId = useId();
  const [rendered, setRendered] = useState(open);
  const [closing, setClosing] = useState(false);
  const panelRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      setRendered(true);
      setClosing(false);
      return;
    }
    if (!rendered) return;
    setClosing(true);
    const timer = window.setTimeout(() => {
      setRendered(false);
      setClosing(false);
    }, 180);
    return () => window.clearTimeout(timer);
  }, [open, rendered]);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const panel = panelRef.current;
      if (!panel) return;
      const firstFocusable = panel.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
      (firstFocusable ?? panel).focus();
    }, 10);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onOpenChange(false);
        return;
      }
      if (e.key === 'Tab' && panelRef.current) {
        const focusables = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, onOpenChange]);

  if (!rendered) return null;

  const state = closing ? 'closed' : 'open';

  return createPortal(
    <div
      data-state={state}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onOpenChange(false);
        }
      }}
      className="lq-overlay-scrim fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-lg backdrop-blur-[2px]"
    >
      <section
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        data-state={state}
        className={`lq-dialog-panel lq-sheet-scroll max-h-[88dvh] w-full ${maxWidthClass} overflow-y-auto rounded-lg border border-border bg-surface p-lg shadow-2xl focus:outline-none`}
      >
        {hideHeader ? (
          <h2 id={titleId} className="sr-only">
            {title}
          </h2>
        ) : (
          <header className="mb-md flex items-center justify-between gap-sm border-b border-border pb-sm">
            <h2 id={titleId} className="text-headline-md font-semibold text-text">
              {title}
            </h2>
            <button
              type="button"
              aria-label={closeLabel}
              onClick={() => onOpenChange(false)}
              className="lq-pressable inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-border bg-surface-raised text-text hover:bg-background"
            >
              <CloseIcon className="h-5 w-5" />
            </button>
          </header>
        )}

        {description && (
          <p id={descId} className="sr-only">
            {description}
          </p>
        )}

        {children}
      </section>
    </div>,
    document.body,
  );
}

export function ResponsiveSheet(props: ResponsiveSheetProps) {
  const isDesktop = useIsDesktop();
  const { open, onOpenChange, title, description, closeLabel, hideHeader = false, children } = props;

  if (isDesktop) {
    return <DesktopDialog {...props} />;
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-background/80 backdrop-blur-[2px]" />
        <Drawer.Content className="fixed right-0 bottom-0 left-0 z-50 flex max-h-[90dvh] flex-col rounded-t-lg border-t border-x border-border bg-surface outline-none">
          <div
            className="mx-auto mt-sm mb-xs h-1.5 w-10 shrink-0 rounded-full bg-border"
            aria-hidden="true"
          />

          {hideHeader ? (
            <Drawer.Title className="sr-only">{title}</Drawer.Title>
          ) : (
            <header className="flex shrink-0 items-center justify-between gap-sm border-b border-border px-md pb-sm">
              <Drawer.Title className="text-headline-md font-semibold text-text">
                {title}
              </Drawer.Title>
              <button
                type="button"
                aria-label={closeLabel}
                onClick={() => onOpenChange(false)}
                className="lq-pressable inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-md border border-border bg-surface-raised text-text"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </header>
          )}

          <Drawer.Description className="sr-only">
            {description ?? title}
          </Drawer.Description>

          <div className="lq-sheet-scroll flex-1 overflow-y-auto px-md pt-md pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            {children}
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
