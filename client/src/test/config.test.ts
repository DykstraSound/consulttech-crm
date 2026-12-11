// @vitest-environment node
/* Deployment config tests: old URLs 301 to new pages, outreach short links 302 with UTMs, sitemap lists only live pages, /blueprint keeps its preview tags. */
import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { STORAGE_KEY } from "@/lib/utm";

const pub = (f: string) => readFileSync(fileURLToPath(new URL(`../../public/${f}`, import.meta.url)), "utf8");

describe("_redirects", () => {
  const rules = pub("_redirects")
    .split(/\r?\n/)
    .map((l) => l.trim().split(/\s+/))
    .filter((r) => r.length >= 3);

  it.each([
    ["/services", "/how-it-works"],
    ["/services/fractional-admin", "/how-it-works"],
    ["/services/consulting", "/how-it-works"],
    ["/industries", "/who-i-help"],
    ["/about-me", "/about"],
    ["/about-us", "/about"],
    ["/punch-list/punch-list-card.png", "/blueprint/blueprint-card.png"],
    ["/punch-list", "/blueprint/"],
    ["/punch-list/*", "/blueprint/:splat"],
  ])("%s → %s", (from, to) => {
    expect(rules).toContainEqual([from, to, "301"]);
  });

  it.each([
    ["/bp", "blueprint-construction-owner"],
    ["/bp-ops", "blueprint-construction-ops"],
  ])("short link %s 302s to /blueprint/ tagged %s", (from, campaign) => {
    expect(rules).toContainEqual([
      from,
      `/blueprint/?utm_source=linkedin&utm_medium=dripify&utm_campaign=${campaign}`,
      "302",
    ]);
  });

  it("keeps the SPA fallback as the last rule", () => {
    expect(rules.at(-1)).toEqual(["/*", "/index.html", "200"]);
  });

  it("puts the card rule before the /punch-list/* splat (first match wins)", () => {
    const card = rules.findIndex((r) => r[0] === "/punch-list/punch-list-card.png");
    const splat = rules.findIndex((r) => r[0] === "/punch-list/*");
    expect(card).toBeGreaterThanOrEqual(0);
    expect(card).toBeLessThan(splat);
  });

  it("has no client/public/punch-list folder shadowing the redirects", () => {
    expect(existsSync(fileURLToPath(new URL("../../public/punch-list", import.meta.url)))).toBe(false);
  });
});

describe("sitemap", () => {
  it("lists exactly the live pages", () => {
    const locs = [...pub("sitemap.xml").matchAll(/<loc>(.+?)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual(
      ["/", "/how-it-works", "/who-i-help", "/about", "/contact", "/blueprint"].map((p) => `https://consulttechcrm.com${p}`),
    );
  });
});

describe("/blueprint (permanent URL)", () => {
  it("keeps its Open Graph preview tags", () => {
    const html = pub("blueprint/index.html");
    expect(html).toContain('property="og:title"');
    expect(html).toContain("blueprint-card.png");
    expect(html).toContain('href="https://consulttechcrm.com/blueprint"');
  });
  it("no longer says Punch List", () => {
    expect(pub("blueprint/index.html")).not.toMatch(/punch[ -]?list/i);
  });
  it("meta description names the Blueprint deliverable", () => {
    expect(pub("blueprint/index.html")).toMatch(/<meta name="description"[^>]*top 3 fixes/);
  });
  it("targets construction and manufacturing only", () => {
    expect(pub("blueprint/index.html")).not.toMatch(/automotive/i);
  });
  it("captures UTM tags under the same sessionStorage key as the React app", () => {
    expect(pub("blueprint/index.html")).toContain(`sessionStorage.setItem("${STORAGE_KEY}"`);
  });
});
