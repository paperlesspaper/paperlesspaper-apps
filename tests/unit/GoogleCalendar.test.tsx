import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import GoogleCalendar from "../../src/components/GoogleCalendar/GoogleCalendar";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams("highlightToday=true&language=en-US"),
}));
vi.mock("@/i18n/useTranslationFromUrl", () => ({ default: () => ({}) }));
vi.mock("../../src/components/RescaleText/RescaleText", () => ({
  default: ({ children }: React.PropsWithChildren) => children,
}));
vi.mock("../../src/components/GoogleCalendar/EventCard", () => ({
  default: ({ event }: { event: { summary: string } }) => event.summary,
}));

it("filters events for the scheduled day, resets on manual preview and ignores stale dates", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 2, 28, 23, 57));
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  const root = createRoot(container);
  const events = [
    { summary: "Saturday event", start: { date: "2026-03-28" }, end: { date: "2026-03-29" } },
    { summary: "Sunday event", start: { date: "2026-03-29" }, end: { date: "2026-03-30" } },
  ];
  const init = (displayAt?: string) => act(() => {
    window.dispatchEvent(new MessageEvent("message", {
      data: { cmd: "message", type: "INIT", data: { meta: { calendarData: { events }, displayAt } } },
    }));
  });
  try {
    act(() => root.render(<GoogleCalendar />));
    init(new Date(2026, 2, 29, 0, 1).toISOString());
    act(() => { vi.advanceTimersByTime(30_000); });
    expect(container.textContent).toContain("Sunday event");
    expect(container.textContent).not.toContain("Saturday event");
    for (const date of [undefined, "invalid", "2020-01-01", "2050-01-01"]) {
      init(date);
      expect(container.textContent).toContain("Saturday event");
    }
  } finally {
    act(() => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
