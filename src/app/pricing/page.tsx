import { PricingPage, pricingMetadata } from "./PricingPage";

export const metadata = pricingMetadata("en");

export default function Page() {
  return <PricingPage locale="en" />;
}
