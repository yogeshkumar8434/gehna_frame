"use client";

import { Download, Printer } from "lucide-react";
import { buttonVariants } from "@heroui/styles";

/**
 * "Download PDF": opens the browser's print dialog, where "Save as PDF" is the
 * default destination on desktop and mobile. The page title becomes the file
 * name, e.g. GehnaFrame-Invoice-GF-2026-27-00001.pdf.
 */
export function PrintInvoiceButton({ fileName }: { fileName: string }) {
  function print() {
    const previous = document.title;
    document.title = fileName;
    window.print();
    document.title = previous;
  }
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button type="button" onClick={print} className={`${buttonVariants({ size: "md" })} cta-dark gap-2`}>
        <Download aria-hidden className="size-4" />
        Download PDF
      </button>
      <button type="button" onClick={print} className={`${buttonVariants({ size: "md" })} cta-outline-dark gap-2`}>
        <Printer aria-hidden className="size-4" />
        Print
      </button>
    </div>
  );
}
