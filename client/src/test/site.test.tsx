/* Site-level behaviour tests: pages, navigation, calls to action and the intake form. */
import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { renderAt } from "./render";
import BlueprintButton from "@/components/BlueprintButton";
import TalkFirstCard from "@/components/TalkFirstCard";
import { BOOKING_URL, BLUEPRINT_PATH, NAV_LINKS, ZOHO_WEBFORM } from "@/lib/site";
import { UTM_FIELDS, captureUtm, readUtm } from "@/lib/utm";

describe("harness", () => {
  it("renders the current home page", () => {
    const { container } = renderAt("/");
    expect(container.querySelector("h1")).not.toBeNull();
  });
});

describe("shared CTAs", () => {
  it("Blueprint button is a full-page link to the static page", () => {
    render(<BlueprintButton />);
    const a = screen.getByRole("link", { name: /get your free blueprint/i });
    expect(a).toHaveAttribute("href", BLUEPRINT_PATH);
    expect(BLUEPRINT_PATH).toBe("/blueprint/");
  });
  it("talk-first card books on Zoho in a new tab", () => {
    render(<TalkFirstCard />);
    const a = screen.getByRole("link", { name: /book a call/i });
    expect(a).toHaveAttribute("href", BOOKING_URL);
    expect(a).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/30-minute call/i)).toBeInTheDocument();
    expect(screen.getByText(/right fit, no pressure/i)).toBeInTheDocument();
  });
});

describe("navigation", () => {
  it("lists the five pages in order", () => {
    renderAt("/");
    const nav = screen.getByTestId("navigation");
    const labels = within(nav)
      .getAllByRole("link")
      .map((a) => a.textContent?.trim())
      .filter((t) => NAV_LINKS.some((l) => l.label === t));
    expect(labels).toEqual(NAV_LINKS.map((l) => l.label));
  });
});

const PAGES = [
  { path: "/", h1: /the vision's usually right/i },
  { path: "/how-it-works", h1: /how it works/i },
  { path: "/who-i-help", h1: /who i help/i },
  { path: "/about", h1: /about travis/i },
  { path: "/contact", h1: /get your free blueprint/i },
];

describe.each(PAGES)("page $path", ({ path, h1 }) => {
  it("renders its h1", () => {
    renderAt(path);
    expect(screen.getByRole("heading", { level: 1, name: h1 })).toBeInTheDocument();
  });
  it("offers the Blueprint as a full-page link", () => {
    const { container } = renderAt(path);
    expect(container.querySelectorAll(`a[href="${BLUEPRINT_PATH}"]`).length).toBeGreaterThan(0);
  });
  it("has no old positioning or old booking link", () => {
    const { container } = renderAt(path);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/health check/i);
    expect(text).not.toMatch(/fractional salesforce/i);
    expect(text).not.toMatch(/punch[ -]?list/i);
    expect(text).not.toMatch(/automotive/i);
    expect(container.querySelector('a[href*="calendar.app.google"]')).toBeNull();
  });
});

describe("intake form (Zoho Web-to-Lead)", () => {
  it("posts to Zoho with the webform tokens", () => {
    const { container } = renderAt("/contact");
    const form = container.querySelector("form")!;
    expect(form).toHaveAttribute("action", ZOHO_WEBFORM.action);
    expect(form).toHaveAttribute("method", "POST");
    for (const [name, value] of Object.entries(ZOHO_WEBFORM.hidden)) {
      expect(container.querySelector(`input[name="${name}"]`), name).toHaveValue(value);
    }
  });
  it("sends every field under its Zoho name", () => {
    const { container } = renderAt("/contact");
    for (const name of ["First Name", "Last Name", "Email", "Company", "LEADCF7", "Industry", "LEADCF9", "LEADCF10", "Description", ...Object.values(UTM_FIELDS)]) {
      expect(container.querySelector(`[name="${name}"]`), name).not.toBeNull();
    }
  });
  it("shows the thank-you state after Zoho redirects back", () => {
    window.history.pushState({}, "", "/contact?submitted=1");
    renderAt("/contact");
    expect(screen.getByText(/thank you/i)).toBeInTheDocument();
    window.history.pushState({}, "", "/");
  });
  it("keeps the talk-first card on the contact page", () => {
    renderAt("/contact");
    expect(screen.getByRole("link", { name: /book a call/i })).toHaveAttribute("href", BOOKING_URL);
  });
});

describe("UTM tracking", () => {
  it("captures utm_* tags from the landing URL and keeps them for the session", () => {
    sessionStorage.clear();
    captureUtm("?utm_source=linkedin&utm_medium=featured&utm_campaign=punch-list-launch&other=x");
    captureUtm(""); // a later page with no tags must not wipe them
    expect(readUtm()).toEqual({
      utm_source: "linkedin",
      utm_medium: "featured",
      utm_campaign: "punch-list-launch",
      utm_content: "",
    });
  });
  it("sends the captured tags with the intake form under Zoho's field names", () => {
    sessionStorage.clear();
    captureUtm("?utm_source=linkedin&utm_content=dm-opener-2");
    const { container } = renderAt("/contact");
    expect(container.querySelector(`input[name="${UTM_FIELDS.utm_source}"]`)).toHaveValue("linkedin");
    expect(container.querySelector(`input[name="${UTM_FIELDS.utm_content}"]`)).toHaveValue("dm-opener-2");
    expect(container.querySelector(`input[name="${UTM_FIELDS.utm_medium}"]`)).toHaveValue("");
    sessionStorage.clear();
  });
});
