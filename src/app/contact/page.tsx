import { ContactPage, contactMetadata } from "./ContactPage";

export const metadata = contactMetadata("en");

export default function Page() {
  return <ContactPage locale="en" />;
}
