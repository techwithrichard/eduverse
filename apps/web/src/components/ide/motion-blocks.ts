/**
 * Scratch-style Motion blocks: definitions and JavaScript code generators.
 * Matches the blocks shown in the Motion category (move steps, turn, go to, glide, etc.).
 */
const MOTION_HUE = 210;

const MOTION_BLOCK_DEFINITIONS = [
  { type: "motion_movesteps", message0: "move %1 steps", args0: [{ type: "field_number", name: "STEPS", value: 10 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_turnright", message0: "turn right %1 degrees", args0: [{ type: "field_number", name: "DEGREES", value: 15 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_turnleft", message0: "turn left %1 degrees", args0: [{ type: "field_number", name: "DEGREES", value: 15 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_gotorandom", message0: "go to random position", previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_gotoxy", message0: "go to x: %1 y: %2", args0: [{ type: "field_number", name: "X", value: 0 }, { type: "field_number", name: "Y", value: 0 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_glidesecstoxy", message0: "glide %1 secs to x: %2 y: %3", args0: [{ type: "field_number", name: "SECS", value: 1 }, { type: "field_number", name: "X", value: 0 }, { type: "field_number", name: "Y", value: 0 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_pointindirection", message0: "point in direction %1", args0: [{ type: "field_number", name: "DEGREES", value: 90 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_pointtowards", message0: "point towards %1", args0: [{ type: "field_dropdown", name: "TOWARDS", options: [["mouse-pointer", "mouse-pointer"], ["random position", "random"]] }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_changexby", message0: "change x by %1", args0: [{ type: "field_number", name: "DX", value: 10 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_changeyby", message0: "change y by %1", args0: [{ type: "field_number", name: "DY", value: 10 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_setx", message0: "set x to %1", args0: [{ type: "field_number", name: "X", value: 0 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_sety", message0: "set y to %1", args0: [{ type: "field_number", name: "Y", value: 0 }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_ifonedgebounce", message0: "if on edge, bounce", previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_setrotationstyle", message0: "set rotation style %1", args0: [{ type: "field_dropdown", name: "STYLE", options: [["left-right", "left-right"], ["don't rotate", "none"], ["all around", "all"]] }], previousStatement: null, nextStatement: null, colour: MOTION_HUE },
  { type: "motion_xposition", message0: "x position", output: "Number", colour: MOTION_HUE },
  { type: "motion_yposition", message0: "y position", output: "Number", colour: MOTION_HUE },
  { type: "motion_direction", message0: "direction", output: "Number", colour: MOTION_HUE },
];

function registerMotionBlocks(
  Blockly: typeof import("blockly"),
  jsGen: { forBlock: Record<string, (block: unknown, generator: unknown) => string | [string, number] | null> }
) {
  Blockly.common.defineBlocksWithJsonArray(MOTION_BLOCK_DEFINITIONS);

  const order = 0;

  jsGen.forBlock["motion_movesteps"] = (block: unknown) => {
    const steps = (block as { getFieldValue: (n: string) => string }).getFieldValue("STEPS");
    return `__sprite.move(${steps});\n`;
  };
  jsGen.forBlock["motion_turnright"] = (block: unknown) => {
    const deg = (block as { getFieldValue: (n: string) => string }).getFieldValue("DEGREES");
    return `__sprite.turn(${deg});\n`;
  };
  jsGen.forBlock["motion_turnleft"] = (block: unknown) => {
    const deg = (block as { getFieldValue: (n: string) => string }).getFieldValue("DEGREES");
    return `__sprite.turn(-${deg});\n`;
  };
  jsGen.forBlock["motion_gotorandom"] = () => `__sprite.goToRandom();\n`;
  jsGen.forBlock["motion_gotoxy"] = (block: unknown) => {
    const b = block as { getFieldValue: (n: string) => string };
    return `__sprite.goToXY(${b.getFieldValue("X")}, ${b.getFieldValue("Y")});\n`;
  };
  jsGen.forBlock["motion_glidesecstoxy"] = (block: unknown) => {
    const b = block as { getFieldValue: (n: string) => string };
    return `__sprite.glide(${b.getFieldValue("SECS")}, ${b.getFieldValue("X")}, ${b.getFieldValue("Y")});\n`;
  };
  jsGen.forBlock["motion_pointindirection"] = (block: unknown) => {
    const deg = (block as { getFieldValue: (n: string) => string }).getFieldValue("DEGREES");
    return `__sprite.pointInDirection(${deg});\n`;
  };
  jsGen.forBlock["motion_pointtowards"] = (block: unknown) => {
    const towards = (block as { getFieldValue: (n: string) => string }).getFieldValue("TOWARDS");
    return `__sprite.pointTowards("${towards}");\n`;
  };
  jsGen.forBlock["motion_changexby"] = (block: unknown) => {
    const dx = (block as { getFieldValue: (n: string) => string }).getFieldValue("DX");
    return `__sprite.changeXBy(${dx});\n`;
  };
  jsGen.forBlock["motion_changeyby"] = (block: unknown) => {
    const dy = (block as { getFieldValue: (n: string) => string }).getFieldValue("DY");
    return `__sprite.changeYBy(${dy});\n`;
  };
  jsGen.forBlock["motion_setx"] = (block: unknown) => {
    const x = (block as { getFieldValue: (n: string) => string }).getFieldValue("X");
    return `__sprite.setX(${x});\n`;
  };
  jsGen.forBlock["motion_sety"] = (block: unknown) => {
    const y = (block as { getFieldValue: (n: string) => string }).getFieldValue("Y");
    return `__sprite.setY(${y});\n`;
  };
  jsGen.forBlock["motion_ifonedgebounce"] = () => `__sprite.ifOnEdgeBounce();\n`;
  jsGen.forBlock["motion_setrotationstyle"] = (block: unknown) => {
    const style = (block as { getFieldValue: (n: string) => string }).getFieldValue("STYLE");
    return `__sprite.setRotationStyle("${style}");\n`;
  };
  jsGen.forBlock["motion_xposition"] = () => ["__sprite.x", order];
  jsGen.forBlock["motion_yposition"] = () => ["__sprite.y", order];
  jsGen.forBlock["motion_direction"] = () => ["__sprite.direction", order];
}

export { MOTION_BLOCK_DEFINITIONS, registerMotionBlocks };
