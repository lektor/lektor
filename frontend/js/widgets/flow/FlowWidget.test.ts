import { it } from "node:test";
import { deepStrictEqual, strictEqual } from "node:assert";
import {
  FlowBlockData,
  FlowBlockModel,
  FlowBlockWidgetType,
  FlowWidget,
  parseFlowFormat,
  serializeFlowFormat,
} from "./FlowWidget";

const rawFlowBlock = `#### text ####
text: Text from text only flow block.
#### text_and_html ####
text: Text from text_and_html flow block.`;

const parsed = [
  ["text", ["text: Text from text only flow block."]],
  ["text_and_html", ["text: Text from text_and_html flow block."]],
];

it("flow format: parses flow format", () => {
  deepStrictEqual(parseFlowFormat(undefined), []);
  deepStrictEqual(parseFlowFormat(`asdfasdf`), []);
  deepStrictEqual(parseFlowFormat(rawFlowBlock), parsed);
  deepStrictEqual(parseFlowFormat("           \n" + rawFlowBlock), parsed);
  deepStrictEqual(parseFlowFormat("# BADFORMA#"), []);
  deepStrictEqual(parseFlowFormat(`#### test ####\n#####test#####`), [
    ["test", ["####test####"]],
  ]);
});

it("flow format: serialises flow format", () => {
  deepStrictEqual(
    serializeFlowFormat([
      ["text", ["text: Text from text only flow block.\n"]],
      ["text_and_html", ["text: Text from text_and_html flow block.\n"]],
    ]),
    rawFlowBlock,
  );
  deepStrictEqual(
    serializeFlowFormat([
      ["text", ["text: Text from text only flow block.\n"]],
      ["text_and_html", ["text: Text from text_and_html flow block."]],
    ]),
    rawFlowBlock,
  );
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

const topLevelFlowType: FlowBlockWidgetType = {
  widget: "flow",
  name: "flow",
  size: "normal",
  flowblock_order: ["recurse"],
  flowblocks: {
    recurse: recurseBlockModel,
    text: textBlockModel,
  },
};

it("flow widget: deserializes and round-trips recursive nested flow blocks", () => {
  const nestedRaw = [
    "#### recurse ####",
    "flow_test:",
    "",
    "##### recurse #####",
    "flow_test:",
    "",
    "###### text ######",
    "text: Deeply nested text",
  ].join("\n");

  const blocks = FlowWidget.deserializeValue(nestedRaw, topLevelFlowType);
  strictEqual(blocks.length, 1);
  strictEqual(blocks[0].model.id, "recurse");

  const level2 = blocks[0].data.flow_test as unknown as FlowBlockData[];
  strictEqual(level2.length, 1);
  strictEqual(level2[0].model.id, "recurse");

  const level3 = level2[0].data.flow_test as unknown as FlowBlockData[];
  strictEqual(level3.length, 1);
  strictEqual(level3[0].model.id, "text");
  strictEqual(level3[0].data.text, "Deeply nested text");

  const reserialized = FlowWidget.serializeValue(blocks);
  const roundTripped = FlowWidget.deserializeValue(
    reserialized,
    topLevelFlowType,
  );
  const rtLevel2 = roundTripped[0].data.flow_test as unknown as FlowBlockData[];
  const rtLevel3 = rtLevel2[0].data.flow_test as unknown as FlowBlockData[];
  strictEqual(rtLevel3[0].model.id, "text");
  strictEqual(rtLevel3[0].data.text, "Deeply nested text");
});

it("flow widget: respects nested flowblock_order when inheriting parent flowblocks", () => {
  const restrictedParent: FlowBlockModel = {
    id: "outer",
    name: "Outer",
    name_i18n: { en: "Outer" },
    order: 1,
    fields: [
      {
        name: "child",
        type: {
          widget: "flow",
          name: "flow",
          size: "normal",
          flowblock_order: ["text"],
          flowblocks: {},
        } as FlowBlockWidgetType,
        default: null,
        description_i18n: { en: "" },
        label_i18n: { en: "Child" },
        hide_label: false,
        alts_enabled: null,
      },
    ],
  };
  const outerType: FlowBlockWidgetType = {
    widget: "flow",
    name: "flow",
    size: "normal",
    flowblock_order: ["outer"],
    flowblocks: {
      outer: restrictedParent,
      text: textBlockModel,
    },
  };
  const raw = [
    "#### outer ####",
    "child:",
    "",
    "##### outer #####",
    "child: ",
    "##### text #####",
    "text: Allowed child",
  ].join("\n");

  const blocks = FlowWidget.deserializeValue(raw, outerType);
  const children = blocks[0].data.child as unknown as FlowBlockData[];
  strictEqual(children.length, 1);
  strictEqual(children[0].model.id, "text");
  strictEqual(children[0].data.text, "Allowed child");
});
