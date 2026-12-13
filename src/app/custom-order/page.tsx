import { CustomOrderPage, customOrderMetadata } from "./CustomOrderPage";

export const metadata = customOrderMetadata("en");

export default function Page() {
  return <CustomOrderPage locale="en" />;
}
