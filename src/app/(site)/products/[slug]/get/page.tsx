import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct } from '../../../../lib/catalog';
import { describePrice, getPriceText } from '../../price';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ checkout?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product?.stripeLookupKey) return {};
  return { title: `get ${product.name} · the patch`, robots: { index: false } };
}

const messages: Record<string, string> = {
  error: 'checkout didn’t start. try again in a minute, or email kev@thecollabagepatch.com.',
  unavailable: 'card payments aren’t working on our end right now. sorry. try again later.',
};

/**
 * The choice between the product page and the downloads: pay what you want
 * (Stripe, then /thanks with the downloads), or say you can't right now
 * (/download). The downloads are free either way; this is just the moment we
 * ask.
 */
export default async function GetPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { checkout } = await searchParams;
  const product = getProduct(slug);
  if (!product) notFound();
  if (!product.stripeLookupKey) redirect(`/products/${product.slug}`);
  const price = await getPriceText(product);

  return (
    <div className="pb-16">
      <Link href={`/products/${product.slug}`} className="label hover:text-paper">
        ← {product.name}
      </Link>
      <h1 className="loud mt-4 text-5xl sm:text-6xl">get {product.name}</h1>
      <p className="mt-3 max-w-prose text-lg text-paper/90">
        {product.name} is open source, and it&apos;s made by a very small team. paying for it is how the models, the
        servers and the next version keep happening.
      </p>

      {checkout && messages[checkout] && (
        <p role="alert" className="sketch sketch-quiet mt-6 max-w-prose px-4 py-3 text-sm text-paper/90">
          {messages[checkout]}
        </p>
      )}

      <div className="mt-10 grid items-stretch gap-6 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section aria-labelledby="pay" className="card sketch-red flex flex-col">
          <h2 id="pay" className="loud text-4xl">pay what you want</h2>
          <p className="mt-3 text-paper/90">
            {price ? `${describePrice(price)}. ` : ''}you pick the amount at checkout, stripe handles the payment and the
            receipt, and the downloads are right there when you&apos;re done.
          </p>
          <p className="mt-2 hidden text-sm text-ash [@media(pointer:coarse)]:block">
            on your phone? pay now and grab the download on your computer later.
          </p>
          <form action={`/api/checkout/${product.slug}`} method="post" className="mt-auto pt-6">
            <button type="submit" disabled={!price} className="btn">
              {price ? (price.minimum ? `pay ${price.minimum} or more` : 'pay what you want') : 'checkout unavailable'}
            </button>
          </form>
        </section>

        <section aria-labelledby="cant" className="card sketch-quiet flex flex-col">
          <h2 id="cant" className="loud text-3xl text-paper/80">not right now?</h2>
          <p className="mt-3 text-ash">
            totally fair. it&apos;s open source, so it&apos;s yours either way. we&apos;ll be fine. probably.
          </p>
          <div className="mt-auto pt-6">
            <Link href={`/products/${product.slug}/download`} className="btn-line btn-sm">
              {!price?.minimum || price.minimum === '$5'
                ? 'i can’t afford five bucks right now'
                : `i can’t afford ${price.minimum} right now`}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
