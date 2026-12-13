import { JewelleryTypePage, jewelleryTypeMetadata, jewelleryTypeParams } from "@/app/ai-jewellery-photoshoot/JewelleryTypePage";

export function generateStaticParams() {
  return jewelleryTypeParams();
}

export async function generateMetadata({ params }: PageProps<"/hi/ai-jewellery-photoshoot/[type]">) {
  return jewelleryTypeMetadata((await params).type, "hi");
}

export default async function Page({ params }: PageProps<"/hi/ai-jewellery-photoshoot/[type]">) {
  return <JewelleryTypePage slug={(await params).type} locale="hi" />;
}
