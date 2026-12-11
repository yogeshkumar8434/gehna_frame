import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create a photo",
  description: "Upload a jewellery photo and generate a photorealistic, jewellery-focused model image.",
  robots: { index: false },
};

export default function CreateLayout({ children }: LayoutProps<"/create">) {
  return children;
}
