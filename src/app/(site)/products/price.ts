import 'server-only';
import type { Product } from '../../lib/catalog';
import { formatMoney, getPrice } from '../../lib/stripe';

export interface PriceText {
  /** e.g. "$5" */
  minimum: string | null;
  /** e.g. "$20" */
  suggested: string | null;
  taxIncluded: boolean;
}

/** The pay-what-you-want price as display text, or null when Stripe isn't available. */
export async function getPriceText(product: Product): Promise<PriceText | null> {
  if (!product.stripeLookupKey) return null;
  const price = await getPrice(product.stripeLookupKey);
  if (!price) return null;
  return {
    minimum: price.minimum != null ? formatMoney(price.minimum, price.currency) : null,
    suggested: price.preset != null ? formatMoney(price.preset, price.currency) : null,
    taxIncluded: price.taxInclusive,
  };
}

/** "$5 minimum, $20 suggested, tax included" (whichever parts are known). */
export function describePrice(text: PriceText): string {
  return [
    text.minimum && `${text.minimum} minimum`,
    text.suggested && `${text.suggested} suggested`,
    text.taxIncluded && 'tax included',
  ]
    .filter(Boolean)
    .join(', ');
}
