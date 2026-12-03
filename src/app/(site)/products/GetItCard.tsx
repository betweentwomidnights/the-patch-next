import Link from 'next/link';
import type { Product } from '../../lib/catalog';
import { getPriceText } from './price';

/**
 * On a paid product's page, the one way in: a button to the choice screen
 * (/products/<slug>/get), where you either pay or say you can't right now.
 * The downloads live behind that choice, not on this page.
 */
export default async function GetItCard({ product }: { product: Product }) {
  const price = await getPriceText(product);
  return (
    <div className="card sketch-red">
      <h2 className="loud text-3xl">get {product.name}</h2>
      <p className="mt-2 text-sm text-paper/90">
        {price?.minimum ? `pay what you want, from ${price.minimum}` : 'pay what you want'}
        {price?.suggested ? ` (${price.suggested} suggested)` : ''}. it&apos;s how this whole thing keeps going.
      </p>
      <div className="mt-5">
        <Link href={`/products/${product.slug}/get`} className="btn">
          pay what you want
        </Link>
      </div>
    </div>
  );
}
