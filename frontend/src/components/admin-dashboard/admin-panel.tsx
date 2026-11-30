'use client';

export default function AdminPanel({ children, className = '', padding = true }) {
  return (
    <div
      className={`rounded-xl border border-gray-100 bg-white shadow-sm ${
        padding ? 'p-4 sm:p-5 lg:p-6' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
