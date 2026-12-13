import { JewelleryTypePage, jewelleryTypeMetadata, jewelleryTypeParams } from "../JewelleryTypePage";

export function generateStaticParams() {
  return jewelleryTypeParams();
}

export async function generateMetadata({ params }: PageProps<"/ai-jewellery-photoshoot/[type]">) {
  return jewelleryTypeMetadata((await params).type, "en");
}

export default async function Page({ params }: PageProps<"/ai-jewellery-photoshoot/[type]">) {
  return <JewelleryTypePage slug={(await params).type} locale="en" />;
}
