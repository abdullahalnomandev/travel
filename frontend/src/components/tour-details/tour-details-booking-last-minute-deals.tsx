import Image from "next/image";
import Link from "next/link";
const tourSections = [
  {
    title: "Last Minute Deals",
    tours: [
      {
        image: "https://demo2.wpopal.com/havezic/wp-content/uploads/2024/07/tour_8.jpg",
        name: "New York in 5 Days Guided Sightseeing Tour",
        price: "$174.00",
      },
      {
        image: "https://demo2.wpopal.com/havezic/wp-content/uploads/2024/07/tour_8.jpg",
        name: "Coastal Bliss: Sun, Sea, and Sand Escapades",
        price: "$149.00",
      },
      {
        image: "https://demo2.wpopal.com/havezic/wp-content/uploads/2024/07/tour_8.jpg",
        name: "9 Day Private Tour in Santorini & Mykonos",
        price: "$149.00",
      },
    ],
  },

];

export default function TourDetailsBookingLastMinuteDeals() {
  return (
    <div className="w-full mt-5 lg:mt-5">
      {tourSections.map((section) => (
        <div
          key={section.title}
          className="bg-white rounded-2xl shadow-[0_0px_30px_rgba(0,0,0,0.08)] p-5 lg:p-10"
        >
          <h3 className="text-base font-bold text-gray-900 mb-4">
            {section.title}
          </h3>
          <div>
            {section.tours.map((tour, index) => (
              <Link
                href={'/tour/new-item'}
                key={index}
                className={`flex cursor-pointer gap-5 py-5 ${
                  index !== section.tours.length - 1
                    ? "border-b border-dashed border-gray-200"
                    : ""
                }`}
              >
                <Image
                  src={tour.image}
                  alt={tour.name}
                  width={50}
                  height={50}
                  className="w-16 h-16 rounded-xl object-fill flex-shrink-0"
                />
                <div className="flex flex-col justify-center">
                  <p className="text-sm hover:text-primary font-semibold text-gray-900 leading-snug">
                    {tour.name}
                  </p>
                  <p className="text-sm font-bold text-primary mt-1">
                    {tour.price}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}