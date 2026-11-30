/** Hero assets in `frontend/public/banner/` (URL prefix `/banner/`). Videos first in the carousel. */

export type HeroBannerMediaKind = "image" | "video";

export type HeroBannerMediaItem = {
  src: string;
  kind: HeroBannerMediaKind;
};

const BANNER_PUBLIC_PREFIX = "/banner";

const BANNER_FILENAMES = [
  "banner-05.jpg",
  "banner-06.jpg",
  "banner-07.jpg",
  "banner-08.jpg",
  "banner-01.jpg",
  "banner-02.jpg",
  "banner-03.jpg",
  "banner-04.jpg",
  "banner-09.jpg",
  "banner-10.jpg",
  "banner-11.jpg",
  "banner-12.jpg",
  "banner-13.jpg",
  "banner-14.jpg",
  "banner-15.jpg",
  "banner-16.jpg",
  "banner-17.jpg",
  "banner-18.jpg",
  "banner-19.jpg",
  "banner-20.jpg",
  "banner-21.jpg",
  "banner-22.jpg",
  "banner-23.jpg",
  "banner-24.jpg",
  "banner-25.jpg",
  "banner-26.jpg",
  "banner-video-01.mp4",
  "banner-video-02.mp4",
] as const;

function bannerPublicSrc(filename: string): string {
  return `${BANNER_PUBLIC_PREFIX}/${encodeURIComponent(filename)}`;
}

function kindFromFilename(filename: string): HeroBannerMediaKind {
  return /\.(mp4|webm|mov)$/i.test(filename) ? "video" : "image";
}

export const HERO_BANNER_MEDIA: HeroBannerMediaItem[] = BANNER_FILENAMES.map((filename) => ({
  src: bannerPublicSrc(filename),
  kind: kindFromFilename(filename),
}));
