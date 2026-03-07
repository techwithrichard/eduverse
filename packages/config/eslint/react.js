/** @type { import("eslint").Linter.Config } */
const base = require("./base.js");
module.exports = {
  ...base,
  env: { ...base.env, browser: true },
};
