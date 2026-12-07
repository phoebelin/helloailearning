"use client"
import { Suspense, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AppShell } from "@astryxdesign/core/AppShell"
import { useWaitlist } from "@/lib/context/waitlist-context"
import { landingFontVars } from "@/components/landing/fonts"
import { LandingNav } from "@/components/landing/landing-nav"
import { LandingWaitlistProvider } from "@/components/landing/landing-waitlist"
import { LandingHero } from "@/components/landing/hero"
import { SongLabTryIt } from "@/components/landing/song-lab-try-it"
import { CreateRow } from "@/components/landing/create-demo"
import { LearnRow } from "@/components/landing/zhorai-demo"
import { ShareRow } from "@/components/landing/share-demo"
import { WhyItMatters } from "@/components/landing/why-it-matters"
import { ClosingCta } from "@/components/landing/closing-cta"
import "@/components/landing/landing.css"

/**
 * Nav's "Join the waitlist" button redirects here with ?openWaitlist=1 when
 * clicked from a page that has no waitlist form of its own. Once the hero form
 * has mounted (and is listening for the signal), trigger it and clean the URL.
 * Isolated into its own component because useSearchParams() requires a
 * Suspense boundary for static prerendering — keeping it out of the main
 * page body means the rest of the page stays statically prerenderable.
 */
function WaitlistRedirectListener() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { openWaitlist } = useWaitlist()

  useEffect(() => {
    if (searchParams.get("openWaitlist")) {
      openWaitlist()
      router.replace("/", { scroll: false })
    }
  }, [searchParams, openWaitlist, router])

  return null
}

/** Landing page, "Kitchen Table v4" (PRD 0007). */
export default function Home() {
  return (
    <LandingWaitlistProvider>
      <AppShell topNav={<LandingNav />} mobileNav={false} contentPadding={0} height="auto" variant="surface">
        <Suspense fallback={null}>
          <WaitlistRedirectListener />
        </Suspense>
        <div className={`landing ${landingFontVars}`}>
          <LandingHero />
          <SongLabTryIt />
          <section id="features" className="mx-auto flex max-w-[1200px] scroll-mt-20 flex-col gap-24 px-4 pb-16 pt-6 sm:px-6 lg:gap-[120px]">
            <CreateRow />
            <LearnRow />
            <ShareRow />
          </section>
          <WhyItMatters />
          <ClosingCta />
        </div>
      </AppShell>
    </LandingWaitlistProvider>
  )
}
