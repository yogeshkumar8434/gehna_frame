import { RefundPolicyPage, refundPolicyMetadata } from "@/app/refund-policy/RefundPolicyPage";

export const metadata = refundPolicyMetadata("hi");

export default function Page() {
  return <RefundPolicyPage locale="hi" />;
}
