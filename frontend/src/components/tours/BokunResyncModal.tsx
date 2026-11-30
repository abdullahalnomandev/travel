'use client';

import HtmlContent from '@/components/common/html-content';

const LIST_FIELDS = ['included_items', 'highlights', 'packages'];
const HTML_FIELDS = ['description', 'location_description', 'included_items', 'highlights'];

function ChangeValue({ label, value, fieldKey }) {
  const items = LIST_FIELDS.includes(fieldKey)
    ? String(value || '').split('\n').map((item) => item.trim()).filter(Boolean)
    : [];
  const renderHtml = HTML_FIELDS.includes(fieldKey);

  return (
    <span>
      <span className="font-medium text-gray-400">{label}:</span>
      {LIST_FIELDS.includes(fieldKey) ? (
        items.length ? (
          <ul className="mt-1 list-disc space-y-1 pl-4 text-gray-600">
            {items.map((item, index) => (
              <li key={`${index}-${item.slice(0, 24)}`}>
                {renderHtml ? <HtmlContent html={item} as="div" className="min-w-0" /> : item}
              </li>
            ))}
          </ul>
        ) : (
          <span> —</span>
        )
      ) : renderHtml ? (
        value ? <HtmlContent html={value} className="mt-1 text-gray-600" /> : <span> —</span>
      ) : (
        <span> {value || '—'}</span>
      )}
    </span>
  );
}

export default function BokunResyncModal({
  tour,
  changes = [],
  selected = [],
  onToggle,
  onToggleAll,
  onCancel,
  onConfirm,
  isLoading = false,
  isApplying = false,
  error = '',
}) {
  if (!tour) return null;

  const selectedCount = selected.length;
  const allSelected = changes.length > 0 && selectedCount === changes.length;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
      <div onClick={onCancel} className="fixed inset-0 bg-black/50 backdrop-blur-sm" />
      <div className="relative flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="border-b border-gray-100 px-6 py-5">
          <h4 className="text-base font-semibold text-gray-900">Resync from Bókun</h4>
          <p className="mt-1 text-sm text-gray-500">
            Review changes for “{tour.title}” and choose what to update.
          </p>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {isLoading && (
            <p className="py-10 text-center text-sm text-gray-500">Comparing with Bókun...</p>
          )}

          {!isLoading && error && (
            <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {!isLoading && !error && changes.length === 0 && (
            <p className="py-10 text-center text-sm text-gray-500">
              This tour already matches Bókun. Nothing to update.
            </p>
          )}

          {!isLoading && !error && changes.length > 0 && (
            <div className="space-y-3">
              <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => onToggleAll(!allSelected)}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                />
                Select all changes
              </label>

              {changes.map((change) => (
                <label
                  key={change.key}
                  className="flex cursor-pointer gap-3 rounded-xl border border-gray-100 p-3 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={selected.includes(change.key)}
                    onChange={() => onToggle(change.key)}
                    className="mt-1 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold text-gray-900">{change.label}</span>
                    <span className="mt-1 grid gap-3 text-xs text-gray-500 sm:grid-cols-2">
                      <ChangeValue label="Current" value={change.current} fieldKey={change.key} />
                      <ChangeValue label="From Bókun" value={change.incoming} fieldKey={change.key} />
                    </span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading || isApplying || selectedCount === 0 || Boolean(error)}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            {isApplying ? 'Updating...' : `Update selected (${selectedCount})`}
          </button>
        </div>
      </div>
    </div>
  );
}
