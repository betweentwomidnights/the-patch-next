import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'gary4beatbox terms · the patch',
  description: 'the terms of service for the gary4beatbox app.',
};

// Linked from the app's Google Play listing. Keep this true to what the app
// does: if it starts collecting, charging for, or sending anything new,
// update this page (and /privacy-policy.html) in the same change.
const UPDATED = 'december 8, 2026';
const ext = { target: '_blank', rel: 'noopener noreferrer' } as const;

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="loud mt-10 text-3xl">{children}</h2>;
}

export default function Gary4beatboxTermsPage() {
  return (
    <article className="max-w-prose leading-relaxed">
      <Link href="/terms" className="label hover:text-paper">
        ← terms
      </Link>
      <h1 className="loud mt-4 text-5xl sm:text-6xl">gary4beatbox terms</h1>
      <p className="label mt-3">last updated {UPDATED}</p>

      <p className="mt-6">
        these are the terms of service for gary4beatbox, the mobile app made by the collabage patch, inc. by installing
        or using the app, you agree to them. they&apos;re short on purpose.
      </p>

      <H>what the app does</H>
      <p className="mt-4">
        gary4beatbox records or imports your audio and turns it into music with ai models. some of that happens on your
        phone (like splitting a track into stems), and some of it happens on our remote backend, which runs the
        generation models and sends the results back to you. the app is free to download and free to use.
      </p>

      <H>your audio and what you make</H>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>
          only record or import audio you have the right to use. you&apos;re responsible for what you put in and for how
          you use what comes out.
        </li>
        <li>
          the audio you send to the backend is used to make your result and nothing else. we don&apos;t keep your input
          audio or outputs, and we don&apos;t train models on them.
        </li>
        <li>
          we don&apos;t claim any ownership of what you make. but the ai models behind the app come from other projects,
          and their weights have their own licenses, some of which don&apos;t allow commercial use. check a model&apos;s
          license before you release or sell what it made.
        </li>
        <li>
          never treat a single ai output as a finished product. we believe the human work you put in (your input audio,
          editing, arranging) is what makes it yours, and copyright law so far seems to point the same way.
        </li>
      </ul>

      <H>the backend</H>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>
          our backend is best effort. sometimes it&apos;s down, busy, or slow, and generations can fail. we may change
          which models are available, add limits, or switch things off when we need to.
        </li>
        <li>
          use it through the app the way it&apos;s meant to be used. don&apos;t flood it with automated requests, try to
          break into it, or use it to make anything illegal, hateful, or that infringes someone else&apos;s rights. we
          can block access if someone does.
        </li>
        <li>
          the app lets you point it at a different server in settings. if you do, that server isn&apos;t ours, and these
          terms don&apos;t cover what it does with your audio.
        </li>
      </ul>

      <H>ads, points and google sign-in</H>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>
          the app shows ads from google admob to help pay for the backend. you can turn them off in settings, for free.
        </li>
        <li>
          watching some ads earns points or an ad-free stretch. points have no cash value: you can&apos;t buy, sell,
          trade or cash them out, and we may change how they work or reset them.
        </li>
        <li>
          signing in with google is optional and only used to keep your points in sync between devices. what that
          involves is in the{' '}
          <a href="/privacy-policy.html" className="link">
            gary4beatbox privacy policy
          </a>
          .
        </li>
      </ul>

      <H>the app itself</H>
      <ul className="mt-4 list-disc space-y-2 pl-5">
        <li>
          gary4beatbox and its name, look and artwork belong to the collabage patch, inc. don&apos;t copy, resell or
          redistribute the app.
        </li>
        <li>
          you got the app through google play or the app store, so their terms apply to the download and to updates as
          well.
        </li>
        <li>
          the app is provided as-is, without warranty. we work hard on it, but we can&apos;t promise it&apos;ll be
          bug-free, always available, or right for what you need, and to the extent the law allows, we aren&apos;t liable
          for losses that come from using it, including lost recordings. keep copies of anything you care about.
        </li>
        <li>we may update the app, change features, or stop offering it.</li>
      </ul>

      <H>contact and changes</H>
      <p className="mt-4">
        questions about any of this:{' '}
        <a href="mailto:kev@thecollabagepatch.com" className="link">
          kev@thecollabagepatch.com
        </a>
        , or come say hi in{' '}
        <a href="https://discord.gg/VECkyXEnAd" {...ext} className="link">
          our discord
        </a>
        . if these terms change, we&apos;ll update this page and the date at the top. if you keep using the app after
        that, you&apos;re agreeing to the new version. see also the{' '}
        <a href="/privacy-policy.html" className="link">
          gary4beatbox privacy policy
        </a>
        .
      </p>
    </article>
  );
}
