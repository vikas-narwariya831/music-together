import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cx, FALLBACK_COVER } from '../lib/utils';

export function Cover({ src, alt = '', className, ...props }) {
  return (
    <img
      {...props}
      key={src}
      src={src?.replace('/hqdefault.', '/mqdefault.') || FALLBACK_COVER}
      alt={alt}
      loading="lazy"
      onError={(e) => {
        if (!e.currentTarget.src.endsWith(FALLBACK_COVER)) e.currentTarget.src = FALLBACK_COVER;
      }}
      className={cx('object-cover bg-raised bg-[url(/cover-fallback.svg)] bg-cover', className)}
    />
  );
}

export function IconButton({ label, active, className, children, ...props }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cx(
        'grid h-9 w-9 shrink-0 place-items-center rounded-full transition-colors hover:bg-hover disabled:opacity-40',
        active ? 'text-accent' : 'text-muted hover:text-text',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Modal({ title, description, onClose, children, className }) {
  const ref = useRef(null);

  useEffect(() => {
    const previous = document.activeElement;
    const panel = ref.current;
    if (!panel.contains(document.activeElement)) panel.focus();
    return () => previous?.focus?.();
  }, []);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx(
          'animate-rise max-h-[90dvh] w-full overflow-y-auto rounded-t-2xl border border-line bg-surface p-5 shadow-2xl outline-none sm:max-w-md sm:rounded-2xl sm:p-6',
          className
        )}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            {description && <p className="mt-1 text-sm text-muted">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-2 -mt-1">
            <X size={18} />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <Icon size={28} className="mb-3 text-muted" />
      <p className="font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-xs text-sm text-muted">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
