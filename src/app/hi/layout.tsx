import { LocaleProvider } from "@/i18n/LocaleProvider";

/**
 * Hindi versions of the public pages (/hi, /hi/how-it-works, ...). They render
 * the same components as the English pages with Hindi text. `display: contents`
 * keeps the root body's flex layout; `lang="hi"` selects the Devanagari font
 * and Hindi typography rules in globals.css.
 */
export default function HindiLayout({ children }: LayoutProps<"/hi">) {
  return (
    <LocaleProvider locale="hi" remember>
      <div lang="hi" className="contents">
        {children}
      </div>
    </LocaleProvider>
  );
}
