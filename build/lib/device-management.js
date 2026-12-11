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
var device_management_exports = {};
__export(device_management_exports, {
  BleDeviceManagement: () => BleDeviceManagement
});
module.exports = __toCommonJS(device_management_exports);
var import_dm_utils = require("@iobroker/dm-utils");
var import_i18n = require("./i18n");
var import_nearby = require("./nearby");
const DEFAULT_SCAN_SECONDS = 10;
const CARD_VALUES = 4;
function svgIcon(path) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="${path}"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
const ICON_BLUETOOTH = svgIcon(
  "M17.71 7.71 12 2h-1v7.59L6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 11 14.41V22h1l5.71-5.71-4.3-4.29zM13 5.83l1.88 1.88L13 9.59zm1.88 10.46L13 18.17v-3.76z"
);
function stateName(deviceId, relId) {
  return relId.slice(deviceId.length + 1);
}
class BleDeviceManagement extends import_dm_utils.DeviceManagement {
  api;
  constructor(adapter, api) {
    super(adapter);
    this.api = api;
  }
  full(relId) {
    return `${this.adapter.namespace}.${relId}`;
  }
  /** The device objects of the instance and their state objects, keyed by the MAC address */
  async readDevices() {
    const result = /* @__PURE__ */ new Map();
    if (this.api.isUnloading()) {
      return result;
    }
    const ns = this.adapter.namespace;
    const range = { startkey: `${ns}.`, endkey: `${ns}.\u9999` };
    const devices = await this.adapter.getObjectViewAsync("system", "device", range);
    const states = await this.adapter.getObjectViewAsync("system", "state", range);
    for (const row of devices.rows) {
      if (row.value) {
        result.set(row.id.slice(ns.length + 1), { device: row.value, states: [] });
      }
    }
    for (const row of states.rows) {
      const relId = row.id.slice(ns.length + 1);
      const entry = result.get(relId.split(".")[0]);
      if (entry && row.value) {
        entry.states.push(row.value);
      }
    }
    for (const entry of result.values()) {
      entry.states.sort((a, b) => a._id.localeCompare(b._id));
    }
    return result;
  }
  getInstanceInfo() {
    return {
      apiVersion: "v3",
      identifierLabel: "MAC",
      actions: [
        {
          id: "scan",
          icon: "search",
          title: (0, import_i18n.t)("Scan for devices"),
          description: (0, import_i18n.t)("Scan for devices"),
          inputBefore: {
            label: (0, import_i18n.t)("Scan duration (s)", DEFAULT_SCAN_SECONDS),
            type: "number",
            // Admin does not fill in the default of instance actions yet: an empty field means the default
            defaultValue: DEFAULT_SCAN_SECONDS,
            allowEmptyValue: true,
            min: 3,
            max: 120,
            step: 1
          },
          handler: (context, options) => this.onScan(context, options == null ? void 0 : options.value)
        }
      ]
    };
  }
  async loadDevices(context) {
    const devices = await this.readDevices();
    context.setTotalDevices(devices.size);
    const sorted = [...devices.entries()].sort(
      ([a, da], [b, db]) => this.nameOf(a, da.device).localeCompare(this.nameOf(b, db.device), void 0, { numeric: true })
    );
    for (const [id, { device, states }] of sorted) {
      context.addDevice(this.deviceInfo(id, device, states));
    }
  }
  nameOf(id, device) {
    var _a;
    const name = (_a = device.common) == null ? void 0 : _a.name;
    if (typeof name === "string" && name.trim()) {
      return name;
    }
    if (name && typeof name === "object") {
      return name.en || Object.values(name)[0] || id;
    }
    return id.toUpperCase();
  }
  /** The states that carry values: all but the signal strength */
  valueStates(id, states) {
    return states.filter((s) => s._id !== this.full(`${id}.rssi`));
  }
  stateItem(id, state, wide = false) {
    const relId = state._id.slice(this.adapter.namespace.length + 1);
    const common = state.common;
    const name = typeof common.name === "string" && common.name !== relId ? common.name : stateName(id, relId);
    return {
      type: "state",
      oid: state._id,
      foreign: true,
      label: name,
      unit: common.unit,
      xs: 12,
      sm: wide ? 12 : 6
    };
  }
  deviceInfo(id, device, states) {
    const cardItems = {};
    this.valueStates(id, states).slice(0, CARD_VALUES).forEach((state, i) => {
      cardItems[`v${i}`] = this.stateItem(id, state, true);
    });
    return {
      id,
      identifier: id.toUpperCase(),
      name: this.nameOf(id, device),
      icon: ICON_BLUETOOTH,
      connectionType: "bluetooth",
      status: { rssi: { stateId: this.full(`${id}.rssi`) } },
      hasDetails: true,
      customInfo: Object.keys(cardItems).length ? { id, schema: { type: "panel", items: cardItems } } : void 0,
      actions: [
        {
          id: "rename",
          icon: "edit",
          description: (0, import_i18n.t)("Rename"),
          inputBefore: {
            label: (0, import_i18n.t)("Name"),
            type: "text",
            defaultValue: this.nameOf(id, device)
          },
          handler: (deviceId, _context, options) => this.onRename(deviceId, options == null ? void 0 : options.value)
        },
        {
          id: "delete",
          icon: "delete",
          description: (0, import_i18n.t)("Delete device"),
          confirmation: (0, import_i18n.t)("Delete device confirmation"),
          handler: (deviceId) => this.onDelete(deviceId)
        }
      ]
    };
  }
  async getDeviceDetails(id) {
    const entry = (await this.readDevices()).get(id);
    if (!entry) {
      return { error: `Unknown device ${id}` };
    }
    const native = entry.device.native || {};
    const items = {
      _values: { type: "header", text: (0, import_i18n.t)("Values"), size: 4, xs: 12 }
    };
    this.valueStates(id, entry.states).forEach((state, i) => {
      items[`v${i}`] = this.stateItem(id, state);
    });
    const rssi = await this.adapter.getStateAsync(`${id}.rssi`);
    Object.assign(items, {
      _device: { type: "header", text: (0, import_i18n.t)("Device"), size: 4, newLine: true, xs: 12 },
      mac: { type: "staticInfo", label: "MAC", data: id.toUpperCase(), xs: 12, sm: 6 },
      rssi: {
        type: "state",
        oid: this.full(`${id}.rssi`),
        foreign: true,
        label: (0, import_i18n.t)("Signal strength"),
        unit: "dBm",
        xs: 12,
        sm: 6
      },
      addressType: {
        type: "staticInfo",
        label: (0, import_i18n.t)("Address type"),
        data: typeof native.addressType === "string" ? native.addressType : "\u2014",
        xs: 12,
        sm: 6
      },
      connectable: {
        type: "staticInfo",
        label: (0, import_i18n.t)("Connectable"),
        data: native.connectable === void 0 ? "\u2014" : native.connectable ? "\u2713" : "\u2717",
        xs: 12,
        sm: 6
      },
      lastSeen: {
        type: "staticInfo",
        label: (0, import_i18n.t)("Last seen"),
        data: (rssi == null ? void 0 : rssi.ts) ? new Date(rssi.ts).toLocaleString() : "\u2014",
        xs: 12,
        sm: 6
      }
    });
    return { id, schema: { type: "panel", items } };
  }
  // ---------------------------------------------------------------------------------------------
  // Actions
  async onRename(id, value) {
    const name = typeof value === "string" ? value.trim() : "";
    if (!name) {
      return { refresh: "none" };
    }
    await this.adapter.extendObjectAsync(id, { common: { name } });
    return { refresh: "devices" };
  }
  async onDelete(id) {
    await this.adapter.delObjectAsync(id, { recursive: true });
    return { refresh: "devices" };
  }
  async onScan(context, seconds) {
    const blocker = this.api.scanBlocker();
    if (blocker) {
      await context.showMessage(
        blocker === "busy" ? (0, import_i18n.t)("A scan is already running") : (0, import_i18n.t)("Bluetooth is not ready")
      );
      return { refresh: false };
    }
    const durationMs = Math.max(3, Math.min(120, Number(seconds) || DEFAULT_SCAN_SECONDS)) * 1e3;
    const progress = await context.openProgress((0, import_i18n.t)("Scanning"), { value: 0, label: (0, import_i18n.t)("Devices found: %s", 0) });
    let pendingUpdate;
    const closeProgress = async () => {
      await pendingUpdate;
      await progress.close();
    };
    let found;
    try {
      found = await this.api.scanNearby(durationMs, (elapsedMs, count) => {
        if (pendingUpdate) {
          return;
        }
        pendingUpdate = progress.update({
          value: Math.min(100, Math.round(elapsedMs / durationMs * 100)),
          label: (0, import_i18n.t)("Devices found: %s", count)
        }).catch(() => void 0).finally(() => {
          pendingUpdate = void 0;
        });
      });
    } catch (e) {
      await closeProgress();
      await context.showMessage(e.message);
      return { refresh: false };
    }
    await closeProgress();
    const known = new Set([...(await this.readDevices()).keys()].map((id) => id.toLowerCase()));
    const fresh = found.filter((d) => !known.has(d.address.toLowerCase()));
    if (!fresh.length) {
      await context.showMessage((0, import_i18n.t)("No new devices found"));
      return { refresh: false };
    }
    const items = {
      _info: { type: "staticText", text: (0, import_i18n.t)("Select the devices to add"), xs: 12 }
    };
    const data = {};
    fresh.forEach((device, i) => {
      const facts = [
        device.plugin ? (0, import_i18n.t)("Plugin: %s", device.plugin) : (0, import_i18n.t)("Raw data only")
      ];
      if (device.serviceUuids.length) {
        facts.push((0, import_i18n.t)("Services: %s", device.serviceUuids.map(import_nearby.serviceText).join(", ")));
      }
      if (device.manufacturerId !== void 0) {
        facts.push((0, import_i18n.t)("Manufacturer: %s", (0, import_nearby.manufacturerText)(device.manufacturerId)));
      }
      items[`add_${i}`] = {
        type: "checkbox",
        label: `${device.name || "\u2014"} \xB7 ${device.address.toUpperCase()} \xB7 ${device.rssi} dBm`,
        noTranslation: true,
        newLine: true,
        xs: 12
      };
      items[`info_${i}`] = {
        type: "staticText",
        text: (0, import_i18n.join)(" \xB7 ", facts),
        xs: 12,
        style: { fontSize: "smaller", opacity: 0.7, marginTop: -8, paddingLeft: 32 }
      };
      data[`add_${i}`] = !!device.plugin;
    });
    const result = await context.showForm(
      { type: "panel", items },
      {
        data,
        title: (0, import_i18n.t)("Nearby devices"),
        buttons: ["apply", "cancel"],
        maxWidth: "md",
        ignoreApplyDisabled: true
      }
    );
    const selected = result ? fresh.filter((_d, i) => !!result[`add_${i}`]) : [];
    if (!selected.length) {
      return { refresh: false };
    }
    const changes = await this.api.addDevices(selected);
    const settings = [];
    if (changes.allBecauseNoUuid) {
      settings.push((0, import_i18n.t)("monitored services: %s", (0, import_i18n.t)("all services")));
    } else if (changes.services) {
      settings.push((0, import_i18n.t)("monitored services: %s", changes.services));
    }
    if (changes.plugins.length) {
      settings.push((0, import_i18n.t)("plugins: %s", changes.plugins.join(", ")));
    }
    await context.showMessage(
      settings.length ? (0, import_i18n.join)(" ", [(0, import_i18n.t)("Devices added: %s", selected.length), (0, import_i18n.t)("Settings extended: %s", (0, import_i18n.join)("; ", settings))]) : (0, import_i18n.t)("Devices added: %s", selected.length)
    );
    return { refresh: true };
  }
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  BleDeviceManagement
});
//# sourceMappingURL=device-management.js.map
