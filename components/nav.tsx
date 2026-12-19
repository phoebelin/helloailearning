"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { TopNav, TopNavHeading, TopNavItem } from "@astryxdesign/core/TopNav"
import { Button } from "@/components/ui/button"
import { useWaitlist } from "@/lib/context/waitlist-context"

interface NavProps {
  /**
   * public (default): wordmark + "Join the waitlist" only, for pages anyone can
   * reach (privacy, login). app: adds links into the product (Courses,
   * Projects). Only use it on pages behind the preview gate (middleware.ts),
   * so public pages never link into the product.
   */
  variant?: "public" | "app"
}

export function Nav({ variant = "public" }: NavProps) {
  const pathname = usePathname()
  const router = useRouter()
  const { openWaitlist } = useWaitlist()

  const handleJoinWaitlist = () => {
    if (pathname === '/') {
      // Hero is already mounted on this page — just signal it to open.
      openWaitlist()
    } else {
      // Navigate home, then app/page.tsx's mount effect reads this flag and
      // calls openWaitlist() once Hero is mounted.
      router.push('/?openWaitlist=1')
    }
  }

  return (
    <TopNav
      label="Main"
      className="px-6"
      heading={<TopNavHeading heading="AI Learning for Kids" headingHref="/" as={Link} />}
      centerContent={
        variant === "app" ? (
          <>
            <TopNavItem label="Courses" href="/courses" as={Link} isSelected={pathname === '/courses'} />
            <TopNavItem label="Projects" href="/projects" as={Link} isSelected={pathname === '/projects'} />
          </>
        ) : undefined
      }
      endContent={
        <Button size="sm" className="rounded-full" onClick={handleJoinWaitlist}>
          Join the waitlist
        </Button>
      }
    />
  )
}
