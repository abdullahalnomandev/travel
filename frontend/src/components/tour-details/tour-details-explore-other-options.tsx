'use client';

import React from 'react';
import TourCard from '../most-populer/tour-card';
import { useGetFeaturedToursQuery } from '@/redux/fetures/tours/publicToursApi';
import { mapToursToCards } from '@/utils/tourPublic';

export default function TourDetailsExploreOtherOptions({ excludeId }) {
  const { data: apiTours = [] } = useGetFeaturedToursQuery(8);
  const tours = mapToursToCards(apiTours).filter((tour) => tour.id !== excludeId);

  if (!tours.length) return null;

  return (
    <div className="container lg:my-20 my-10">
      <h2 className="text-xl font-bold text-gray-900 md:text-2xl mb-5 lg:mb-10">
        Explore other options
      </h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
        {tours.slice(0, 4).map((tour) => (
          <TourCard key={tour.id ?? tour.title} tour={tour} />
        ))}
      </div>
    </div>
  );
}
