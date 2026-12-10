/**
 * Images from the CMS media library (/media/…) have resized WebP copies made by Laravel when
 * they are uploaded or imported: name.w480.webp, .w768, .w1200 and .w1600 (never upscaled).
 * nginx serves them as static files, so there is no image server at runtime.
 * Keep WIDTHS in sync with App\Support\MediaVariants::WIDTHS.
 */
export const WIDTHS = [480, 768, 1200, 1600] as const;

const RASTER = /^\/media\/.+\.(jpe?g|png|webp|avif)$/i;

export function isLibraryImage(src: string): boolean {
  return RASTER.test(src);
}

export function mediaLoader({ src, width }: { src: string; width: number }): string {
  const w = WIDTHS.find((candidate) => candidate >= width) ?? WIDTHS[WIDTHS.length - 1];
  return src.replace(/\.[a-z0-9]+$/i, `.w${w}.webp`);
}
