import { CustomOrderPage, customOrderMetadata } from "@/app/custom-order/CustomOrderPage";

export const metadata = customOrderMetadata("hi");

export default function Page() {
  return <CustomOrderPage locale="hi" />;
}
