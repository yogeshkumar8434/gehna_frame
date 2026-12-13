import { PrivacyPage, privacyMetadata } from "@/app/privacy/PrivacyPage";

export const metadata = privacyMetadata("hi");

export default function Page() {
  return <PrivacyPage locale="hi" />;
}
