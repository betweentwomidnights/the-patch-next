import Image from 'next/image';
import { AudioLines, CircleDot, Download, FolderClosed, Grid2X2, Pencil, Plus, Waves } from 'lucide-react';
import { newsDate, type NewsComparison, type NewsDiagram, type NewsKit, type NewsTour, type NewsVideo } from '../../lib/news';

function inlineLinks(line: string) {
  return line.split(/(\[[^\]\n]+\]\(https:\/\/github\.com\/[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+[^\s()]*\))/g)
    .map((part, index) => {
      const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
      return index % 2 && link ? <a key={index} href={link[2]} className="link">{link[1]}</a> : part;
    });
}

function ProjectDiagram({ diagram }: { diagram: NewsDiagram }) {
  return (
    <figure aria-label={diagram.title} className="mt-7 max-w-prose border-t border-paper/20 pt-5">
      <p className="loud text-3xl">{diagram.title}</p>
      <ol className="mx-auto mt-4 max-w-md">
        {diagram.steps.map((step, index) => (
          <li key={step.label + index}>
            {index > 0 && <div aria-hidden="true" className="mx-auto h-3 w-px bg-paper/30" />}
            <div className="rounded-sm border border-paper/20 bg-ink/50 px-3 py-2 text-center">
              <a href={step.url} className="loud text-2xl text-paper hover:text-patch">{step.label}</a>
              <p className="mt-1 text-sm text-ash">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      <figcaption className="mt-4 text-sm text-ash">{diagram.caption}</figcaption>
    </figure>
  );
}

const chartNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });

function ComparisonChart({ comparison }: { comparison: NewsComparison }) {
  const [min, max] = comparison.axis;
  const percent = (value: number) => 100 * ((value - min) / (max - min));

  return (
    <figure aria-label={comparison.title} className="mt-7 max-w-prose border-t border-paper/20 pt-5">
      <p className="loud text-3xl">{comparison.title}</p>
      <ul className="mt-4 space-y-4">
        {comparison.rows.map((row, index) => (
          <li key={row.label + index}>
            <p className="mb-2 text-sm text-paper">{row.label}</p>
            {(['before', 'after'] as const).map(stage => {
              const [start, end] = row[stage];
              return (
                <div key={stage} className="mb-1.5 grid grid-cols-[3rem_minmax(0,1fr)_8rem] items-center gap-2 text-xs text-ash">
                  <span>{stage}</span>
                  <span aria-hidden="true" className="relative block h-1 bg-paper/15">
                    <span className={`absolute top-0 h-full min-w-[2px] ${stage === 'before' ? 'bg-paper/70' : 'bg-patch'}`}
                      style={{ left: `${percent(start)}%`, width: `${percent(end) - percent(start)}%`, transform: end === max && start === end ? 'translateX(-100%)' : undefined }} />
                  </span>
                  <span className="text-right text-paper">{chartNumber.format(start)}{start !== end && ` to ${chartNumber.format(end)}`} {comparison.unit}</span>
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      <p aria-hidden="true" className="ml-14 mr-[8.5rem] mt-1 flex justify-between gap-2 text-[0.65rem] text-ash">
        <span>{chartNumber.format(min)}</span><span>{chartNumber.format(max)} {comparison.unit}</span>
      </p>
      <figcaption className="mt-4 text-sm text-ash">
        {comparison.caption} <a className="link" href={comparison.url}>test results</a>
      </figcaption>
    </figure>
  );
}

const tourIcons = {
  pencil: Pencil,
  'audio-lines': AudioLines,
  'circle-dot': CircleDot,
  'grid-2x2': Grid2X2,
  plus: Plus,
  waves: Waves,
  download: Download,
};

function TourGraphic({ tour }: { tour: NewsTour }) {
  return (
    <figure aria-label={tour.title} className="mt-7 max-w-prose border-t border-paper/20 pt-5">
      <p className="loud text-3xl">{tour.title}</p>
      <ol role="list" className="mt-4 grid gap-2 min-[480px]:grid-cols-2">
        {tour.slides.map(({ label, detail, icon }, index) => {
          const Icon = tourIcons[icon];
          return (
            <li key={label + index} className="flex items-start gap-3 rounded-sm border border-paper/20 bg-ink/50 px-3 py-3">
              <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-patch" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-paper">{label}</p>
                <p className="mt-1 text-xs leading-relaxed text-ash">{detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
      {tour.caption && <figcaption className="mt-3 text-sm text-ash">{tour.caption}</figcaption>}
    </figure>
  );
}

function KitGraphic({ kit }: { kit: NewsKit }) {
  return (
    <figure aria-label={kit.title} className="mt-7 max-w-prose border-t border-paper/20 pt-5">
      <p className="loud text-3xl">{kit.title}</p>
      <div className="mt-4 grid gap-3 min-[520px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="rounded-sm border border-paper/20 bg-ink/50 p-3">
          <p className="mb-2 text-sm text-paper">saved pads</p>
          <ol aria-label="sample pads" role="list" className="grid grid-cols-4 gap-1.5">
            {kit.pads.map((pad, index) => (
              <li key={pad + index} className="min-w-0 rounded-sm border border-patch/30 bg-patch/10 p-1.5">
                <span className="label block text-patch">{index + 1}</span>
                <span className="block break-words text-xs text-paper">{pad}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-sm border border-paper/20 bg-ink/50 p-3">
          <p className="mb-2 text-sm text-paper">one-shot library</p>
          <ul aria-label="example sample folders" role="list" className="space-y-1.5">
            {kit.folders.map((folder, index) => (
              <li key={folder + index} className="flex items-center gap-2 text-xs text-ash">
                <FolderClosed aria-hidden="true" className="h-4 w-4 shrink-0 text-paper/70" />
                <span className="min-w-0 break-words">{folder}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <figcaption className="mt-3 text-sm text-ash">{kit.caption}</figcaption>
    </figure>
  );
}

export default function NewsPost({ date, markdown, diagram, comparison, tour, kit, videos }: {
  date: string; markdown: string; diagram?: NewsDiagram; comparison?: NewsComparison; tour?: NewsTour; kit?: NewsKit; videos?: NewsVideo[];
}) {
  // The feed uses plain Markdown paragraphs and inline GitHub links.
  return (
    <>
      <time dateTime={date} className="label">{newsDate(date)}</time>
      <div className="mt-4 max-w-prose space-y-4 text-paper/90">
        {markdown.split(/\r?\n\s*\r?\n/).map((paragraph, index) => (
          <p key={index}>{inlineLinks(paragraph.replace(/\r?\n/g, ' '))}</p>
        ))}
      </div>
      {videos?.map(({ id, title }) => (
        <a key={id} href={`https://www.youtube.com/watch?v=${id}`}
          className="group mt-7 block max-w-md overflow-hidden rounded-sm border border-paper/20 hover:border-patch">
          <Image src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" width={480} height={360} unoptimized
            className="aspect-video w-full object-cover" />
          <span className="block px-3 py-2 text-paper group-hover:text-patch">
            {title} <span className="block text-sm text-ash">watch on youtube</span>
          </span>
        </a>
      ))}
      {diagram && <ProjectDiagram diagram={diagram} />}
      {comparison && <ComparisonChart comparison={comparison} />}
      {kit && <KitGraphic kit={kit} />}
      {tour && <TourGraphic tour={tour} />}
    </>
  );
}
