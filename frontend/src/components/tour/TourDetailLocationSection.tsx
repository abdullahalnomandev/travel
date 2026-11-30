type TourDetailLocationSectionProps = {
  title: string;
  subtitle: string;
  mapQuery: string;
};

function buildMapEmbedUrl(query: string): string {
  const params = new URLSearchParams({
    q: query,
    hl: "en",
    z: "13",
    output: "embed",
  });
  return `https://www.google.com/maps?${params.toString()}`;
}

export default function TourDetailLocationSection({
  title,
  subtitle,
  mapQuery,
}: TourDetailLocationSectionProps) {
  const embedSrc = buildMapEmbedUrl(mapQuery);

  return (
    <section className="mt-6">
      <h2 className="font-heading text-2xl font-bold text-zinc-900">{title}</h2>
      <p className="mt-2 text-sm text-zinc-500">{subtitle}</p>
      <div className="mt-6 overflow-hidden rounded-2xl border border-zinc-200/80 bg-zinc-100 shadow-sm">
        <iframe
          title={title}
          src={embedSrc}
          className="block h-[min(420px,70vh)] w-full border-0 sm:h-[440px]"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </section>
  );
}
