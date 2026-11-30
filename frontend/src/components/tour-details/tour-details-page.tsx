'use client';

import { useGetTourQuery } from '@/redux/fetures/orders/orderApi';
import TourDetailsHeader from './tour-details-header';
import TourDetailsImageVideo from './tour-details-image-video';
import TourDetailsBookingOverview from './tour-details-booking-overview';
import TourDetailsExploreOtherOptions from './tour-details-explore-other-options';
import GlobalLoading from '../common/global-loading';

export default function TourDetailsPage({ tourId }) {
  const { data: tour, isLoading, isError } = useGetTourQuery(tourId, { skip: !tourId });

  if (isLoading) {
    return (
      <div className='h-screen flex items-center justify-center'>
        <GlobalLoading />
      </div>
    );
  }

  if (isError || !tour) {
    return (
      <div className="container mx-auto mt-28 px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Tour not found</h1>
        <p className="mt-2 text-gray-500">This tour may have been removed or is no longer available.</p>
      </div>
    );
  }

  return (
    <div className="mt-28">
      <TourDetailsHeader tour={tour} />
      <TourDetailsImageVideo tour={tour} />
      <TourDetailsBookingOverview tour={tour} />
      <TourDetailsExploreOtherOptions excludeId={tour.id} />
    </div>
  );
}
