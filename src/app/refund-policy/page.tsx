import { RefundPolicyPage, refundPolicyMetadata } from "./RefundPolicyPage";

export const metadata = refundPolicyMetadata("en");

export default function Page() {
  return <RefundPolicyPage locale="en" />;
}
