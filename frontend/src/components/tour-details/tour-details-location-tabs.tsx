import HtmlContent from '@/components/common/html-content';

export default function TourDetailsLocationTabs({ tour }) {
  const location = tour?.location || '';
  const description = tour?.location_description || '';

  return (
    <div className="max-w-[840px]">
      <h2 className="mb-6 text-[32px] font-bold leading-tight text-[#111111]">
        Tour map
      </h2>

      {description && (
        <HtmlContent
          html={description}
          className="mb-6 text-[14px] leading-[1.8] text-[#777777]"
        />
      )}

      {location ? (
      <div className="h-[450px] overflow-hidden rounded-2xl border border-[#eeeeee] bg-[#f8f8f8]">
        <iframe
          title="Tour location map"
          src={`https://www.google.com/maps?q=${encodeURIComponent(location)}&output=embed`}
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full"
        />
      </div>
      ) : (
        <p className="text-[14px] text-[#777777]">Location will appear here after the next Bókun sync.</p>
      )}
    </div>
  );
}
