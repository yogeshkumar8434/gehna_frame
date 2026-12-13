import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container } from "@/components/landing/primitives";
import { BLOG_POSTS } from "@/content/blog";
import { showcasePairs } from "@/content/media";
import { site } from "@/content/site";

const TITLE = "Jewellery Photography Guides and Tips";
const DESCRIPTION =
  "Practical guides for jewellers: photographing jewellery with a phone, creating AI jewellery photos, and preparing images for Instagram, WhatsApp and online stores.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/blog", languages: { "en-IN": "/blog", "x-default": "/blog" } },
  openGraph: { type: "website", siteName: site.name, title: `${TITLE} | ${site.name}`, description: DESCRIPTION, url: `${site.url}/blog`, locale: "en_IN" },
};

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });

export default function BlogIndexPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${site.name} guides`,
    url: `${site.url}/blog`,
    inLanguage: "en-IN",
    publisher: { "@id": `${site.url}/#organization` },
    blogPost: BLOG_POSTS.map((post) => ({
      "@type": "BlogPosting",
      headline: post.h1,
      url: `${site.url}/blog/${post.slug}`,
      datePublished: post.published,
      dateModified: post.updated,
    })),
  };

  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container>
          <p className="eyebrow flex items-center gap-3 text-champagne-deep">
            <span aria-hidden className="h-px w-8 bg-champagne" />
            Guides
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-display-md font-medium">{TITLE}</h1>
          <p className="mt-5 max-w-2xl text-[1.05rem] leading-relaxed text-ink-muted">{DESCRIPTION}</p>

          <ul className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {BLOG_POSTS.map((post) => {
              const image = showcasePairs[post.heroPair].after;
              return (
                <li key={post.slug}>
                  <article className="group">
                    <NextLink href={`/blog/${post.slug}`} className="block">
                      <Image
                        src={image.src}
                        alt={image.alt}
                        sizes="(min-width: 1024px) 28rem, (min-width: 640px) 46vw, 92vw"
                        className="aspect-[4/5] w-full rounded-xs object-cover transition-opacity group-hover:opacity-90"
                      />
                      <h2 className="mt-5 font-display text-2xl leading-snug text-obsidian group-hover:underline">{post.h1}</h2>
                    </NextLink>
                    <p className="mt-3 leading-relaxed text-ink-muted">{post.description}</p>
                    <p className="mt-3 text-sm text-ink-muted">
                      <time dateTime={post.updated}>{dateFormat.format(new Date(`${post.updated}T00:00:00+05:30`))}</time> · {post.readingMinutes} min read
                    </p>
                  </article>
                </li>
              );
            })}
          </ul>
        </Container>
      </main>
      <Footer locale="en" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}
