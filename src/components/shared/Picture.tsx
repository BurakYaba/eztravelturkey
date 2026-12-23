import Image from 'next/image';
import type { ImageRef } from '@/lib/data/types';
import { cn } from '@/lib/utils';

type Props = {
  image: ImageRef;
  sizes: string;
  className?: string;
  priority?: boolean;
  /** Replaces the picture's own alt text (the one written for it in the Studio). Seldom needed: give `fallbackAlt` instead. */
  alt?: string;
  /** Used when the picture has no alt text of its own, so that no picture is left without one: the title of the card, tour or page it is on. */
  fallbackAlt: string;
  quality?: number;
};

/** A tour, page or blog picture. Fills its positioned parent, which controls the aspect ratio. */
export function Picture({ image, sizes, className, priority, alt, fallbackAlt, quality = 75 }: Props) {
  return (
    <Image
      src={image.src}
      alt={alt ?? (image.alt.trim() || fallbackAlt)}
      fill
      sizes={sizes}
      quality={quality}
      loading={priority ? 'eager' : undefined}
      fetchPriority={priority ? 'high' : undefined}
      className={cn('object-cover', className)}
    />
  );
}
