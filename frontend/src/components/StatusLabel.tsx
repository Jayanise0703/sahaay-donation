interface StatusLabelProps {
  value: string;
}

export function StatusLabel({ value }: StatusLabelProps) {
  const styles: Record<string, { color: string }> = {
    Critical: { color: 'var(--danger)' },
    OUT_OF_STOCK: { color: 'var(--danger)' },
    CRITICAL: { color: 'var(--danger)' },
    NONE: { color: 'var(--danger)' },
    High: { color: 'var(--accent-ink)' },
    Allocated: { color: 'var(--accent-ink)' },
    'Partially Met': { color: 'var(--warn)' },
    PARTIAL: { color: 'var(--warn)' },
    LOW: { color: 'var(--warn)' },
    Medium: { color: 'var(--warn)' },
    Pending: { color: 'var(--sky-ink)' },
    Received: { color: 'var(--sky-ink)' },
    Low: { color: 'var(--sky-ink)' },
    Active: { color: 'var(--ok)' },
    Delivered: { color: 'var(--ok)' },
    Fulfilled: { color: 'var(--ok)' },
    Completed: { color: 'var(--ok)' },
    FULL: { color: 'var(--ok)' },
    ADEQUATE: { color: 'var(--ok)' },
    Closed: { color: 'var(--muted)' },
  };

  const s = styles[value] ?? { color: 'var(--muted)' };
  const label = value.replace(/_/g, ' ');

  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold"
      style={{ color: s.color }}
    >
      <span
        aria-hidden="true"
        className="inline-block h-2 w-1 shrink-0"
        style={{ backgroundColor: s.color }}
      />
      {label}
    </span>
  );
}
