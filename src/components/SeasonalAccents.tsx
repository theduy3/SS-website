"use client";

import { useEffect } from "react";

const torontoMonth = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Toronto",
  month: "numeric",
});

export function SeasonalAccents() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.hasAttribute("data-seasonal-accents")) return;

    const month = torontoMonth.format(new Date());
    root.style.setProperty("--seasonal-artwork", `url("/images/seasonal/${month}.webp")`);
    root.setAttribute("data-seasonal-accents", "");
  }, []);

  return null;
}
