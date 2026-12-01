import type { Locale } from "@/lib/i18n";

export const cyberMonday = {
  id: "cyber-monday-gift-cards-2026",
  endsAt: "2026-12-07T04:59:59.999Z",
  expiryLabel: "December 6, 2026 at 23:59:59.999 America/Toronto",
  priority: 11,
  frequency: "session",
  mapsHref: "https://www.google.com/maps/dir/?api=1&destination=Sans+Souci+Ongles+%26+Spa+-+CF+Carrefour+Laval%2C+3035+Boulevard+le+Carrefour%2C+Laval%2C+QC",
  copy: {
    fr: {
      title: "Cyberlundi",
      amount: "20\u00a0%",
      off: "de rabais",
      detail: "Sur les cartes-cadeaux, en salon seulement.",
      date: "Offre prolongée jusqu’au 6 décembre 2026.",
      directions: "Obtenir l’itinéraire",
      close: "Fermer la promotion",
    },
    en: {
      title: "Cyber Monday",
      amount: "20%",
      off: "off",
      detail: "On gift cards, in store only.",
      date: "Offer extended through December 6, 2026.",
      directions: "Get directions",
      close: "Close promotion",
    },
  },
} as const;

export function isCyberMondayLocale(locale: Locale): locale is keyof typeof cyberMonday.copy {
  return locale === "fr" || locale === "en";
}
