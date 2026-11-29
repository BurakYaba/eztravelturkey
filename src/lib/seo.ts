import type { Metadata } from 'next';
import { site } from '@/data/site';
import { img, type ImageId } from '@/data/images';
import { defaultLocale, hasLocale, htmlLang, type Locale } from '@/i18n/config';
import type { SiteSettings } from '@/lib/data/settings';
import type { ImageRef } from '@/lib/data/types';
import { localePath } from '@/i18n/paths';

/**
 * Absolute URL of a path that already carries its language prefix, for example `/zh/tours/`. Chinese letters are percent-encoded.
 * An address that is already absolute (a Sanity CDN picture) is returned as it is; prefixing it with the site address broke
 * every `og:image` and structured-data `image` that came from the CMS.
 */
export const absoluteUrl = (path = '/') =>
  /^https?:\/\//i.test(path) ? path : `${site.url}${encodeURI(path.startsWith('/') ? path : `/${path}`)}`;

const ogLocale: Record<Locale, string> = { zh: 'zh_TW' };

type MetaInput = {
  title: string;
  description: string;
  /** Path without the language prefix, for example `/tours/some-tour`. */
  path: string;
  lang?: Locale;
  /** Language whose address is the canonical one. Pages that only stand in for another language's text point there. */
  canonicalLang?: Locale;
  image?: ImageId;
  /** A scraped picture; wins over `image`. */
  picture?: ImageRef | null;
  type?: 'website' | 'article';
  /** Keep the title exactly as given instead of adding the site name. */
  absoluteTitle?: boolean;
  /** Keep the page out of search results (site search, previews). */
  noindex?: boolean;
  /** The main address the editor named in the CMS (`/en/...` or a full address of this site); wins over the page's own address. */
  canonicalOverride?: string | null;
};

/** The search-engine settings an editor can change on a page or tour in the CMS, ready to spread into `buildMetadata`. */
export const editorSeo = (record: { noindex: boolean; canonical: string | null }) => ({
  noindex: record.noindex,
  canonicalOverride: record.canonical,
});

export function buildMetadata({
  title,
  description,
  path,
  lang = defaultLocale,
  canonicalLang,
  image = 'hero-istanbul',
  picture: scraped,
  type = 'website',
  absoluteTitle = false,
  noindex = false,
  canonicalOverride,
}: MetaInput): Metadata {
  const picture = scraped ?? img(image);
  const full = localePath(canonicalLang ?? lang, path);
  const canonical = canonicalOverride ? (canonicalOverride.endsWith('/') ? canonicalOverride : `${canonicalOverride}/`) : full;
  const canonicalUrl = canonical.startsWith('http') ? canonical : absoluteUrl(canonical);
  const isHome = path === '/';
  const fullTitle = isHome || absoluteTitle ? title : `${title} | ${site.name}`;
  return {
    title: isHome || absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical,
      // One language: the page names itself for its language and as the default (`hreflang`).
      languages: { [htmlLang[lang]]: canonicalUrl, 'x-default': canonicalUrl },
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type,
      siteName: site.name,
      locale: ogLocale[lang],
      title: fullTitle,
      description,
      url: absoluteUrl(full),
      images: [{ url: absoluteUrl(picture.src), width: picture.width, height: picture.height, alt: picture.alt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [absoluteUrl(picture.src)],
    },
  };
}

/** `generateMetadata` for a static page: reads the language from the route and builds the metadata for it. */
export const localizedMetadata =
  (input: Omit<MetaInput, 'lang'>) =>
  async ({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> => {
    const { lang } = await params;
    return buildMetadata({ ...input, lang: hasLocale(lang) ? lang : defaultLocale });
  };

const organizationRef = { '@id': `${site.url}/#organization` };
const websiteId = (lang: Locale) => `${site.url}/${lang}/#website`;

export const travelAgencyJsonLd = (s: SiteSettings) => ({
  '@context': 'https://schema.org',
  // `TravelAgency` is a kind of `Organization`; naming both lets checkers that only look for `Organization` (Ahrefs) find it.
  '@type': ['TravelAgency', 'Organization'],
  '@id': `${site.url}/#organization`,
  name: site.name,
  legalName: site.legalName,
  url: site.url,
  logo: absoluteUrl('/images/logo.png'),
  image: absoluteUrl(img('hero-istanbul').src),
  description: `${s.founded} 年創立的土耳其合法旅行社，持有土耳其旅行社協會（TÜRSAB）執照（執照號碼 ${s.licenseNo}），提供土耳其、希臘、埃及與約旦的專屬包團、小團與多國旅遊行程。`,
  foundingDate: String(s.founded),
  telephone: s.phone,
  ...(s.email ? { email: s.email } : {}),
  address: {
    '@type': 'PostalAddress',
    streetAddress: `${s.address.street}, ${s.address.district}`,
    addressLocality: s.address.city,
    postalCode: s.address.postalCode,
    addressCountry: 'TR',
  },
  areaServed: ['Turkey', 'Greece', 'Egypt', 'Jordan'],
  sameAs: [
    s.social.facebook,
    s.social.linkedin,
    s.social.instagram,
    s.social.x,
    s.social.youtube,
    s.tripadvisorUrl,
    ...s.otherLinks.map((l) => l.url),
  ].filter(Boolean),
});

export const websiteJsonLd = (lang: Locale) => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': websiteId(lang),
  url: absoluteUrl(`/${lang}/`),
  name: site.name,
  inLanguage: htmlLang[lang],
  publisher: organizationRef,
});

export const webPageJsonLd = (lang: Locale, name: string, path: string, type = 'WebPage', description?: string) => ({
  '@context': 'https://schema.org',
  '@type': type,
  name,
  url: absoluteUrl(localePath(lang, path)),
  inLanguage: htmlLang[lang],
  ...(description ? { description } : {}),
  isPartOf: { '@id': websiteId(lang) },
  about: organizationRef,
});

export const breadcrumbJsonLd = (lang: Locale, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    item: absoluteUrl(localePath(lang, item.path)),
  })),
});

export const itemListJsonLd = (lang: Locale, name: string, items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name,
  numberOfItems: items.length,
  itemListElement: items.map((item, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: item.name,
    url: absoluteUrl(localePath(lang, item.path)),
  })),
});

export const collectionPageJsonLd = (lang: Locale, name: string, path: string, description: string) =>
  webPageJsonLd(lang, name, path, 'CollectionPage', description);

type TripInput = {
  lang: Locale;
  name: string;
  description: string;
  path: string;
  /** Absolute or site-relative address of the main picture. */
  imageUrl: string;
  /** Starting prices the client entered (D40); each one becomes its own Offer. */
  priceEUR: number | null;
  priceUSD: number | null;
  stops: string[];
};

export const touristTripJsonLd = ({ lang, name, description, path, imageUrl, priceEUR, priceUSD, stops }: TripInput) => {
  const url = absoluteUrl(localePath(lang, path));
  const offers = (
    [
      ['EUR', priceEUR],
      ['USD', priceUSD],
    ] as const
  )
    .filter((entry): entry is readonly ['EUR' | 'USD', number] => entry[1] !== null)
    .map(([currency, price]) => ({
      '@type': 'Offer',
      url,
      priceCurrency: currency,
      price: String(price),
      description: '起價為每人費用，實際價格依出發日期、飯店與團體人數而定。',
      availability: 'https://schema.org/InStock',
      seller: organizationRef,
    }));
  return {
    '@context': 'https://schema.org',
    // A trip with a price is also a `Product` (Google's product snippets and Ahrefs' AI Discoverability check look for it); the price
    // is printed on the page, as Google requires. Without a price the page stays a plain `TouristTrip`, since a `Product` with no
    // offer, rating or review only draws warnings.
    '@type': offers.length === 0 ? 'TouristTrip' : ['TouristTrip', 'Product'],
    name,
    description,
    url,
    // No `inLanguage` here: `TouristTrip` does not define it (schema.org validation error); the `WebPage` of the same page carries it.
    image: absoluteUrl(imageUrl),
    touristType: 'Cultural tourism',
    provider: organizationRef,
    itinerary: {
      '@type': 'ItemList',
      numberOfItems: stops.length,
      itemListElement: stops.map((stop, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: { '@type': 'Place', name: stop },
      })),
    },
    // Google's merchant listing report rejects a reference to the company node here: `brand` is written out as a typed `Brand`.
    ...(offers.length === 0 ? {} : { brand: { '@type': 'Brand', name: site.name }, offers }),
  };
};

export const faqJsonLd = (items: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
});

/** The address that identifies a person in the structured data: the author page plus `#person`, so a post and the page agree. */
const personId = (lang: Locale, path: string) => `${absoluteUrl(localePath(lang, path))}#person`;

type AuthorInput = { lang: Locale; name: string; description: string; path: string; imageUrl: string | null };

/** The author's own page: a `ProfilePage` whose main entity is the `Person` the blog posts point at (docs/project-plan.md P8.1). */
export const authorJsonLd = ({ lang, name, description, path, imageUrl }: AuthorInput) => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  name,
  url: absoluteUrl(localePath(lang, path)),
  inLanguage: htmlLang[lang],
  isPartOf: { '@id': websiteId(lang) },
  mainEntity: {
    '@type': 'Person',
    '@id': personId(lang, path),
    name,
    url: absoluteUrl(localePath(lang, path)),
    ...(description ? { description } : {}),
    ...(imageUrl ? { image: absoluteUrl(imageUrl) } : {}),
    worksFor: organizationRef,
  },
});

type ArticleInput = {
  lang: Locale;
  title: string;
  description: string;
  path: string;
  imageUrl: string;
  /** When the post was last checked (a full date or a month); no publication date is claimed because the old site gave none. */
  modified: string | null;
  /** The editor's chosen author; without one the company is the author, as on the old site. */
  author?: { name: string; path: string } | null;
};

export const blogPostingJsonLd = ({ lang, title, description, path, imageUrl, modified, author }: ArticleInput) => {
  const url = absoluteUrl(localePath(lang, path));
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    url,
    image: absoluteUrl(imageUrl),
    ...(modified ? { dateModified: modified } : {}),
    inLanguage: htmlLang[lang],
    author: author
      ? { '@type': 'Person', '@id': personId(lang, author.path), name: author.name, url: absoluteUrl(localePath(lang, author.path)) }
      : organizationRef,
    publisher: organizationRef,
    mainEntityOfPage: url,
  };
};
