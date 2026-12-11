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
var hci_adapters_exports = {};
__export(hci_adapters_exports, {
  controllerDescription: () => controllerDescription,
  controllerLabel: () => controllerLabel,
  isMacAddress: () => isMacAddress,
  listHciControllers: () => listHciControllers,
  resolveHciId: () => resolveHciId
});
module.exports = __toCommonJS(hci_adapters_exports);
var import_node_fs = require("node:fs");
var import_hci_info = require("./hci-info");
const SYS_BLUETOOTH = "/sys/class/bluetooth";
const MAC_RE = /^[0-9a-f]{2}(?::[0-9a-f]{2}){5}$/i;
function readSysFile(path) {
  try {
    return (0, import_node_fs.readFileSync)(path, "utf8").trim();
  } catch {
    return "";
  }
}
function readSysInfo(id) {
  const result = { product: "", manufacturer: "", usbId: "", bus: "", address: "" };
  const base = `${SYS_BLUETOOTH}/hci${id}`;
  result.address = readSysFile(`${base}/address`).toUpperCase();
  let devicePath;
  try {
    devicePath = (0, import_node_fs.realpathSync)(`${base}/device`);
  } catch {
    return result;
  }
  const lower = devicePath.toLowerCase();
  if (lower.includes("/usb")) {
    result.bus = "USB";
    for (const dir of [devicePath, `${devicePath}/..`]) {
      result.product || (result.product = readSysFile(`${dir}/product`));
      result.manufacturer || (result.manufacturer = readSysFile(`${dir}/manufacturer`));
      const vendorId = readSysFile(`${dir}/idVendor`);
      const productId = readSysFile(`${dir}/idProduct`);
      if (!result.usbId && vendorId && productId) {
        result.usbId = `${vendorId}:${productId}`;
      }
    }
  } else if (/serial|tty|uart/.test(lower)) {
    result.bus = "UART";
  } else if (/mmc|sdio/.test(lower)) {
    result.bus = "SDIO";
  } else if (lower.includes("/pci")) {
    result.bus = "PCI";
  }
  return result;
}
function sysControllerIds() {
  try {
    if (!(0, import_node_fs.existsSync)(SYS_BLUETOOTH)) {
      return [];
    }
    return (0, import_node_fs.readdirSync)(SYS_BLUETOOTH).map((name) => /^hci(\d+)$/.exec(name)).filter((m) => !!m).map((m) => parseInt(m[1], 10));
  } catch {
    return [];
  }
}
async function listHciControllers(timers) {
  const controllers = /* @__PURE__ */ new Map();
  try {
    for (const info of await (0, import_hci_info.readHciInfos)(timers)) {
      controllers.set(info.devId, {
        id: info.devId,
        address: info.address.toUpperCase(),
        localName: info.name,
        product: "",
        manufacturer: "",
        usbId: "",
        bus: ""
      });
    }
  } catch {
  }
  for (const id of sysControllerIds()) {
    if (!controllers.has(id)) {
      controllers.set(id, {
        id,
        address: "",
        localName: "",
        product: "",
        manufacturer: "",
        usbId: "",
        bus: ""
      });
    }
  }
  for (const controller of controllers.values()) {
    const sys = readSysInfo(controller.id);
    controller.address || (controller.address = sys.address);
    controller.product = sys.product;
    controller.manufacturer = sys.manufacturer;
    controller.usbId = sys.usbId;
    controller.bus = sys.bus;
  }
  return [...controllers.values()].sort((a, b) => a.id - b.id);
}
function isMacAddress(value) {
  return typeof value === "string" && MAC_RE.test(value.trim());
}
async function resolveHciId(timers, value) {
  if (isMacAddress(value)) {
    const wanted = value.trim().toUpperCase();
    for (let attempt = 0; attempt < 2; attempt++) {
      const match = (await listHciControllers(timers)).find((c) => c.address === wanted);
      if (match) {
        return match.id;
      }
      if (attempt === 0) {
        await timers.delay(300);
      }
    }
    return -1;
  }
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  const n = parseInt(text.replace(/^hci/i, ""), 10);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}
function controllerLabel(controller) {
  const name = controller.product || controller.localName;
  return name ? `hci${controller.id} \xB7 ${name}` : `hci${controller.id}`;
}
function controllerDescription(controller) {
  const parts = [];
  if (controller.address) {
    parts.push(controller.address);
  }
  if (controller.bus) {
    parts.push(controller.usbId ? `${controller.bus} ${controller.usbId}` : controller.bus);
  }
  if (controller.manufacturer && !(controller.product || "").includes(controller.manufacturer)) {
    parts.push(controller.manufacturer);
  }
  if (controller.product && controller.localName && controller.localName !== controller.product) {
    parts.push(`"${controller.localName}"`);
  }
  return parts.join(" \xB7 ");
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  controllerDescription,
  controllerLabel,
  isMacAddress,
  listHciControllers,
  resolveHciId
});
//# sourceMappingURL=hci-adapters.js.map
