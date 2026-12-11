"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var plugins_exports = {};
__export(plugins_exports, {
  default: () => plugins_default
});
module.exports = __toCommonJS(plugins_exports);
const _default = require("./_default");
const bthome = require("./bthome");
const miFlora = require("./mi-flora");
const ruuviTag = require("./ruuvi-tag");
const xiaomi = require("./xiaomi");
var plugins_default = [xiaomi, miFlora, ruuviTag, bthome, _default];
//# sourceMappingURL=index.js.map
