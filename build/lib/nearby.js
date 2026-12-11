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
var nearby_exports = {};
__export(nearby_exports, {
  hasAdvertisedData: () => hasAdvertisedData,
  manufacturerIdOf: () => manufacturerIdOf,
  manufacturerText: () => manufacturerText,
  matchesServices: () => matchesServices,
  serviceText: () => serviceText,
  serviceUuidsOf: () => serviceUuidsOf
});
module.exports = __toCommonJS(nearby_exports);
const SERVICE_NAMES = {
  "180f": "Battery",
  "181a": "Environmental Sensing",
  fcd2: "BTHome",
  fd6f: "Exposure Notification",
  fe95: "Xiaomi",
  fe9f: "Google",
  feaa: "Eddystone",
  fef3: "Google",
  fee0: "Anhui Huami",
  fdcd: "Qingping",
  fe2c: "Google Fast Pair",
  fd5a: "Samsung"
};
const MANUFACTURER_NAMES = {
  6: "Microsoft",
  76: "Apple",
  89: "Nordic Semiconductor",
  117: "Samsung",
  224: "Google",
  343: "Huami",
  737: "Victron Energy",
  911: "Xiaomi",
  1177: "Ruuvi Innovations",
  2409: "Woan Technology (SwitchBot)",
  2985: "Allterco Robotics (Shelly)"
};
function serviceUuidsOf(peripheral) {
  var _a, _b, _c, _d;
  const uuids = /* @__PURE__ */ new Set();
  for (const uuid of (_b = (_a = peripheral.advertisement) == null ? void 0 : _a.serviceUuids) != null ? _b : []) {
    uuids.add(String(uuid).toLowerCase());
  }
  for (const entry of (_d = (_c = peripheral.advertisement) == null ? void 0 : _c.serviceData) != null ? _d : []) {
    uuids.add(String(entry.uuid).toLowerCase());
  }
  return [...uuids];
}
function matchesServices(peripheral, services) {
  if (!services.length) {
    return true;
  }
  return serviceUuidsOf(peripheral).some((uuid) => services.includes(uuid));
}
function manufacturerIdOf(peripheral) {
  var _a;
  const data = (_a = peripheral.advertisement) == null ? void 0 : _a.manufacturerData;
  return Buffer.isBuffer(data) && data.length >= 2 ? data.readUInt16LE(0) : void 0;
}
function hasAdvertisedData(peripheral) {
  var _a;
  const adv = peripheral.advertisement;
  return !!adv && (!!((_a = adv.serviceData) == null ? void 0 : _a.length) || Buffer.isBuffer(adv.manufacturerData) && adv.manufacturerData.length > 0);
}
function serviceText(uuid) {
  const name = SERVICE_NAMES[uuid];
  return name ? `${uuid} (${name})` : uuid;
}
function manufacturerText(id) {
  const hex = `0x${id.toString(16).padStart(4, "0")}`;
  const name = MANUFACTURER_NAMES[id];
  return name ? `${name} (${hex})` : hex;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  hasAdvertisedData,
  manufacturerIdOf,
  manufacturerText,
  matchesServices,
  serviceText,
  serviceUuidsOf
});
//# sourceMappingURL=nearby.js.map
