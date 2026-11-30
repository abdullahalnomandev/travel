'use client';

import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { getOrderTrackUrl } from '@/utils/orderTrackUrl';

export default function OrderTicketQr({
  orderNumber,
  size = 148,
  className = '',
  showHint = true,
}) {
  const [trackUrl, setTrackUrl] = useState('');

  useEffect(() => {
    setTrackUrl(getOrderTrackUrl(orderNumber));
  }, [orderNumber]);

  if (!orderNumber || !trackUrl) {
    return null;
  }

  return (
    <div className={`flex flex-col items-center rounded-2xl border-2 border-dashed border-[#111c3f]/20 bg-[#f8fafc] p-5 text-center ${className}`}>
      <span className="mb-3 rounded-full bg-[#111c3f] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.2em] text-white">
        Admit One
      </span>

      <div className="rounded-xl border border-gray-100 bg-white p-3 shadow-[0_8px_24px_rgba(17,28,63,0.08)]">
        <QRCodeSVG
          value={trackUrl}
          size={size}
          level="H"
          includeMargin
          bgColor="#ffffff"
          fgColor="#111c3f"
        />
      </div>

      <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        Scan to verify
      </p>
      <p className="mt-1 font-mono text-sm font-bold tracking-wide text-[#111c3f]">
        {orderNumber.replace(/^ORD-/i, 'ORD-')}
      </p>

      {showHint && (
        <p className="mt-2 max-w-[220px] text-[11px] leading-relaxed text-gray-500">
          Scan with your phone camera to open the order tracking page.
        </p>
      )}
    </div>
  );
}
