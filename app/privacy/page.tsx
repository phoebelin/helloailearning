"use client"
import { Nav } from "@/components/nav"
import { AppShell } from "@astryxdesign/core/AppShell"
import {
  PRIVACY_CONTACT_EMAIL,
  PRIVACY_INTRO,
  PRIVACY_LAST_UPDATED,
  PRIVACY_SECTIONS,
  PRIVACY_SHORT_VERSION,
} from "@/lib/data/privacy-content"

export default function PrivacyPage() {
  return (
    <AppShell topNav={<Nav />} contentPadding={0} height="auto">
      <main className="mx-auto max-w-3xl px-4 py-16 sm:py-20">
        <header className="mb-10">
          <h1 className="text-4xl font-serif mb-3 sm:text-5xl">Privacy Policy</h1>
          <p className="text-sm text-fg-muted">Last updated {PRIVACY_LAST_UPDATED}</p>
          <p className="mt-6 text-lg text-fg-muted">{PRIVACY_INTRO}</p>
        </header>

        <section aria-labelledby="short-version" className="bg-fill rounded-xl p-6 mb-12 sm:p-8">
          <h2 id="short-version" className="text-2xl font-serif mb-4">
            The short version
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-fg">
            {PRIVACY_SHORT_VERSION.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {PRIVACY_SECTIONS.map((section) => (
          <section key={section.id} aria-labelledby={section.id} className="mb-10">
            <h2 id={section.id} className="text-2xl font-serif mb-3">
              {section.heading}
            </h2>
            <div className="space-y-3 text-fg-muted">
              {section.paragraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
              {section.bullets && (
                <ul className="list-disc space-y-2 pl-5">
                  {section.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}

        <section aria-labelledby="contact" className="mb-4">
          <h2 id="contact" className="text-2xl font-serif mb-3">
            Contact us
          </h2>
          <p className="text-fg-muted">
            Questions, or want your information deleted? Email us at{" "}
            <a href={`mailto:${PRIVACY_CONTACT_EMAIL}`} className="underline text-fg">
              {PRIVACY_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </main>
    </AppShell>
  )
}
