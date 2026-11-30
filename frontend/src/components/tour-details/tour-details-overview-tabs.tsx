import { IconCheck, IconXFilled } from '@tabler/icons-react';
import HtmlContent from '@/components/common/html-content';

export default function TourDetailsOverviewTabs({ tour }) {
  const description = tour?.description;
  const highlights = tour?.highlights?.length ? tour.highlights : [];
  const includedItems = tour?.included_items?.length ? tour.included_items : [];

  return (
    <div className="max-w-[840px]">
      <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">
        Overview
      </h2>

      {description ? (
        <HtmlContent
          html={description}
          className="text-[14px] leading-[1.85] text-[#6f6f6f]"
        />
      ) : (
        <p className="text-[14px] text-[#999999]">No overview description added yet.</p>
      )}

      {highlights.length > 0 && (
        <div className="mt-10">
          <h3 className="mb-6 text-[24px] font-bold leading-tight text-[#111111]">
            Highlights
          </h3>

          <ul className="space-y-4">
            {highlights.map((item, index) => (
              <li
                key={`${index}-${String(item).slice(0, 24)}`}
                className="flex items-start gap-3 text-[14px] leading-relaxed text-[#666666]"
              >
                <span className="mt-[3px] flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-primary p-0.5 text-[10px] font-bold text-white">
                  <IconCheck stroke={2} />
                </span>
                <HtmlContent html={item} as="div" className="min-w-0" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {includedItems.length > 0 && (
        <div className="mt-10">
          <h3 className="mb-6 text-[24px] font-bold leading-tight text-[#111111]">
            What&apos;s Included
          </h3>

          <ul className="space-y-4">
            {includedItems.map((item, index) => (
              <li
                key={`${index}-${String(item.text).slice(0, 24)}`}
                className="flex items-start gap-4 text-[14px] leading-relaxed text-[#666666]"
              >
                <span
                  className={`mt-[1px] text-[13px] font-medium ${
                    item.included ? 'text-[#5667b0]' : 'text-primary'
                  }`}
                >
                  {item.included ? <IconCheck size={16} stroke={2} /> : <IconXFilled size={16} stroke={2} />}
                </span>
                <HtmlContent html={item.text} as="div" className="min-w-0" />
              </li>
            ))}
          </ul>
        </div>
      )}

      <span className="my-5 block w-full border-b border-dashed" />
    </div>
  );
}
