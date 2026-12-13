import { PricingPage, pricingMetadata } from "@/app/pricing/PricingPage";

export const metadata = pricingMetadata("hi");

export default function Page() {
  return <PricingPage locale="hi" />;
}
