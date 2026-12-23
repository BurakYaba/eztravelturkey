import Image from 'next/image';
import { img, type ImageId } from '@/data/images';
import { getLocale } from '@/i18n/server';
import { getPhotoAlts } from '@/lib/data/settings';
import { cn } from '@/lib/utils';

type Props = {
  id: ImageId;
  sizes: string;
  className?: string;
  priority?: boolean;
  alt?: string;
  quality?: number;
};

/**
 * Fills its positioned parent. The parent controls the aspect ratio. The alt text is the one the Studio wrote for this photo, else the one
 * built into the site (Traditional Chinese).
 */
export async function Photo({ id, sizes, className, priority, alt, quality = 75 }: Props) {
  const picture = img(id);
  const alts = alt === undefined ? await getPhotoAlts(await getLocale()) : {};
  return (
    <Image
      src={picture.src}
      alt={alt ?? alts[id] ?? picture.alt}
      fill
      sizes={sizes}
      quality={quality}
      loading={priority ? 'eager' : undefined}
      fetchPriority={priority ? 'high' : undefined}
      className={cn('object-cover', className)}
    />
  );
}
