'use client';

export default function AdminPageHeader({ title, description, actions = null, className = '' }) {
  return (
    <div
      className={`mb-6 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-start sm:justify-between ${className}`}
    >
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-[color:var(--admin-ink)] sm:text-2xl">{title}</h1>
        {description ? (
          <p className="admin-text-muted mt-1 text-sm">{description}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
