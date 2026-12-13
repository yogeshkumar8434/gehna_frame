import NextLink from "next/link";
import type { ReactNode } from "react";

const TOKEN = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;

/**
 * Renders the tiny Markdown subset used in blog posts: [text](href) links and
 * **bold**. Internal links use NextLink; external ones open in a new tab
 * with rel="noopener".
 */
export function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > last) out.push(text.slice(last, match.index));
    const [, label, href, bold] = match;
    if (bold) {
      out.push(<strong key={key++} className="font-semibold text-obsidian">{bold}</strong>);
    } else if (href.startsWith("/")) {
      out.push(
        <NextLink key={key++} href={href} className="text-obsidian underline decoration-champagne underline-offset-4 hover:decoration-obsidian">
          {label}
        </NextLink>,
      );
    } else {
      out.push(
        <a key={key++} href={href} target="_blank" rel="noopener" className="text-obsidian underline decoration-champagne/60 underline-offset-4 hover:decoration-obsidian">
          {label}
        </a>,
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Plain text (for meta and JSON-LD): strips the link and bold syntax. */
export function plainText(text: string): string {
  return text.replace(TOKEN, (_, label, _href, bold) => bold ?? label);
}
