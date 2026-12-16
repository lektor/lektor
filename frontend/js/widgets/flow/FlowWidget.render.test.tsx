import { strictEqual, ok } from "node:assert";
import { before, describe, it } from "node:test";
import React, { act, useState } from "react";
import { JSDOM } from "jsdom";
import { createRoot } from "react-dom/client";
import {
  FlowBlockData,
  FlowBlockModel,
  FlowBlockWidgetType,
  FlowWidget,
} from "./FlowWidget";

before(() => {
  const jsdom = new JSDOM(`<!DOCTYPE html>`);
  // @ts-expect-error Assigning jsdom.window to window fails
  global.window = jsdom.window;
  global.document = window.document;
  global.getComputedStyle = window.getComputedStyle.bind(window);
  // @ts-expect-error To get Reacts act() to work
  global.IS_REACT_ACT_ENVIRONMENT = true;
});

const textBlockModel: FlowBlockModel = {
  id: "text",
  name: "Text",
  name_i18n: { en: "Text" },
  order: 2,
  fields: [
    {
      name: "text",
      type: { widget: "multiline-text", name: "markdown", size: "normal" },
      default: null,
      description_i18n: { en: "" },
      label_i18n: { en: "Text" },
      hide_label: false,
      alts_enabled: null,
    },
  ],
};

const recurseBlockModel: FlowBlockModel = {
  id: "recurse",
  name: "Recursive",
  name_i18n: { en: "Recursive" },
  order: 1,
  fields: [
    {
      name: "flow_test",
      type: {
        widget: "flow",
        name: "flow",
        size: "normal",
        flowblock_order: ["text", "recurse"],
        flowblocks: {},
      } as FlowBlockWidgetType,
      default: null,
      description_i18n: { en: "" },
      label_i18n: { en: "Flow test" },
      hide_label: false,
      alts_enabled: null,
    },
  ],
};

const topLevelType: FlowBlockWidgetType = {
  widget: "flow",
  name: "flow",
  size: "normal",
  flowblock_order: ["recurse"],
  flowblocks: {
    recurse: recurseBlockModel,
    text: textBlockModel,
  },
};

function Harness() {
  const [blocks, setBlocks] = useState<readonly FlowBlockData[]>([]);
  return <FlowWidget value={blocks} onChange={setBlocks} type={topLevelType} />;
}

describe("FlowWidget", () => {
  it("renders and adds nested recursive flow blocks via context", () => {
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      act(() => {
        root.render(<Harness />);
      });

      // Top-level only exposes the "Recursive" button.
      const topAddButtons = Array.from(
        container.querySelectorAll(".add-flow-block button"),
      );
      strictEqual(topAddButtons.length, 1);
      strictEqual(topAddButtons[0].textContent, "Recursive");

      // Add first-level Recursive block.
      act(() => {
        (topAddButtons[0] as HTMLButtonElement).click();
      });
      strictEqual(container.querySelectorAll(".flow-block").length, 1);

      // Nested flow field renders both "Text" and "Recursive" buttons even though
      // its own flowblocks map is empty.
      const nestedButtons = Array.from(
        container.querySelectorAll(".flow-block .add-flow-block button"),
      );
      strictEqual(nestedButtons.length, 2);
      strictEqual(nestedButtons[0].textContent, "Text");
      strictEqual(nestedButtons[1].textContent, "Recursive");

      // Click nested "Recursive" button to nest a second Recursive block.
      act(() => {
        (nestedButtons[1] as HTMLButtonElement).click();
      });
      strictEqual(container.querySelectorAll(".flow-block").length, 2);

      // Click innermost "Text" button inside the 2nd-level Recursive block.
      const level2Block = container.querySelector(".flow-block .flow-block");
      ok(level2Block);
      const level2TextBtn = level2Block.querySelector(".add-flow-block button");
      ok(level2TextBtn);
      strictEqual(level2TextBtn.textContent, "Text");
      act(() => {
        (level2TextBtn as HTMLButtonElement).click();
      });
      strictEqual(container.querySelectorAll(".flow-block").length, 3);
    } finally {
      act(() => {
        root.unmount();
      });
    }
  });

  it("ignores unknown flowblock_order keys without crashing", () => {
    const typeWithUnknown: FlowBlockWidgetType = {
      ...topLevelType,
      flowblock_order: ["missing", "recurse"],
    };
    const container = document.createElement("div");
    const root = createRoot(container);
    try {
      act(() => {
        root.render(
          <FlowWidget
            value={[]}
            onChange={() => undefined}
            type={typeWithUnknown}
          />,
        );
      });
      const buttons = Array.from(
        container.querySelectorAll(".add-flow-block button"),
      );
      strictEqual(buttons.length, 1);
      strictEqual(buttons[0].textContent, "Recursive");
    } finally {
      act(() => {
        root.unmount();
      });
    }
  });
});
