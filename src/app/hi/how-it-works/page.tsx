import { HowItWorksPage, howItWorksMetadata } from "@/app/how-it-works/HowItWorksPage";

export const metadata = howItWorksMetadata("hi");

export default function Page() {
  return <HowItWorksPage locale="hi" />;
}
