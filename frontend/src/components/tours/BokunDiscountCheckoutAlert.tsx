import { IconAlertTriangle } from '@tabler/icons-react';

export default function BokunDiscountCheckoutAlert() {
  return (
    <div
      role="alert"
      className="flex gap-2.5 rounded-lg border border-amber-200/90 bg-amber-50/90 px-3 py-2.5 text-xs leading-snug text-amber-950"
    >
      <IconAlertTriangle
        className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
        stroke={1.75}
        aria-hidden
      />
      <p className="min-w-0 text-amber-900/90">
        <span className="font-semibold text-amber-950">Bókun:</span> turn on{' '}
        <strong>Customized bookings</strong> (Show additional options → Advanced → Experience settings) or
        checkout may charge full price while Nordova shows the sale price.
      </p>
    </div>
  );
}
