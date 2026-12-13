import { ContactPage, contactMetadata } from "@/app/contact/ContactPage";

export const metadata = contactMetadata("hi");

export default function Page() {
  return <ContactPage locale="hi" />;
}
