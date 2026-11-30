'use client';

import { useEffect, useState } from 'react';
import TourDetailsOverviewTabs from './tour-details-overview-tabs';
import TourDetailsPlanTabs from './tour-detils-plan-tabs';
import TourDetailsLocationTabs from './tour-details-location-tabs';
import TourDetailsReviewTabs from './tour-details-review-tabs';

const TABS = ['Overview', 'Tour plan', 'Location', 'Reviews'];

export default function TourDetailsTabsAllInfo({ tour, activeTab: controlledTab, onTabChange }) {
  const [internalTab, setInternalTab] = useState('Overview');
  const activeTab = controlledTab ?? internalTab;

  const setActiveTab = (tab) => {
    if (onTabChange) {
      onTabChange(tab);
    } else {
      setInternalTab(tab);
    }
  };

  useEffect(() => {
    if (controlledTab) {
      setInternalTab(controlledTab);
    }
  }, [controlledTab]);

  return (
    <section id="tour-details-tabs" className="w-full scroll-mt-28 bg-white">
      <div className="px-0 sm:px-6 lg:px-0">
        <div className="mb-10 flex flex-wrap items-center gap-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`rounded-full border px-7 py-3 text-sm font-semibold transition-all duration-300 ${isActive
                  ? 'button-gradient text-white'
                  : 'border-[#eeeeee] bg-white text-[#9b9b9b] hover:border-primary hover:text-primary'
                  }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {activeTab === 'Overview' && <TourDetailsOverviewTabs tour={tour} />}
        {activeTab === 'Tour plan' && <TourDetailsPlanTabs tour={tour} />}
        {activeTab === 'Location' && <TourDetailsLocationTabs tour={tour} />}
        {activeTab === 'Reviews' && <TourDetailsReviewTabs tour={tour} />}
      </div>
    </section>
  );
}
