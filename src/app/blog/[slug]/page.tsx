import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { BeforeAfterFigure } from "@/components/blog/BeforeAfterFigure";
import { RichText } from "@/components/blog/RichText";
import { Footer } from "@/components/landing/Footer";
import { Navbar } from "@/components/landing/Navbar";
import { Container, CtaLink } from "@/components/landing/primitives";
import { BLOG_POSTS, findBlogPost } from "@/content/blog";
import type { BlogBlock } from "@/content/blog/types";
import { showcasePairs } from "@/content/media";
import { site } from "@/content/site";
import { trackAttrs } from "@/lib/posthog/events";

export function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const post = findBlogPost((await params).slug);
  if (!post) return {};
  const url = `/blog/${post.slug}`;
  const image = showcasePairs[post.heroPair].after;
  return {
    title: post.title,
    description: post.description,
    // English only for now: no Hindi alternate until a Hindi version exists.
    alternates: { canonical: url, languages: { "en-IN": url, "x-default": url } },
    openGraph: {
      type: "article",
      siteName: site.name,
      title: `${post.title} | ${site.name}`,
      description: post.description,
      url: `${site.url}${url}`,
      locale: "en_IN",
      publishedTime: post.published,
      modifiedTime: post.updated,
      images: [{ url: image.src.src, width: image.src.width, height: image.src.height, alt: image.alt }],
    },
  };
}

const dateFormat = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
const formatDate = (iso: string) => dateFormat.format(new Date(`${iso}T00:00:00+05:30`));

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case "p":
      return (
        <p className="mt-5 leading-[1.8] text-ink">
          <RichText text={block.text} />
        </p>
      );
    case "h2":
      return (
        <h2 id={block.id} className="mt-14 scroll-mt-28 font-display text-[1.9rem] leading-tight text-obsidian">
          {block.text}
        </h2>
      );
    case "h3":
      return <h3 className="mt-8 font-display text-[1.35rem] text-obsidian">{block.text}</h3>;
    case "ul":
    case "ol": {
      const List = block.type;
      return (
        <List className={`mt-5 space-y-2.5 pl-5 leading-[1.75] text-ink ${block.type === "ul" ? "list-disc" : "list-decimal"} marker:text-champagne-deep`}>
          {block.items.map((item) => (
            <li key={item}>
              <RichText text={item} />
            </li>
          ))}
        </List>
      );
    }
    case "tip":
      return (
        <aside className="mt-8 border-l-2 border-champagne bg-white px-6 py-5">
          <p className="eyebrow text-champagne-deep">{block.title}</p>
          <p className="mt-2 leading-relaxed text-ink">
            <RichText text={block.text} />
          </p>
        </aside>
      );
    case "beforeAfter":
      return <BeforeAfterFigure pair={block.pair} caption={block.caption} />;
    case "table": {
      const [head, ...rows] = block.rows;
      return (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr>
                {head.map((cell) => (
                  <th key={cell} scope="col" className="border-b border-obsidian/20 px-3 py-2 font-semibold text-obsidian">
                    {cell}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r} className="border-b border-obsidian/10">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2 align-top text-ink">
                      <RichText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "cta":
      return (
        <div className="mt-10 flex flex-col gap-4 border border-obsidian/10 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md leading-relaxed text-ink">{block.text}</p>
          <CtaLink href={block.href} size="md" {...trackAttrs("cta_clicked", { cta: "blog", location: "blog-inline" })}>
            {block.label}
          </CtaLink>
        </div>
      );
  }
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const post = findBlogPost((await params).slug);
  if (!post) notFound();
  const url = `${site.url}/blog/${post.slug}`;
  const hero = showcasePairs[post.heroPair].after;
  const toc = post.blocks.filter((b): b is Extract<BlogBlock, { type: "h2" }> => b.type === "h2");
  const related = (post.related ?? []).map(findBlogPost).filter((p) => p !== undefined);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.h1,
      description: post.description,
      datePublished: post.published,
      dateModified: post.updated,
      inLanguage: "en-IN",
      mainEntityOfPage: url,
      image: `${site.url}${hero.src.src}`,
      author: { "@type": "Organization", name: post.author, url: site.url },
      publisher: { "@id": `${site.url}/#organization` },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: site.url },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${site.url}/blog` },
        { "@type": "ListItem", position: 3, name: post.h1, item: url },
      ],
    },
  ];

  return (
    <>
      <Navbar variant="solid" anchorBase="/" />
      <main id="main" className="flex-1 bg-ivory pt-28 pb-24 sm:pt-36 sm:pb-32">
        <Container>
          <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <NextLink href="/" className="hover:text-obsidian">Home</NextLink>
              </li>
              <li aria-hidden>/</li>
              <li>
                <NextLink href="/blog" className="hover:text-obsidian">Blog</NextLink>
              </li>
            </ol>
          </nav>
          <article className="mt-8 grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <h1 className="font-display text-display-md leading-[1.08] font-medium">{post.h1}</h1>
              <p className="mt-5 text-sm text-ink-muted">
                {post.author} · <time dateTime={post.updated}>Updated {formatDate(post.updated)}</time> · {post.readingMinutes} min read
              </p>
              {post.intro.map((p) => (
                <p key={p} className="mt-6 text-[1.08rem] leading-[1.8] text-ink">
                  <RichText text={p} />
                </p>
              ))}
              <BeforeAfterFigure pair={post.heroPair} caption={`${showcasePairs[post.heroPair].piece}: the seller's phone photo and the photo GehnaFrame made from it.`} priority />
              {post.blocks.map((block, i) => (
                <Block key={i} block={block} />
              ))}
              {post.faqs?.length ? (
                <section aria-labelledby="faq" className="mt-16">
                  <h2 id="faq" className="font-display text-[1.9rem] text-obsidian">Frequently asked questions</h2>
                  <dl className="mt-6 divide-y divide-obsidian/10 border-y border-obsidian/10">
                    {post.faqs.map((f) => (
                      <div key={f.q} className="py-5">
                        <dt className="font-display text-lg text-obsidian">{f.q}</dt>
                        <dd className="mt-2 leading-relaxed text-ink-muted">
                          <RichText text={f.a} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ) : null}
            </div>
            <aside className="lg:col-span-4">
              <div className="lg:sticky lg:top-28">
                {toc.length ? (
                  <nav aria-labelledby="toc" className="border border-obsidian/10 bg-white p-6">
                    <h2 id="toc" className="eyebrow text-champagne-deep">In this guide</h2>
                    <ol className="mt-4 space-y-2.5 text-sm">
                      {toc.map((h) => (
                        <li key={h.id}>
                          <a href={`#${h.id}`} className="text-ink hover:text-obsidian hover:underline">
                            {h.text}
                          </a>
                        </li>
                      ))}
                    </ol>
                  </nav>
                ) : null}
                {related.length ? (
                  <nav aria-labelledby="related" className="mt-6 p-1">
                    <h2 id="related" className="eyebrow text-champagne-deep">Related guides</h2>
                    <ul className="mt-4 space-y-3">
                      {related.map((r) => (
                        <li key={r.slug}>
                          <NextLink href={`/blog/${r.slug}`} className="font-display text-lg leading-snug text-obsidian hover:underline">
                            {r.h1}
                          </NextLink>
                        </li>
                      ))}
                    </ul>
                  </nav>
                ) : null}
              </div>
            </aside>
          </article>
        </Container>
      </main>
      <Footer locale="en" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

