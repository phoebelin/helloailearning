import type { Metadata } from 'next';
import { PricingPage } from '@/components/landing/pricing-page';

export const metadata: Metadata = {
  title: 'Pricing | AI Learning for Kids',
  description: 'Plans for families and schools.',
};

export default function Page() {
  return <PricingPage />;
}
