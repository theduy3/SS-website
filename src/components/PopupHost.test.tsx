import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { cyberMonday } from "@/lib/cyber-monday";
import { PopupSchema, type Popup } from "@/lib/popup";
import { seenKey } from "@/lib/popup-frequency";
import { PopupHost } from "./PopupHost";

vi.mock("./PopupCyberMonday", () => ({
  PopupCyberMonday: ({ locale }: { locale: keyof typeof cyberMonday.copy }) => (
    <div>{cyberMonday.copy[locale].title}</div>
  ),
}));

const existing = PopupSchema.parse({
  id: "existing-offer",
  type: "rich",
  frequency: "session",
  title: { en: "Existing offer", fr: "Offre actuelle", es: "Oferta actual" },
  body: { en: "Details", fr: "Détails" },
});
const campaign = PopupSchema.parse({
  ...existing,
  id: cyberMonday.id,
  presentation: "cyber-monday",
  priority: cyberMonday.priority,
  startsAt: "2026-12-01T20:00:00.000Z",
  endsAt: cyberMonday.endsAt,
});

function serve(popups: Popup[]) {
  vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => ({ popups }) })));
}

afterEach(() => {
  sessionStorage.clear();
  vi.unstubAllGlobals();
});

it("keeps an open ordinary session popup when its locale changes", async () => {
  serve([existing]);
  const { rerender } = render(<PopupHost locale="en" />);
  expect(await screen.findByText("Existing offer")).toBeInTheDocument();
  expect(sessionStorage.getItem(seenKey(existing))).toBe("1");

  await act(async () => rerender(<PopupHost locale="fr" />));
  expect(screen.getByText("Offre actuelle")).toBeInTheDocument();
});

it("keeps an open Cyber Monday popup across supported locales and replaces it on an unsupported locale", async () => {
  serve([campaign, existing]);
  const { rerender } = render(<PopupHost locale="en" />);
  expect(await screen.findByText("Cyber Monday")).toBeVisible();
  expect(sessionStorage.getItem(seenKey(existing))).toBeNull();

  await act(async () => rerender(<PopupHost locale="fr" />));
  expect(screen.getByText("Cyberlundi")).toBeVisible();

  rerender(<PopupHost locale="es" />);
  expect(await screen.findByText("Oferta actual")).toBeInTheDocument();
  expect(screen.queryByText("Cyberlundi")).not.toBeInTheDocument();
});

it("does not reopen an ordinary always popup dismissed during a locale change", async () => {
  const popups = [{ ...existing, frequency: "always" as const }];
  const response = { json: async () => ({ popups }) };
  const pending = Promise.withResolvers<typeof response>();
  const fetchPopups = vi.fn(() => pending.promise).mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchPopups);

  const { rerender } = render(<PopupHost locale="en" />);
  expect(await screen.findByText("Existing offer")).toBeInTheDocument();
  rerender(<PopupHost locale="es" />);
  expect(screen.getByText("Oferta actual")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  await waitFor(() => expect(screen.queryByText("Oferta actual")).not.toBeInTheDocument());

  await act(async () => pending.resolve(response));
  expect(screen.queryByText("Oferta actual")).not.toBeInTheDocument();
  expect(fetchPopups).toHaveBeenCalledTimes(1);
});

it("keeps the next eligible popup through a rapid FR to ES to EN change", async () => {
  const response = { json: async () => ({ popups: [campaign, existing] }) };
  const pending = Promise.withResolvers<typeof response>();
  const fetchPopups = vi.fn(() => pending.promise).mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchPopups);

  const { rerender } = render(<PopupHost locale="fr" />);
  expect(await screen.findByText("Cyberlundi")).toBeVisible();
  expect(sessionStorage.getItem(seenKey(campaign))).toBe("1");
  rerender(<PopupHost locale="es" />);
  expect(screen.queryByText("Cyberlundi")).not.toBeInTheDocument();
  rerender(<PopupHost locale="en" />);
  expect(screen.queryByText("Cyber Monday")).not.toBeInTheDocument();

  await act(async () => pending.resolve(response));
  expect(screen.getByText("Existing offer")).toBeInTheDocument();
  expect(sessionStorage.getItem(seenKey(existing))).toBe("1");
  expect(fetchPopups).toHaveBeenCalledTimes(1);
});

it("selects for the current locale when the mount request resolves", async () => {
  const pending = Promise.withResolvers<{ popups: Popup[] }>();
  const fetchPopups = vi.fn(async () => ({ json: () => pending.promise }));
  vi.stubGlobal("fetch", fetchPopups);

  const { rerender } = render(<PopupHost locale="fr" />);
  rerender(<PopupHost locale="es" />);
  await act(async () => pending.resolve({ popups: [campaign, existing] }));
  expect(screen.getByText("Oferta actual")).toBeInTheDocument();
  expect(sessionStorage.getItem(seenKey(campaign))).toBeNull();
  rerender(<PopupHost locale="en" />);
  expect(screen.getByText("Existing offer")).toBeInTheDocument();
  expect(screen.queryByText("Cyber Monday")).not.toBeInTheDocument();
  expect(fetchPopups).toHaveBeenCalledTimes(1);
});

it("skips a seen higher-priority campaign and shows the next eligible popup", async () => {
  serve([campaign, existing]);
  sessionStorage.setItem(seenKey(campaign), "1");

  render(<PopupHost locale="en" />);
  expect(await screen.findByText("Existing offer")).toBeInTheDocument();
  expect(screen.queryByText("Cyber Monday")).not.toBeInTheDocument();
  expect(sessionStorage.getItem(seenKey(existing))).toBe("1");
});
