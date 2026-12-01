import { z } from "zod";
import { cyberMonday } from "@/lib/cyber-monday";
import { defaultLocale, type Locale } from "@/lib/i18n";

// en/fr always present; es/ar optional (owner's app may not translate all).
const Localized = z.object({
  en: z.string(),
  fr: z.string(),
  es: z.string().optional(),
  ar: z.string().optional(),
});

const Base = z.object({
  id: z.string().min(1),
  version: z.number().int().nonnegative().default(0),
  priority: z.number().int().default(0),
  startsAt: z.string().nullable().default(null), // ISO; null = no bound
  endsAt: z.string().nullable().default(null),
  frequency: z.enum(["once", "session", "daily", "always"]).default("session"),
});

const RichPopup = Base.extend({
  type: z.literal("rich"),
  presentation: z.literal("cyber-monday").optional(),
  image: z
    .object({ url: z.url(), alt: z.string().default("") })
    .nullable()
    .default(null),
  title: Localized,
  body: Localized,
  cta: z
    .object({ label: Localized, href: z.string().min(1) })
    .nullable()
    .default(null),
});

const EmbedPopup = Base.extend({
  type: z.literal("embed"),
  html: z.string().min(1),
});

export const PopupSchema = z.discriminatedUnion("type", [RichPopup, EmbedPopup])
  .superRefine((popup, ctx) => {
    if (popup.type !== "rich" || popup.presentation !== "cyber-monday") return;

    if (!popup.startsAt || !z.iso.datetime({ offset: true }).safeParse(popup.startsAt).success) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Cyber Monday requires an explicit start time." });
    } else if (Date.parse(popup.startsAt) > Date.parse(cyberMonday.endsAt)) {
      ctx.addIssue({ code: "custom", path: ["startsAt"], message: "Cyber Monday must start on or before its fixed expiry." });
    }
    if (popup.endsAt !== cyberMonday.endsAt) {
      ctx.addIssue({ code: "custom", path: ["endsAt"], message: "Cyber Monday must use its fixed expiry." });
    }
    if (popup.id !== cyberMonday.id) {
      ctx.addIssue({ code: "custom", path: ["id"], message: "Cyber Monday must use its campaign ID." });
    }
    if (popup.priority !== cyberMonday.priority) {
      ctx.addIssue({ code: "custom", path: ["priority"], message: "Cyber Monday must use priority 11." });
    }
    if (popup.frequency !== cyberMonday.frequency) {
      ctx.addIssue({ code: "custom", path: ["frequency"], message: "Cyber Monday must run once per session." });
    }
  });
export const PopupsSchema = z.array(PopupSchema);
export type Popup = z.infer<typeof PopupSchema>;

// Active pop-ups (those whose [startsAt, endsAt] window contains `now`), ordered
// highest-priority first. Ties break by id so the order is deterministic across
// reads. The per-visitor frequency/seen check is applied client-side, so the
// feed returns the whole eligible list rather than pre-selecting one popup.
export function pickActiveSorted(popups: Popup[], now: Date): Popup[] {
  const t = now.getTime();
  const active = popups.filter((p) => {
    const startOk = !p.startsAt || Date.parse(p.startsAt) <= t;
    const endOk = !p.endsAt || Date.parse(p.endsAt) >= t;
    return startOk && endOk;
  });
  // `active` is a fresh array from filter(); sorting it does not mutate input.
  return active.sort(
    (a, b) => b.priority - a.priority || a.id.localeCompare(b.id),
  );
}

// Highest-priority active pop-up, or null when none are active.
export function pickActive(popups: Popup[], now: Date): Popup | null {
  return pickActiveSorted(popups, now)[0] ?? null;
}

// Locale text with fallback: requested → default (fr) → en → empty.
export function pickText(
  text: Partial<Record<Locale, string>>,
  locale: Locale,
): string {
  return text[locale] || text[defaultLocale] || text.en || "";
}
