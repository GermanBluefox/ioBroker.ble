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
var usedResources_exports = {};
__export(usedResources_exports, {
  bluetoothControllerUsers: () => bluetoothControllerUsers,
  registerUsedResource: () => registerUsedResource
});
module.exports = __toCommonJS(usedResources_exports);
const USED_RESOURCES_FEATURE = "CONTROLLER_USED_RESOURCES";
function supportsRegistry(adapter) {
  const resourceAdapter = adapter;
  return typeof resourceAdapter.supportsFeature === "function" && !!resourceAdapter.supportsFeature.call(adapter, USED_RESOURCES_FEATURE);
}
async function registerUsedResource(adapter, type, data) {
  var _a;
  const resourceAdapter = adapter;
  if (typeof resourceAdapter.registerUsedResource !== "function" || !supportsRegistry(adapter)) {
    return false;
  }
  try {
    await resourceAdapter.registerUsedResource.call(adapter, type, data);
    return true;
  } catch (err) {
    adapter.log.warn(
      `Cannot report the used ${type} ${JSON.stringify(data)} to js-controller: ${(_a = err == null ? void 0 : err.message) != null ? _a : err}`
    );
    return false;
  }
}
async function bluetoothControllerUsers(adapter) {
  var _a, _b;
  const result = /* @__PURE__ */ new Map();
  const resourceAdapter = adapter;
  if (typeof resourceAdapter.getHostUsedResources !== "function" || !supportsRegistry(adapter)) {
    return result;
  }
  try {
    const entries = await resourceAdapter.getHostUsedResources.call(adapter, "bluetooth");
    for (const entry of entries || []) {
      const hci = typeof ((_a = entry == null ? void 0 : entry.data) == null ? void 0 : _a.hci) === "string" ? entry.data.hci.trim().toLowerCase() : "";
      const instance = entry == null ? void 0 : entry.instance;
      if (!/^hci\d+$/.test(hci) || !instance || instance === adapter.namespace) {
        continue;
      }
      const users = result.get(hci) || [];
      if (!users.some((u) => u.instance === instance)) {
        users.push({ instance, running: entry.isBlocked !== false });
      }
      result.set(hci, users);
    }
  } catch (err) {
    adapter.log.debug(`Cannot read the used Bluetooth controllers: ${(_b = err == null ? void 0 : err.message) != null ? _b : err}`);
  }
  return result;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  bluetoothControllerUsers,
  registerUsedResource
});
//# sourceMappingURL=usedResources.js.map
