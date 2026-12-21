"use client"
import type { MouseEvent } from "react"
import { LandingNav } from "@/components/landing/landing-nav"
import { landingFontVars } from "@/components/landing/fonts"
import { AppShell } from "@astryxdesign/core/AppShell"
import { scrollToHash } from "@/lib/landing/smooth-scroll"
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_CONTACT_HEADING,
  PRIVACY_INTRO,
  PRIVACY_LAST_UPDATED,
  PRIVACY_SECTIONS,
  PRIVACY_SHORT_VERSION,
} from "@/lib/data/privacy-content"
import "@/components/landing/landing.css"

/** Landing page type: Figtree body at its 17px size; the title uses the landing heading style. */
const BODY = "m-0 text-lg leading-[1.55] text-lp-ink"
const H2 = "text-2xl font-serif mb-3 scroll-mt-24"

const QUESTIONS = [
  ...PRIVACY_SECTIONS.map((s) => ({ id: s.id, heading: s.heading })),
  { id: "contact", heading: PRIVACY_CONTACT_HEADING },
]

/** Eased scroll to the answer (falls back to the normal jump if JS can't find it). */
function onQuestionClick(e: MouseEvent<HTMLAnchorElement>) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
  if (scrollToHash(e.currentTarget.hash)) e.preventDefault()
}

export default function PrivacyPage() {
  return (
    <AppShell topNav={<LandingNav />} mobileNav={false} contentPadding={0} height="auto" variant="surface">
      <main className={`landing ${landingFontVars} min-h-full`}>
        <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
          <header className="mb-10">
            <h1 className="lp-h1 !mb-4">Privacy Policy</h1>
            <p className={BODY}>Last updated {PRIVACY_LAST_UPDATED}</p>
            <p className={`${BODY} mt-6`}>{PRIVACY_INTRO}</p>
          </header>

          <nav aria-label="Questions this policy answers" className="mb-12">
            <ul className="space-y-3">
              {QUESTIONS.map((q) => (
                <li key={q.id}>
                  <a
                    href={`#${q.id}`}
                    onClick={onQuestionClick}
                    className="text-lg font-semibold text-lp-ink no-underline hover:underline"
                  >
                    {q.heading}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="short-version" className="bg-lp-white rounded-xl p-6 mb-12 sm:p-8">
            <h2 id="short-version" className={H2}>
              The short version
            </h2>
            <ul className={`${BODY} list-disc space-y-2 pl-5`}>
              {PRIVACY_SHORT_VERSION.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>

          {PRIVACY_SECTIONS.map((section) => (
            <section key={section.id} aria-labelledby={section.id} className="mb-10">
              <h2 id={section.id} className={H2}>
                {section.heading}
              </h2>
              <div className="space-y-3">
                {section.paragraphs.map((p) => (
                  <p key={p} className={BODY}>
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className={`${BODY} list-disc space-y-2 pl-5`}>
                    {section.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {section.after?.map((p) => (
                  <p key={p} className={BODY}>
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}

          <section aria-labelledby="contact" className="mb-4">
            <h2 id="contact" className={H2}>
              {PRIVACY_CONTACT_HEADING}
            </h2>
            <p className={BODY}>
              Questions, or want your information deleted? Email us at{" "}
              <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`} className="underline">
                {PRIVACY_CONTACT_EMAIL}
              </a>
              .
            </p>
          </section>
        </div>
      </main>
    </AppShell>
  )
}
