// @vitest-environment jsdom
//
// Regression test for a row that rendered nothing at all.
//
// The row's styles start with hui-generic-entity-row's styles, read through
// customElements.get() when the class is defined. When the row is defined
// before Home Assistant has defined hui-generic-entity-row (which is exactly
// what happens in the visual regression harness, and can happen in a real
// frontend if this resource loads first), that lookup returns undefined. Lit
// then tried to adopt `undefined` as a stylesheet while creating the shadow
// root, threw, and never rendered anything. The Playwright baselines seeded
// in 2026-09 captured that empty box, so the visual gate was guarding a blank
// render instead of the row.
import { describe, expect, it } from "vitest";
import "../src/main";

const ROW_TAG = "template-entity-row";

describe("template-entity-row rendering without hui-generic-entity-row", () => {
  it("is defined while hui-generic-entity-row is not, matching the failing setup", () => {
    expect(customElements.get(ROW_TAG)).toBeDefined();
    expect(customElements.get("hui-generic-entity-row")).toBeUndefined();
  });

  it("does not hand Lit an undefined stylesheet", () => {
    const rowClass = customElements.get(ROW_TAG) as any;
    for (const style of rowClass.elementStyles) expect(style).toBeDefined();
  });

  it("renders name, secondary text and state into its shadow root", async () => {
    // Same order Home Assistant uses for entity rows: create, configure,
    // give it hass, then attach.
    const row = document.createElement(ROW_TAG) as any;
    row.setConfig({
      type: `custom:${ROW_TAG}`,
      name: "Kitchen Leak Sensor",
      secondary: "Line one",
      state: "Dry",
    });
    row.hass = { states: {} };
    document.body.appendChild(row);
    await row.updateComplete;

    const root = row.shadowRoot as ShadowRoot;
    expect(root.querySelector("#wrapper")).not.toBeNull();
    expect(root.querySelector(".info")?.textContent).toContain("Kitchen Leak Sensor");
    expect(root.querySelector(".secondary")?.textContent).toBe("Line one");
    expect(root.querySelector(".state")?.textContent?.trim()).toBe("Dry");

    row.remove();
  });
});
