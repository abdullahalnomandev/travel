// 'use client';

// import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
// import {
//   IconArrowNarrowLeft,
//   IconArrowNarrowRight,
//   IconChevronLeft,
//   IconChevronRight,
//   IconVideo,
//   IconX,
// } from '@tabler/icons-react';

// const SLIDES = [
//   {
//     id: 2,
//     image:
//       'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=1200&auto=format&fit=crop',
//     alt: 'London skyline at sunset',
//     video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
//   },
//   {
//     id: 3,
//     image:
//       'https://images.unsplash.com/photo-1519832979-6fa011b87667?q=80&w=1200&auto=format&fit=crop',
//     alt: 'Chateau Frontenac at night',
//   },
//   {
//     id: 4,
//     image:
//       'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=1200&auto=format&fit=crop',
//     alt: 'Mountain lake',
//   },
//   {
//     id: 5,
//     image:
//       'https://images.unsplash.com/photo-1503917988258-f87a78e3c995?q=80&w=1200&auto=format&fit=crop',
//     alt: 'Desert dunes',
//     video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
//   },
//   {
//     id: 3,
//     image:
//       'https://images.unsplash.com/photo-1519832979-6fa011b87667?q=80&w=1200&auto=format&fit=crop',
//     alt: 'Chateau Frontenac at night',
//   },
// ];

// const DRAG_COMMIT_THRESHOLD = 60;

// function useVisibleCount() {
//   const [visibleCount, setVisibleCount] = useState(3);

//   useEffect(() => {
//     const updateCount = () => {
//       const width = window.innerWidth;
//       if (width < 640) {
//         setVisibleCount(1);
//       } else if (width < 1024) {
//         setVisibleCount(2);
//       } else {
//         setVisibleCount(3);
//       }
//     };

//     updateCount();
//     window.addEventListener('resize', updateCount);
//     return () => window.removeEventListener('resize', updateCount);
//   }, []);

//   return visibleCount;
// }

// function VideoModal({ url, onClose }) {
//   useEffect(() => {
//     const handleKeyDown = (e) => {
//       if (e.key === 'Escape') onClose();
//     };

//     window.addEventListener('keydown', handleKeyDown);
//     document.body.style.overflow = 'hidden';

//     return () => {
//       window.removeEventListener('keydown', handleKeyDown);
//       document.body.style.overflow = '';
//     };
//   }, [onClose]);

//   return (
//     <div
//       className="fixed inset-0 z-70 flex items-center justify-center bg-black/80 p-4"
//       onClick={onClose}
//     >
//       <div
//         className="relative w-full max-w-4xl"
//         onClick={(e) => e.stopPropagation()}
//       >
//         <button
//           type="button"
//           onClick={onClose}
//           aria-label="Close video"
//           className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
//         >
//           <IconX className="h-5 w-5" />
//         </button>

//         <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
//           <iframe
//             src={`${url}?autoplay=1`}
//             title="Tour video"
//             allow="autoplay; encrypted-media; picture-in-picture"
//             allowFullScreen
//             className="h-full w-full"
//           />
//         </div>
//       </div>
//     </div>
//   );
// }

// function ImageLightboxModal({ slides, initialIndex, onClose }) {
//   const [index, setIndex] = useState(initialIndex);

//   const length = slides.length;

//   const goNext = useCallback(() => {
//     setIndex((currentIndex) => (currentIndex + 1) % length);
//   }, [length]);

//   const goPrev = useCallback(() => {
//     setIndex((currentIndex) => (currentIndex - 1 + length) % length);
//   }, [length]);

//   useEffect(() => {
//     const handleKeyDown = (e) => {
//       if (e.key === 'Escape') onClose();
//       if (e.key === 'ArrowRight') goNext();
//       if (e.key === 'ArrowLeft') goPrev();
//     };

//     window.addEventListener('keydown', handleKeyDown);
//     document.body.style.overflow = 'hidden';

//     return () => {
//       window.removeEventListener('keydown', handleKeyDown);
//       document.body.style.overflow = '';
//     };
//   }, [onClose, goNext, goPrev]);

//   const currentSlide = slides[index];

//   return (
//     <div
//       className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-4"
//       onClick={onClose}
//     >
//       <button
//         type="button"
//         onClick={onClose}
//         aria-label="Close image"
//         className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
//       >
//         <IconX className="h-5 w-5" />
//       </button>

//       <div
//         className="flex w-full max-w-6xl items-center justify-center"
//         onClick={(e) => e.stopPropagation()}
//       >
//         <button
//           type="button"
//           onClick={goPrev}
//           aria-label="Previous image"
//           className="absolute left-0 top-1/2 z-20 flex h-16 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-gray-100 shadow-md transition hover:scale-105 hover:bg-black/20 sm:left-2 sm:h-full sm:w-11"
//         >
//           <IconChevronLeft className="h-7 w-7 sm:h-10 sm:w-10" />
//         </button>

//         <img
//           src={currentSlide.image}
//           alt={currentSlide.alt}
//           draggable={false}
//           className="max-h-[70vh] w-full rounded-xl object-contain sm:max-h-[82vh]"
//         />

//         <button
//           type="button"
//           onClick={goNext}
//           aria-label="Next image"
//           className="absolute right-0 top-1/2 z-20 flex h-16 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-gray-100 shadow-md transition hover:scale-105 hover:bg-black/20 sm:right-2 sm:h-full sm:w-11"
//         >
//           <IconChevronRight className="h-7 w-7 sm:h-10 sm:w-10" />
//         </button>

//         <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/80 sm:text-sm">
//           {index + 1} / {length}
//         </div>
//       </div>
//     </div>
//   );
// }

// export default function TourDetailsImageVideo({ tour }) {
//   const slides = useMemo(() => {
//     const gallery = tour?.images?.length
//       ? tour.images
//       : tour?.gallery?.length
//         ? tour.gallery.map((item) => item.image || item)
//         : [];

//     if (gallery.length) {
//       return gallery.map((image, index) => ({
//         id: `${tour?.id || 'tour'}-${index}`,
//         image,
//         alt: tour?.title || 'Tour image',
//       }));
//     }

//     if (tour?.image) {
//       return [{ id: tour.id, image: tour.image, alt: tour.title }];
//     }

//     return [];
//   }, [tour]);

//   const activeSlides = slides.length ? slides : SLIDES;
//   const [activeIndex, setActiveIndex] = useState(0);
//   const [isDragging, setIsDragging] = useState(false);
//   const [dragOffset, setDragOffset] = useState(0);
//   const [activeVideo, setActiveVideo] = useState(null);
//   const [lightboxIndex, setLightboxIndex] = useState(null);

//   const trackRef = useRef(null);
//   const dragStartX = useRef(0);
//   const trackWidth = useRef(0);
//   const pointerMoved = useRef(false);

//   const visibleCount = useVisibleCount();
//   const length = activeSlides.length;
//   const maxIndex = Math.max(length - visibleCount, 0);
//   const itemPercent = 100 / visibleCount;

//   // Clamp activeIndex whenever visibleCount changes (e.g. resize).
//   useEffect(() => {
//     setActiveIndex((currentIndex) => Math.min(currentIndex, maxIndex));
//   }, [maxIndex]);

//   const goNext = useCallback(() => {
//     setActiveIndex((currentIndex) => Math.min(currentIndex + 1, maxIndex));
//   }, [maxIndex]);

//   const goPrev = useCallback(() => {
//     setActiveIndex((currentIndex) => Math.max(currentIndex - 1, 0));
//   }, []);

//   const handlePointerDown = (e) => {
//     setIsDragging(true);
//     pointerMoved.current = false;
//     dragStartX.current = e.clientX;
//     trackWidth.current = trackRef.current?.offsetWidth || 1;

//     if (e.currentTarget.setPointerCapture) {
//       e.currentTarget.setPointerCapture(e.pointerId);
//     }
//   };

//   const handlePointerMove = (e) => {
//     if (!isDragging) return;

//     const delta = e.clientX - dragStartX.current;

//     if (Math.abs(delta) > 5) {
//       pointerMoved.current = true;
//     }

//     setDragOffset(delta);
//   };

//   const handlePointerUp = () => {
//     if (!isDragging) return;

//     if (dragOffset <= -DRAG_COMMIT_THRESHOLD) {
//       goNext();
//     } else if (dragOffset >= DRAG_COMMIT_THRESHOLD) {
//       goPrev();
//     }

//     setIsDragging(false);
//     setDragOffset(0);
//   };

//   const handleImageClick = (index) => {
//     // If user dragged slider, do not open image modal.
//     if (pointerMoved.current) return;

//     // Open image modal/lightbox.
//     setLightboxIndex(index);
//   };

//   const handlePlayVideo = () => {
//     const videoSlide = activeSlides.find((slide) => slide.video);

//     if (videoSlide?.video) {
//       setActiveVideo(videoSlide.video);
//     }
//   };

//   const dragPercent = trackWidth.current
//     ? (dragOffset / trackWidth.current) * 100
//     : 0;

//   return (
//     <div className="my-10 lg:my-20">
//       <div className="relative h-[240px] w-full select-none overflow-hidden sm:h-[380px] md:h-[460px]">
//         <div
//           ref={trackRef}
//           onPointerDown={handlePointerDown}
//           onPointerMove={handlePointerMove}
//           onPointerUp={handlePointerUp}
//           onPointerCancel={handlePointerUp}
//           onPointerLeave={handlePointerUp}
//           className="flex h-full cursor-grab active:cursor-grabbing"
//           style={{
//             transform: `translateX(calc(${-activeIndex * itemPercent}% + ${isDragging ? dragPercent : 0
//               }%))`,
//             transition: isDragging
//               ? 'none'
//               : 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
//           }}
//         >
//           {activeSlides.map((slide, index) => (
//             <div
//               key={slide.id}
//               className="relative h-full shrink-0 px-1"
//               style={{ flex: `0 0 ${itemPercent}%` }}
//             >
//               <img
//                 src={slide.image}
//                 alt={slide.alt}
//                 draggable={false}
//                 onClick={() => handleImageClick(index)}
//                 className="h-full w-full cursor-pointer rounded-xl object-cover"
//               />
//             </div>
//           ))}
//         </div>

//         <button
//           type="button"
//           onClick={goPrev}
//           disabled={activeIndex === 0}
//           aria-label="Previous slide"
//           className="absolute left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-900 shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:left-4 sm:h-12 sm:w-12 md:left-1/3 md:h-14 md:w-14"
//         >
//           <IconArrowNarrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
//         </button>

//         <button
//           type="button"
//           onClick={goNext}
//           disabled={activeIndex === maxIndex}
//           aria-label="Next slide"
//           className="absolute right-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-900 shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:right-4 sm:h-12 sm:w-12 md:right-1/3 md:h-14 md:w-14"
//         >
//           <IconArrowNarrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
//         </button>

//         {/* Play video button hidden until admin video feature is enabled
//         <button
//           type="button"
//           onClick={handlePlayVideo}
//           className="absolute right-2 top-2 z-10 flex items-center gap-1.5 rounded-full bg-black px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur transition hover:bg-black/80 sm:right-4 sm:top-3 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs md:right-1/3 md:text-sm"
//         >
//           <IconVideo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
//           Play Video
//         </button>
//         */}
//       </div>

//       {activeVideo && (
//         <VideoModal url={activeVideo} onClose={() => setActiveVideo(null)} />
//       )}

//       {lightboxIndex !== null && (
//         <ImageLightboxModal
//           slides={activeSlides}
//           initialIndex={lightboxIndex}
//           onClose={() => setLightboxIndex(null)}
//         />
//       )}
//     </div>
//   );
// }


// =================================== v2 =====================================



'use client';

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import {
  IconArrowNarrowLeft,
  IconArrowNarrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconVideo,
  IconX,
} from '@tabler/icons-react';
import {
  tourYoutubeEmbedUrls,
  youtubeEmbedWithAutoplay,
} from '@/utils/youtubeEmbed';

const SLIDES = [
  {
    id: 2,
    image:
      'https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?q=80&w=1200&auto=format&fit=crop',
    alt: 'London skyline at sunset',
    video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
  },
  {
    id: 3,
    image:
      'https://images.unsplash.com/photo-1519832979-6fa011b87667?q=80&w=1200&auto=format&fit=crop',
    alt: 'Chateau Frontenac at night',
  },
  {
    id: 4,
    image:
      'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?q=80&w=1200&auto=format&fit=crop',
    alt: 'Mountain lake',
  },
  {
    id: 5,
    image:
      'https://images.unsplash.com/photo-1503917988258-f87a78e3c995?q=80&w=1200&auto=format&fit=crop',
    alt: 'Desert dunes',
    video: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
  },
  {
    id: 3,
    image:
      'https://images.unsplash.com/photo-1519832979-6fa011b87667?q=80&w=1200&auto=format&fit=crop',
    alt: 'Chateau Frontenac at night',
  },
];

const DRAG_COMMIT_THRESHOLD = 60;
const MIN_SLIDES_FOR_CAROUSEL = 4;

function useVisibleCount() {
  const [visibleCount, setVisibleCount] = useState(3);

  useEffect(() => {
    const updateCount = () => {
      const width = window.innerWidth;
      if (width < 640) {
        setVisibleCount(1);
      } else if (width < 1024) {
        setVisibleCount(2);
      } else {
        setVisibleCount(3);
      }
    };

    updateCount();
    window.addEventListener('resize', updateCount);
    return () => window.removeEventListener('resize', updateCount);
  }, []);

  return visibleCount;
}

function VideoModal({ embedUrls, initialIndex = 0, onClose }) {
  const [index, setIndex] = useState(initialIndex);
  const length = embedUrls.length;
  const currentEmbed = embedUrls[index] ?? embedUrls[0];
  const hasMultiple = length > 1;

  const goNext = useCallback(() => {
    setIndex((i) => (i + 1) % length);
  }, [length]);

  const goPrev = useCallback(() => {
    setIndex((i) => (i - 1 + length) % length);
  }, [length]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (hasMultiple && e.key === 'ArrowRight') goNext();
      if (hasMultiple && e.key === 'ArrowLeft') goPrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, goNext, goPrev, hasMultiple]);

  if (!currentEmbed) return null;

  return (
    <div
      className="fixed inset-0 z-70 flex items-center justify-center bg-black/80 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video"
          className="absolute -top-11 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
        >
          <IconX className="h-5 w-5" />
        </button>

        {hasMultiple && (
          <div className="absolute -top-11 left-0 text-sm text-white/90">
            Video {index + 1} / {length}
          </div>
        )}

        <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
          {hasMultiple && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous video"
              className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
            >
              <IconChevronLeft className="h-6 w-6" />
            </button>
          )}

          <iframe
            key={currentEmbed}
            src={youtubeEmbedWithAutoplay(currentEmbed)}
            title={`Tour video ${index + 1}`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full"
          />

          {hasMultiple && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Next video"
              className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
            >
              <IconChevronRight className="h-6 w-6" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ImageLightboxModal({ slides, initialIndex, onClose }) {
  const [index, setIndex] = useState(initialIndex);

  const length = slides.length;

  const goNext = useCallback(() => {
    setIndex((currentIndex) => (currentIndex + 1) % length);
  }, [length]);

  const goPrev = useCallback(() => {
    setIndex((currentIndex) => (currentIndex - 1 + length) % length);
  }, [length]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [onClose, goNext, goPrev]);

  const currentSlide = slides[index];
  const hasMultiple = length > 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-3 sm:p-4"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close image"
        className="absolute right-3 top-3 z-30 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-4 sm:top-4 sm:h-10 sm:w-10"
      >
        <IconX className="h-5 w-5" />
      </button>

      <div
        className="flex w-full max-w-6xl items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {hasMultiple && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous image"
            className="absolute left-0 top-1/2 z-20 flex h-16 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-gray-100 shadow-md transition hover:scale-105 hover:bg-black/20 sm:left-2 sm:h-full sm:w-11"
          >
            <IconChevronLeft className="h-7 w-7 sm:h-10 sm:w-10" />
          </button>
        )}

        <img
          src={currentSlide.image}
          alt={currentSlide.alt}
          draggable={false}
          className="max-h-[70vh] w-full rounded-xl object-contain sm:max-h-[82vh]"
        />

        {hasMultiple && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next image"
            className="absolute right-0 top-1/2 z-20 flex h-16 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-transparent text-gray-100 shadow-md transition hover:scale-105 hover:bg-black/20 sm:right-2 sm:h-full sm:w-11"
          >
            <IconChevronRight className="h-7 w-7 sm:h-10 sm:w-10" />
          </button>
        )}

        {hasMultiple && (
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-xs text-white/80 sm:text-sm">
            {index + 1} / {length}
          </div>
        )}
      </div>
    </div>
  );
}

export default function TourDetailsImageVideo({ tour }) {
  const slides = useMemo(() => {
    const gallery = tour?.images?.length
      ? tour.images
      : tour?.gallery?.length
        ? tour.gallery.map((item) => item.image || item)
        : [];

    if (gallery.length) {
      return gallery.map((image, index) => ({
        id: `${tour?.id || 'tour'}-${index}`,
        image,
        alt: tour?.title || 'Tour image',
      }));
    }

    if (tour?.image) {
      return [{ id: tour.id, image: tour.image, alt: tour.title }];
    }

    return [];
  }, [tour]);

  const youtubeEmbeds = useMemo(() => tourYoutubeEmbedUrls(tour), [tour]);
  const hasTourVideos = youtubeEmbeds.length > 0;

  const activeSlides = slides.length ? slides : SLIDES;
  const length = activeSlides.length;
  const isSingle = length === 1;
  const isCarousel = length >= MIN_SLIDES_FOR_CAROUSEL;

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  const trackRef = useRef(null);
  const dragStartX = useRef(0);
  const trackWidth = useRef(0);
  const pointerMoved = useRef(false);

  const visibleCount = useVisibleCount();
  const maxIndex = isCarousel ? Math.max(length - visibleCount, 0) : 0;
  const itemPercent = 100 / visibleCount;

  // Clamp activeIndex whenever visibleCount changes (e.g. resize).
  useEffect(() => {
    if (!isCarousel) return;
    setActiveIndex((currentIndex) => Math.min(currentIndex, maxIndex));
  }, [maxIndex, isCarousel]);

  const goNext = useCallback(() => {
    setActiveIndex((currentIndex) => Math.min(currentIndex + 1, maxIndex));
  }, [maxIndex]);

  const goPrev = useCallback(() => {
    setActiveIndex((currentIndex) => Math.max(currentIndex - 1, 0));
  }, []);

  const handlePointerDown = (e) => {
    if (!isCarousel) return;

    setIsDragging(true);
    pointerMoved.current = false;
    dragStartX.current = e.clientX;
    trackWidth.current = trackRef.current?.offsetWidth || 1;

    if (e.currentTarget.setPointerCapture) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e) => {
    if (!isCarousel || !isDragging) return;

    const delta = e.clientX - dragStartX.current;

    if (Math.abs(delta) > 5) {
      pointerMoved.current = true;
    }

    setDragOffset(delta);
  };

  const handlePointerUp = () => {
    if (!isCarousel || !isDragging) return;

    if (dragOffset <= -DRAG_COMMIT_THRESHOLD) {
      goNext();
    } else if (dragOffset >= DRAG_COMMIT_THRESHOLD) {
      goPrev();
    }

    setIsDragging(false);
    setDragOffset(0);
  };

  const handleImageClick = (index) => {
    // If user dragged slider, do not open image modal.
    if (pointerMoved.current) return;

    // Open image modal/lightbox.
    setLightboxIndex(index);
  };

  const handlePlayVideo = () => {
    if (hasTourVideos) {
      setVideoModalOpen(true);
    }
  };

  const playVideoButtonClass =
    'absolute right-2 top-2 z-10 flex items-center gap-1.5 rounded-full bg-black/75 px-2.5 py-1.5 text-[11px] font-medium text-white backdrop-blur transition hover:bg-black/90 sm:right-4 sm:top-3 sm:gap-2 sm:px-3.5 sm:py-2 sm:text-xs md:text-sm';

  const dragPercent = trackWidth.current
    ? (dragOffset / trackWidth.current) * 100
    : 0;

  return (
    <div className="my-10 lg:my-20">
      <div className="relative flex h-[240px] w-full select-none items-center justify-center overflow-hidden sm:h-[380px] md:h-[460px]">
        {isCarousel ? (
          <>
            <div
              ref={trackRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onClick={() => handleImageClick(0)}
              onPointerLeave={handlePointerUp}
              className="flex h-full w-full cursor-grab active:cursor-grabbing"
              style={{
                transform: `translateX(calc(${-activeIndex * itemPercent}% + ${isDragging ? dragPercent : 0
                  }%))`,
                transition: isDragging
                  ? 'none'
                  : 'transform 500ms cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            >
              {activeSlides.map((slide, index) => (
                <div
                  key={slide.id}
                  className="relative h-full shrink-0 px-1"
                  style={{ flex: `0 0 ${itemPercent}%` }}
                >
                  <img
                    src={slide.image}
                    alt={slide.alt}
                    draggable={false}

                    className="h-full w-full cursor-pointer rounded-xl object-cover"
                  />
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={goPrev}
              disabled={activeIndex === 0}
              aria-label="Previous slide"
              className="absolute left-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-900 shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:left-4 sm:h-12 sm:w-12 md:left-1/3 md:h-14 md:w-14"
            >
              <IconArrowNarrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              disabled={activeIndex === maxIndex}
              aria-label="Next slide"
              className="absolute right-2 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-900 shadow-md transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100 sm:right-4 sm:h-12 sm:w-12 md:right-1/3 md:h-14 md:w-14"
            >
              <IconArrowNarrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>

            {hasTourVideos && (
              <button
                type="button"
                onClick={handlePlayVideo}
                className={playVideoButtonClass}
              >
                <IconVideo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {youtubeEmbeds.length > 1
                  ? `Play videos (${youtubeEmbeds.length})`
                  : 'Play video'}
              </button>
            )}
          </>
        ) : isSingle ? (
          <>
            <img
              src={activeSlides[0].image}
              alt={activeSlides[0].alt}
              draggable={false}
              onClick={() => handleImageClick(0)}
              className="mx-auto h-full w-full max-w-3xl cursor-pointer rounded-xl object-cover"
            />
            {hasTourVideos && (
              <button
                type="button"
                onClick={handlePlayVideo}
                className={playVideoButtonClass}
              >
                <IconVideo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {youtubeEmbeds.length > 1
                  ? `Play videos (${youtubeEmbeds.length})`
                  : 'Play video'}
              </button>
            )}
          </>
        ) : (
          <div className="relative h-full w-full">
            <div className="flex h-full w-full items-center justify-center gap-2 sm:gap-3">
              {activeSlides.map((slide, index) => (
                <div
                  key={slide.id}
                  className="h-full min-w-0 flex-1 max-w-xl"
                >
                  <img
                    src={slide.image}
                    alt={slide.alt}
                    draggable={false}
                    onClick={() => handleImageClick(index)}
                    className="h-full w-full cursor-pointer rounded-xl object-cover"
                  />
                </div>
              ))}
            </div>
            {hasTourVideos && (
              <button
                type="button"
                onClick={handlePlayVideo}
                className={playVideoButtonClass}
              >
                <IconVideo className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {youtubeEmbeds.length > 1
                  ? `Play videos (${youtubeEmbeds.length})`
                  : 'Play video'}
              </button>
            )}
          </div>
        )}
      </div>

      {videoModalOpen && hasTourVideos && (
        <VideoModal
          embedUrls={youtubeEmbeds}
          onClose={() => setVideoModalOpen(false)}
        />
      )}

      {lightboxIndex !== null && (
        <ImageLightboxModal
          slides={activeSlides}
          initialIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}