import credits from './image-credits.json';

export type PhotoId = keyof typeof credits;
export type ImageId = PhotoId | 'hero-istanbul' | 'multi-country';

export type Img = { src: string; alt: string; width: number; height: number };

/**
 * Every photo built into the site, with the text of its alt (Traditional Chinese). The Studio can replace one of these texts
 * ("Site ayarları" > "Sabit fotoğrafların alt metni", see `getPhotoAlts`); this is what the site shows until it does.
 */
export const photoIds = [...(Object.keys(credits) as PhotoId[]), 'hero-istanbul', 'multi-country'] as ImageId[];

const TARGET_WIDTH = 1880;

export function img(id: ImageId): Img {
  if (id === 'hero-istanbul') {
    return {
      src: '/images/hero-istanbul.png',
      alt: '伊斯坦堡博斯普魯斯海峽與清真寺的夕陽景色',
      width: 1983,
      height: 793,
    };
  }
  if (id === 'multi-country') {
    // A 2 x 2 collage of the pictures of the four country pages (Turkey, Greece, Egypt, Jordan): the picture of "multi-country".
    return {
      src: '/images/multi-country.jpg',
      alt: '伊斯坦堡、米克諾斯島、埃及吉薩金字塔與人面獅身像、約旦佩特拉的拼貼圖',
      width: 900,
      height: 1200,
    };
  }
  const meta = credits[id];
  return {
    src: `/images/photos/${id}.jpg`,
    alt: meta.alt.replace(/\s+/g, ' ').trim(),
    width: TARGET_WIDTH,
    height: Math.round((TARGET_WIDTH * meta.height) / meta.width),
  };
}

export const photoCredits = Object.entries(credits).map(([id, c]) => ({
  id,
  photographer: c.photographer,
  photographerUrl: c.photographerUrl,
  pexelsUrl: c.pexelsUrl,
}));
