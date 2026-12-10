'use client';

import Image, { type ImageProps } from 'next/image';
import { isLibraryImage, mediaLoader } from '@/lib/image-loader';

/**
 * next/image for CMS content. Media-library images use their pre-built WebP copies
 * (lib/image-loader.ts); SVGs are served as they are; anything else uses Next's optimizer.
 */
export function CmsImage({ alt, ...props }: ImageProps) {
  const src = typeof props.src === 'string' ? props.src : '';
  if (isLibraryImage(src)) return <Image alt={alt} {...props} loader={mediaLoader} />;
  if (src.endsWith('.svg')) return <Image alt={alt} {...props} unoptimized />;
  return <Image alt={alt} {...props} />;
}
