'use client';

import { useMemo, useState } from 'react';
import { IconChevronDown } from '@tabler/icons-react';
import HtmlContent from '@/components/common/html-content';
import TourItineraryMap from '@/components/tour-details/tour-itinerary-map';

export default function TourDetailsPlanTabs({ tour }) {
  const tourPlans = tour?.tour_plan?.length ? tour.tour_plan : [];
  const intro = tour?.tour_plan_intro || '';

  const planItems = useMemo(
    () => tourPlans.map((plan, index) => ({
      id: index + 1,
      step: index + 1,
      title: plan.title || '',
      details: plan.details || '',
    })),
    [tourPlans]
  );

  const [expandedItems, setExpandedItems] = useState(planItems.length ? [planItems[0].id] : []);

  const allIds = useMemo(() => planItems.map((item) => item.id), [planItems]);
  const isAllExpanded = expandedItems.length === planItems.length && planItems.length > 0;

  const handleToggleSingle = (id) => {
    setExpandedItems((prev) =>
      prev.includes(id) ? prev.filter((itemId) => itemId !== id) : [...prev, id]
    );
  };

  const handleToggleAll = () => {
    setExpandedItems(isAllExpanded ? [] : allIds);
  };

  if (!intro && !planItems.length) {
    return (
      <div className="w-full bg-white">
        <div className="max-w-[840px]">
          <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">Itinerary</h2>
          <p className="text-[14px] text-[#999999]">No tour plan has been added yet.</p>
        </div>
        <TourItineraryMap tour={tour} />
      </div>
    );
  }

  return (
    <div className="w-full bg-white">
      <div className="max-w-[840px]">
      <div className="mb-9">
        <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">
          Itinerary
        </h2>

        {intro ? (
          <HtmlContent
            html={intro}
            className="max-w-[780px] text-[13px] leading-[1.8] text-[#777777]"
          />
        ) : null}
      </div>

      {planItems.length > 0 && (
        <>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[20px] font-bold leading-tight text-[#111111]">
              Tour Plan
            </h3>

            <button
              type="button"
              onClick={handleToggleAll}
              className="text-[12px] font-semibold text-primary transition hover:opacity-80"
            >
              {isAllExpanded ? 'Collapse All' : 'Expand All'}
            </button>
          </div>

          <div className="relative">
            <div className="absolute left-[7px] top-[31px] h-[calc(100%-62px)] w-px bg-[#eceaf8]" />

            {planItems.map((plan) => {
              const isExpanded = expandedItems.includes(plan.id);

              return (
                <div key={plan.id} className="relative border-t border-[#eeeeee]">
                  <span className="absolute left-0 top-[27px] z-10 h-[14px] w-[14px] rounded-full border-[4px] border-white bg-primary shadow-[0_0_0_1px_rgba(99,102,241,0.08)]" />

                  <button
                    type="button"
                    onClick={() => handleToggleSingle(plan.id)}
                    className="flex min-h-[68px] w-full items-center justify-between gap-4 pl-[32px] pr-1 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full border border-[#eeeeee] bg-white text-[14px] font-semibold text-primary">
                        {plan.step}
                      </span>

                      <h4 className="truncate text-[15px] font-bold text-[#111111] sm:text-[14px]">
                        {plan.title || `Step ${plan.step}`}
                      </h4>
                    </div>

                    <IconChevronDown
                      className={`h-4 w-4 shrink-0 text-[#777777] transition-transform duration-300 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  <div
                    className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
                      isExpanded
                        ? 'grid-rows-[1fr] opacity-100'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="min-h-0">
                      <div className="px-5 pb-6">
                        <HtmlContent
                          html={plan.details}
                          className="rounded-2xl bg-zinc-50 px-5 py-4 text-[15px] leading-[1.8] text-[#777777]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="border-t border-[#eeeeee]" />
          </div>
        </>
      )}
      </div>

      <TourItineraryMap tour={tour} />
    </div>
  );
}
