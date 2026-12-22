import Link from "next/link";
import type { ReactNode } from "react";
import { locales } from "@/lib/i18n";
import { site } from "@/lib/site";

type Variant = "solid" | "light" | "outline";

const variants: Record<Variant, string> = {
  solid: "bg-tan text-cream hover:bg-espresso",
  light: "bg-cream text-espresso hover:bg-tan",
  outline:
    "border border-espresso/35 text-espresso hover:bg-espresso hover:text-cream",
};

type Props = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  className?: string;
  // Optional accessible name. Use when the visible label is generic ("Learn
  // more") so the link still reads descriptively to assistive tech / search
  // crawlers. Must CONTAIN the visible text to satisfy WCAG 2.5.3 (Label in Name).
  ariaLabel?: string;
};

// Renders an external <a> for http(s) and tel:/mailto: links, and a prefetching
// next/link for internal routes. Pill shape per the brand system.
export function Button({
  href,
  children,
  variant = "solid",
  className = "",
  ariaLabel,
}: Props) {
  const classes = `inline-flex min-h-11 items-center justify-center rounded-pill px-8 py-3 text-sm font-semibold uppercase tracking-wide transition-[color,background-color,transform] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tan active:scale-[0.98] ${variants[variant]} ${className}`;

  const isHttp = /^https?:\/\//.test(href);
  const isExternalScheme = /^(tel:|mailto:)/.test(href);

  const seasonal = href === site.contact.phoneHref
    ? "call"
    : locales.some(locale => href === `/${locale}${site.booking}`) ? "book" : undefined;

  if (isHttp || isExternalScheme) {
    return (
      <a
        href={href}
        {...(isHttp ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        aria-label={ariaLabel}
        data-seasonal={seasonal}
        className={classes}
      >
        {children}
      </a>
    );
  }

  return (
    <Link href={href} aria-label={ariaLabel} data-seasonal={seasonal} className={classes}>
      {children}
    </Link>
  );
}
