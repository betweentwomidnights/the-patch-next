import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getProduct } from '../../../../lib/catalog';
import { SPONSORS_URL } from '../../../../lib/links';
import Downloads from '../../Downloads';
import BackendStatus from '../../../../components/BackendStatus';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = getProduct((await params).slug);
  if (!product?.stripeLookupKey) return {};
  return { title: `download ${product.name} · the patch`, robots: { index: false } };
}

/**
 * Where "i can't afford it right now" leads: the downloads, with one more
 * (friendly) nudge on top. Free products keep their downloads on their own page.
 */
export default async function DownloadPage({ params }: Props) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();
  if (!product.stripeLookupKey) redirect(`/products/${product.slug}`);

  return (
    <div className="pb-16">
      <Link href={`/products/${product.slug}`} className="label hover:text-paper">
        ← {product.name}
      </Link>
      <h1 className="loud mt-4 text-5xl sm:text-6xl">here&apos;s {product.name}</h1>

      <section aria-label="support the patch" className="card sketch-red mt-8 max-w-2xl">
        <p className="text-lg leading-snug text-paper">
          if {product.name} earns a spot in your sessions, and it turns out you&apos;re secretly rich, plz consider
          sponsoring us on github.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <a href={SPONSORS_URL} target="_blank" rel="noopener noreferrer" className="btn">
            ♥ sponsor on github
          </a>
          <Link href={`/products/${product.slug}/get`} className="link text-sm">
            or come back and pay what you want
          </Link>
        </div>
      </section>

      <div className="mt-10 grid items-start gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section aria-labelledby="download" className="min-w-0">
          <h2 id="download" className="loud text-3xl">
            download
          </h2>
          <p className="mb-5 mt-1 text-sm text-ash">the latest releases, straight from github.</p>
          {product.warning && (
            <p className="sketch sketch-quiet mb-5 px-4 py-3 text-sm leading-relaxed text-paper/90">
              <span className="label mb-1 block text-patch">heads up</span>
              {product.warning}
            </p>
          )}
          <Downloads product={product} path={`/products/${product.slug}/download`} />
        </section>

        <aside className="min-w-0 space-y-8">
          {product.slug === 'gary4juce' && <BackendStatus />}
          {product.related?.map((r) => {
            const other = getProduct(r.slug);
            if (!other) return null;
            return (
              <p key={r.slug} className="text-sm text-ash">
                <Link href={`/products/${other.slug}`} className="link font-bold text-paper">
                  {other.name}
                </Link>{' '}
                — {r.why}
              </p>
            );
          })}
        </aside>
      </div>
    </div>
  );
}
