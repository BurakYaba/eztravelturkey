import type { Locale } from '@/i18n/config';
import type { RelatedPick } from '@/lib/data/types';
import { cn } from '@/lib/utils';
import { TourCard, type TourCardText } from '../tours/TourCard';
import { ComboCard } from './ComboCard';

/**
 * The tours and destination pages an editor chose, as cards in the order chosen: a tour as a tour card, a destination page as the
 * picture-and-title card the combination pages use. Shared by the blog posts and the destination pages.
 */
export function PickCards({ picks, lang, text, className }: { picks: RelatedPick[]; lang: Locale; text: TourCardText; className?: string }) {
  return (
    <ul className={cn('grid gap-6 md:grid-cols-2 lg:grid-cols-3', className)}>
      {picks.map((pick) =>
        pick.type === 'tour' ? (
          <li key={pick.tour.href}>
            <TourCard tour={pick.tour} lang={lang} text={text} className="h-full" />
          </li>
        ) : (
          <li key={pick.page.href}>
            <ComboCard
              combo={{ title: pick.page.title, href: pick.page.href, image: pick.page.image, text: pick.page.cardText, meta: [], price: '' }}
              className="h-full"
            />
          </li>
        ),
      )}
    </ul>
  );
}
