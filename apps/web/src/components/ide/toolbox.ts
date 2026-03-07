/**
 * Scratch-style block palette: categories and colours aligned with Scratch.
 * Uses Blockly built-in blocks; category names and hues match Scratch.
 * Motion 210, Looks 260, Sound 300, Events 50, Control 30, Sensing 180,
 * Operators 120, Variables 25, My Blocks 330.
 */
const HUE = {
  motion: 210,
  looks: 260,
  sound: 300,
  events: 50,
  control: 30,
  sensing: 180,
  operators: 120,
  variables: 25,
  myBlocks: 330,
} as const;

export const BLOCKLY_TOOLBOX = {
  contents: [
    {
      kind: "category",
      name: "Motion",
      colour: HUE.motion,
      contents: [
        { kind: "block", type: "motion_movesteps" },
        { kind: "block", type: "motion_turnright" },
        { kind: "block", type: "motion_turnleft" },
        { kind: "block", type: "motion_gotorandom" },
        { kind: "block", type: "motion_gotoxy" },
        { kind: "block", type: "motion_glidesecstoxy" },
        { kind: "block", type: "motion_pointindirection" },
        { kind: "block", type: "motion_pointtowards" },
        { kind: "block", type: "motion_changexby" },
        { kind: "block", type: "motion_changeyby" },
        { kind: "block", type: "motion_setx" },
        { kind: "block", type: "motion_sety" },
        { kind: "block", type: "motion_ifonedgebounce" },
        { kind: "block", type: "motion_setrotationstyle" },
        { kind: "block", type: "motion_xposition" },
        { kind: "block", type: "motion_yposition" },
        { kind: "block", type: "motion_direction" },
      ],
    },
    {
      kind: "category",
      name: "Looks",
      colour: HUE.looks,
      contents: [
        { kind: "block", type: "text_print" },
        { kind: "block", type: "text" },
        { kind: "block", type: "text_join" },
      ],
    },
    {
      kind: "category",
      name: "Sound",
      colour: HUE.sound,
      contents: [
        { kind: "block", type: "text" },
        { kind: "block", type: "text_length" },
      ],
    },
    {
      kind: "category",
      name: "Events",
      colour: HUE.events,
      contents: [
        { kind: "block", type: "logic_boolean" },
      ],
    },
    {
      kind: "category",
      name: "Control",
      colour: HUE.control,
      contents: [
        { kind: "block", type: "controls_repeat_ext" },
        { kind: "block", type: "controls_whileUntil" },
        { kind: "block", type: "controls_for" },
        { kind: "block", type: "controls_if" },
        { kind: "block", type: "logic_negate" },
      ],
    },
    {
      kind: "category",
      name: "Sensing",
      colour: HUE.sensing,
      contents: [
        { kind: "block", type: "logic_compare" },
        { kind: "block", type: "logic_operation" },
      ],
    },
    {
      kind: "category",
      name: "Operators",
      colour: HUE.operators,
      contents: [
        { kind: "block", type: "math_number" },
        { kind: "block", type: "math_arithmetic" },
        { kind: "block", type: "math_single" },
        { kind: "block", type: "math_round" },
        { kind: "block", type: "math_random_int" },
      ],
    },
    {
      kind: "category",
      name: "Variables",
      colour: HUE.variables,
      custom: "VARIABLE",
    },
    {
      kind: "category",
      name: "My Blocks",
      colour: HUE.myBlocks,
      custom: "PROCEDURE",
    },
  ],
};
