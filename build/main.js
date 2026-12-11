"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var utils = __toESM(require("@iobroker/adapter-core"));
var import_node_child_process = require("node:child_process");
var import_node_net = require("node:net");
var path = __toESM(require("node:path"));
var import_ble_gateway_client = require("./lib/ble-gateway-client");
var import_device_management = require("./lib/device-management");
var import_global = require("./lib/global");
var import_hci_adapters = require("./lib/hci-adapters");
var import_i18n = require("./lib/i18n");
var import_iobroker_objects = require("./lib/iobroker-objects");
var import_nearby = require("./lib/nearby");
var import_object_cache = require("./lib/object-cache");
var import_plugin_settings = require("./lib/plugin-settings");
var import_scanProcessInterface = require("./lib/scanProcessInterface");
var import_usedResources = require("./lib/usedResources");
var import_plugins = __toESM(require("./plugins"));
let enabledPlugins;
let services = [];
let allowNewDevices = false;
let resetAllowNewDevicesTimeout;
function autoResetAllowNewDevices() {
  if (resetAllowNewDevicesTimeout) {
    clearTimeout(resetAllowNewDevicesTimeout);
  }
  resetAllowNewDevicesTimeout = setTimeout(() => {
    allowNewDevices = false;
    void import_global.Global.adapter.setState("options.allowNewDevices", false, true);
    resetAllowNewDevicesTimeout = void 0;
    import_global.Global.adapter.log.info("No longer accepting new devices (automatic timeout)");
  }, 5e3 * 60);
}
const ignoredNewDeviceIDs = /* @__PURE__ */ new Set();
let rssiUpdateInterval = 0;
let mode = "local";
let hciId = 0;
let connected = false;
let unloading = false;
let scanProcess;
let socket;
let gatewayClient;
let nearby;
const adapter = utils.adapter({
  name: "ble",
  // is called when databases are connected and adapter received configuration.
  // start here!
  ready: async () => {
    var _a;
    import_global.Global.adapter = adapter;
    import_global.Global.objectCache = new import_object_cache.ObjectCache(6e4);
    await import_global.Global.ensureInstanceObjects();
    import_global.Global.adapter.log.info(`loaded plugins: ${import_plugins.default.map((p) => p.name).join(", ")}`);
    const enabledPluginNames2 = configuredPlugins().concat("_default");
    enabledPlugins = import_plugins.default.filter((p) => enabledPluginNames2.indexOf(p.name.toLowerCase()) > -1);
    import_global.Global.adapter.log.info(`enabled plugins: ${enabledPlugins.map((p) => p.name).join(", ")}`);
    if (((_a = adapter.config.services) == null ? void 0 : _a.trim()) === "*") {
      services = [];
      import_global.Global.adapter.log.info(`monitoring all services`);
    } else {
      services = configuredServices().concat(...enabledPlugins.map((p) => p.advertisedServices)).map((s) => fixServiceName(s)).filter((s, i, all) => s !== "" && all.indexOf(s) === i);
      import_global.Global.adapter.log.info(
        services.length ? `monitored services: ${services.join(", ")}` : "monitoring all services"
      );
    }
    if (adapter.config.rssiThrottle != null) {
      rssiUpdateInterval = Math.max(0, Math.min(1e4, adapter.config.rssiThrottle));
    }
    adapter.subscribeStates("*");
    adapter.subscribeObjects("*");
    await adapter.setStateAsync("options.allowNewDevices", false, true);
    new import_device_management.BleDeviceManagement(adapter, { isUnloading: () => unloading, scanBlocker, scanNearby, addDevices });
    if (!process.env.TESTING) {
      const changes = {
        ...(0, import_plugin_settings.migratePluginSettings)(adapter.config.pluginList, adapter.config.plugins)
      };
      mode = await determineMode(changes);
      if (Object.keys(changes).length && await storeNative(changes)) {
        adapter.log.info(`Settings completed: ${JSON.stringify(changes)}. Restarting with them...`);
        return;
      }
      switch (mode) {
        case "gateway":
          startGatewaySubscription(adapter.config.gateway.trim());
          break;
        case "remote":
          connectToBLEServer();
          break;
        default:
          await startLocalScan();
          break;
      }
    }
  },
  // is called when adapter shuts down - callback has to be called under any circumstances!
  unload: (callback) => {
    unloading = true;
    adapter.removeAllListeners("message");
    try {
      scanProcess == null ? void 0 : scanProcess.kill();
    } catch {
    }
    socket == null ? void 0 : socket.destroy();
    if (gatewayClient) {
      const client = gatewayClient;
      gatewayClient = void 0;
      void Promise.race([
        client.destroy().catch(() => void 0),
        new Promise((resolve) => setTimeout(resolve, 1e3))
      ]).then(() => callback());
      return;
    }
    callback();
  },
  // is called if a subscribed object changes
  objectChange: (id, obj) => {
    if (obj) {
      import_global.Global.objectCache.updateObject(obj);
    } else {
      import_global.Global.objectCache.invalidateObject(id);
    }
  },
  // is called if a subscribed state changes
  stateChange: (id, state) => {
    gatewayClient == null ? void 0 : gatewayClient.handleStateChange(id, state);
    if (/options\.allowNewDevices$/.test(id) && state != void 0 && !state.ack) {
      if (typeof state.val === "boolean" && state.val !== allowNewDevices) {
        allowNewDevices = state.val;
        void import_global.Global.adapter.setState(id, state.val, true);
        import_global.Global.adapter.log.info(allowNewDevices ? "Now accepting new devices" : "No longer accepting new devices");
        if (allowNewDevices) {
          ignoredNewDeviceIDs.clear();
          autoResetAllowNewDevices();
        }
      }
    }
  },
  message: (obj) => {
    if (gatewayClient == null ? void 0 : gatewayClient.handleMessage(obj)) {
      return;
    }
    if (!(obj == null ? void 0 : obj.command) || obj.command.startsWith("dm:")) {
      return;
    }
    switch (obj.command) {
      case "listHciAdapters":
        void sendControllerList(obj);
        return;
      default:
        if (obj.callback) {
          adapter.sendTo(obj.from, obj.command, { error: "Unknown command!" }, obj.callback);
        }
        return;
    }
  }
});
const timers = {
  setTimeout: (callback, ms) => adapter.setTimeout(callback, ms),
  clearTimeout: (timer) => adapter.clearTimeout(timer),
  delay: (ms) => adapter.delay(ms)
};
function configuredPlugins() {
  return (0, import_plugin_settings.enabledPluginNames)(adapter.config.pluginList, adapter.config.plugins);
}
function configuredServices() {
  const value = (adapter.config.services || "").trim();
  return value === "*" ? [] : value.split(",").map((s) => fixServiceName(s)).filter((s) => s !== "");
}
async function determineMode(changes) {
  var _a, _b, _c, _d;
  const configured = adapter.config.mode;
  if (configured === "local" || configured === "gateway" || configured === "remote") {
    if (configured === "gateway" && !((_a = adapter.config.gateway) == null ? void 0 : _a.trim())) {
      adapter.log.error("No ble-gateway instance is selected in the settings, using the local Bluetooth adapter");
      return "local";
    }
    if (configured === "remote" && !((_b = adapter.config.server) == null ? void 0 : _b.trim())) {
      adapter.log.error(
        "No address of the scan server is set in the settings, using the local Bluetooth adapter"
      );
      return "local";
    }
    if (configured === "local") {
      const hciDevice2 = await hciDeviceByMac();
      if (hciDevice2) {
        changes.hciDevice = hciDevice2;
      }
    }
    return configured;
  }
  let gateway = ((_c = adapter.config.gateway) == null ? void 0 : _c.trim()) || "";
  let detected;
  if (gateway) {
    detected = "gateway";
  } else if ((_d = adapter.config.server) == null ? void 0 : _d.trim()) {
    detected = "remote";
  } else {
    gateway = await findGatewayOnThisHost();
    detected = gateway ? "gateway" : "local";
    if (gateway) {
      adapter.log.info(`${gateway} runs on this host and owns the Bluetooth adapter: using it as source`);
    }
  }
  adapter.config.gateway = gateway;
  adapter.log.info(`Bluetooth source: ${detected}`);
  changes.mode = detected;
  changes.gateway = gateway;
  const hciDevice = detected === "local" ? await hciDeviceByMac() : void 0;
  if (hciDevice) {
    changes.hciDevice = hciDevice;
  }
  return detected;
}
async function hciDeviceByMac() {
  var _a;
  const value = adapter.config.hciDevice;
  if (process.platform !== "linux" || (0, import_hci_adapters.isMacAddress)(value)) {
    return void 0;
  }
  const id = await (0, import_hci_adapters.resolveHciId)(timers, value);
  const address = (_a = (await (0, import_hci_adapters.listHciControllers)(timers)).find((c) => c.id === id)) == null ? void 0 : _a.address;
  if (address) {
    adapter.log.info(`The Bluetooth adapter hci${id} is stored by its MAC address ${address} from now on`);
  }
  return address || void 0;
}
async function storeNative(native) {
  var _a;
  try {
    await adapter.extendForeignObjectAsync(`system.adapter.${adapter.namespace}`, { native });
    return true;
  } catch (e) {
    adapter.log.warn(`Cannot store the settings: ${(_a = e == null ? void 0 : e.message) != null ? _a : e}`);
    return false;
  }
}
async function findGatewayOnThisHost() {
  var _a;
  try {
    const view = await adapter.getObjectViewAsync("system", "instance", {
      startkey: "system.adapter.ble-gateway.",
      endkey: "system.adapter.ble-gateway.\u9999"
    });
    for (const row of view.rows) {
      const common = (_a = row.value) == null ? void 0 : _a.common;
      if ((common == null ? void 0 : common.enabled) && common.host === adapter.host) {
        return row.id.slice("system.adapter.".length);
      }
    }
  } catch {
  }
  return "";
}
function setConnected(value) {
  connected = value;
  void adapter.setState("info.connection", value, true);
}
async function startLocalScan() {
  if (unloading) {
    return;
  }
  const id = await (0, import_hci_adapters.resolveHciId)(timers, adapter.config.hciDevice);
  if (id < 0) {
    adapter.log.error(
      `The Bluetooth adapter ${String(adapter.config.hciDevice)} is not connected to this host - select another one in the settings. Trying again in 1 minute.`
    );
    timers.setTimeout(() => void startLocalScan(), 6e4);
    return;
  }
  hciId = id;
  if (process.platform === "linux") {
    const others = (await (0, import_usedResources.bluetoothControllerUsers)(adapter)).get(`hci${hciId}`);
    if (others == null ? void 0 : others.length) {
      adapter.log.warn(
        `The Bluetooth adapter hci${hciId} is also used by ${others.map((u) => u.instance).join(", ")}. Select another adapter in the settings, or select "ble-gateway" as Bluetooth source to share it.`
      );
    }
  }
  startScanProcess();
}
function startScanProcess() {
  if (unloading) {
    return;
  }
  const args = ["-d", hciId.toString(), "-s", ...services];
  adapter.log.info(`starting scanner process on hci${hciId}...`);
  scanProcess = (0, import_node_child_process.fork)(path.join(__dirname, "scanProcess"), args, {
    stdio: ["pipe", "pipe", "pipe", "ipc"]
  }).on("exit", (code, signal) => {
    if (!unloading && !signal && code !== 0 && code !== import_scanProcessInterface.ScanExitCodes.RequireNobleFailed) {
      adapter.log.warn("scanner process crashed, restarting...");
      setImmediate(startScanProcess);
    } else {
      scanProcess = void 0;
    }
  });
  scanProcess.on("message", (0, import_scanProcessInterface.getMessageReviver)(handleMessage));
}
function sendToServer(message) {
  if (socket && !socket.destroyed) {
    socket.write(`${JSON.stringify(message)}
`);
  }
}
function connectToBLEServer() {
  if (unloading) {
    return;
  }
  const [host, port] = adapter.config.server.trim().split(":", 2);
  if (!host || !(+port > 0)) {
    adapter.log.error(`The address of the scan server "${adapter.config.server}" is invalid, use host:port`);
    return;
  }
  const current = new import_node_net.Socket();
  socket = current;
  const reviver = (0, import_scanProcessInterface.getMessageReviver)(handleMessage);
  let receiveBuffer = "";
  current.on("error", (err) => {
    adapter.log.warn(`Scan server ${adapter.config.server}: ${err.message}`);
  }).on("close", () => {
    setConnected(false);
    if (socket === current) {
      socket = void 0;
    }
    if (!unloading) {
      adapter.log.info("Disconnected from BLE server, connecting again in 10 seconds");
      timers.setTimeout(connectToBLEServer, 1e4);
    }
  }).on("connect", () => {
    adapter.log.info("Connected to BLE server");
    setConnected(true);
    sendToServer({ type: "setServices", services });
  }).on("data", (data) => {
    receiveBuffer += data.toString();
    let newlineIndex;
    while ((newlineIndex = receiveBuffer.indexOf("\n")) > -1) {
      const line = receiveBuffer.slice(0, newlineIndex);
      receiveBuffer = receiveBuffer.slice(newlineIndex + 1);
      try {
        const msg = JSON.parse(line);
        reviver(msg);
      } catch (e) {
        adapter.log.debug(`Invalid data from the BLE server: ${line} (${String(e)})`);
      }
    }
  });
  adapter.log.info(`connecting to BLE server ${host}:${port}...`);
  current.connect({ host, port: +port });
}
function startGatewaySubscription(gateway) {
  adapter.log.info(`receiving BLE advertisements through ${gateway}...`);
  gatewayClient = new import_ble_gateway_client.BleGatewayClient(adapter, gateway, (isConnected) => {
    setConnected(isConnected);
    void adapter.setState("info.driverState", isConnected ? "poweredOn" : "poweredOff", true);
  });
  gatewayClient.subscribe(
    "ble",
    services.length > 0 ? { serviceUuids: services } : {},
    (packet) => onPacket(packetToPeripheral(packet))
  ).catch((e) => adapter.log.warn(`subscribing at ${gateway} failed: ${e.message}`));
}
function packetToPeripheral(packet) {
  var _a, _b, _c;
  const id = packet.address.replace(/:/g, "");
  return {
    id,
    uuid: id,
    address: packet.address,
    addressType: packet.addressType,
    connectable: (_a = packet.connectable) != null ? _a : false,
    advertisement: {
      localName: packet.localName,
      txPowerLevel: packet.txPowerLevel,
      manufacturerData: packet.manufacturerData,
      serviceData: (_b = packet.serviceData) != null ? _b : [],
      serviceUuids: (_c = packet.serviceUuids) != null ? _c : [],
      serviceSolicitationUuids: []
    },
    rssi: packet.rssi,
    services: [],
    state: "disconnected"
  };
}
function handleMessage(message) {
  var _a;
  switch (message.type) {
    case "connected":
      setConnected(true);
      break;
    case "disconnected":
      setConnected(false);
      break;
    case "discover":
      onPacket(message.peripheral);
      break;
    case "driverState":
      void adapter.setState("info.driverState", message.driverState, true);
      if (message.driverState === "poweredOn" && scanProcess && process.platform === "linux") {
        void (0, import_usedResources.registerUsedResource)(adapter, "bluetooth", { hci: `hci${hciId}` });
      }
      break;
    case "error":
    // fall through
    case "fatal":
      handleScanProcessError(message.error);
      break;
    case "log":
      adapter.log[(_a = message.level) != null ? _a : "info"](message.message);
      break;
  }
}
async function sendControllerList(obj) {
  var _a, _b;
  if (!obj.callback) {
    return;
  }
  const current = (_a = obj.message) == null ? void 0 : _a.current;
  const legacyId = (typeof current === "number" || typeof current === "string") && current !== "" && !(0, import_hci_adapters.isMacAddress)(current) ? parseInt(String(current).replace(/^hci/i, ""), 10) : NaN;
  const language = await systemLanguage();
  const users = await (0, import_usedResources.bluetoothControllerUsers)(adapter);
  const list = [];
  for (const controller of await (0, import_hci_adapters.listHciControllers)(timers)) {
    const others = (_b = users.get(`hci${controller.id}`)) != null ? _b : [];
    const usedBy = others.length ? (0, import_i18n.t)(
      "Used by %s",
      others.map((u) => {
        var _a2;
        return u.running ? u.instance : `${u.instance} (${(_a2 = (0, import_i18n.t)("stopped")[language]) != null ? _a2 : "stopped"})`;
      }).join(", ")
    )[language] : "";
    list.push({
      value: controller.id === legacyId ? legacyId : controller.address || controller.id,
      label: others.length ? `${(0, import_hci_adapters.controllerLabel)(controller)} \u26A0` : (0, import_hci_adapters.controllerLabel)(controller),
      description: [(0, import_hci_adapters.controllerDescription)(controller), usedBy].filter(Boolean).join(" \xB7 ") || void 0,
      noTranslation: true
    });
  }
  if (!list.length) {
    list.push({ value: 0, label: "hci0", noTranslation: true }, { value: 1, label: "hci1", noTranslation: true });
  }
  adapter.sendTo(obj.from, obj.command, list, obj.callback);
}
async function systemLanguage() {
  var _a;
  try {
    const config = await adapter.getForeignObjectAsync("system.config");
    return ((_a = config == null ? void 0 : config.common) == null ? void 0 : _a.language) || "en";
  } catch {
    return "en";
  }
}
function scanBlocker() {
  if (nearby) {
    return "busy";
  }
  return connected ? null : "notReady";
}
function specificPluginFor(peripheral) {
  for (const plugin of [...enabledPlugins, ...import_plugins.default]) {
    if (plugin.name === "_default") {
      continue;
    }
    try {
      if (plugin.isHandling(peripheral)) {
        return plugin;
      }
    } catch {
    }
  }
  return void 0;
}
function setScanAll(on) {
  if (!services.length) {
    return;
  }
  const message = { type: "setServices", services: on ? [] : services };
  switch (mode) {
    case "local":
      scanProcess == null ? void 0 : scanProcess.send(message);
      break;
    case "remote":
      sendToServer(message);
      break;
    case "gateway":
      if (on) {
        gatewayClient == null ? void 0 : gatewayClient.subscribe("ble-scan", {}, (packet) => collectNearby(packetToPeripheral(packet)), 500).catch((e) => adapter.log.warn(`scanning through ${adapter.config.gateway}: ${e.message}`));
      } else {
        void (gatewayClient == null ? void 0 : gatewayClient.unsubscribe("ble-scan").catch(() => void 0));
      }
      break;
  }
}
function collectNearby(peripheral) {
  var _a, _b, _c, _d, _e;
  if (!nearby || !(peripheral == null ? void 0 : peripheral.address)) {
    return;
  }
  const key = peripheral.address.toLowerCase();
  const previous = nearby.get(key);
  const hasData = (0, import_nearby.hasAdvertisedData)(peripheral);
  nearby.set(key, {
    address: peripheral.address,
    name: ((_a = peripheral.advertisement) == null ? void 0 : _a.localName) || (previous == null ? void 0 : previous.name) || "",
    rssi: Math.max(peripheral.rssi, (_b = previous == null ? void 0 : previous.rssi) != null ? _b : -1e3),
    serviceUuids: [.../* @__PURE__ */ new Set([...(_c = previous == null ? void 0 : previous.serviceUuids) != null ? _c : [], ...(0, import_nearby.serviceUuidsOf)(peripheral)])],
    manufacturerId: (_d = (0, import_nearby.manufacturerIdOf)(peripheral)) != null ? _d : previous == null ? void 0 : previous.manufacturerId,
    hasData: hasData || !!(previous == null ? void 0 : previous.hasData),
    plugin: ((_e = specificPluginFor(peripheral)) == null ? void 0 : _e.name) || (previous == null ? void 0 : previous.plugin) || "",
    // Keep an advertisement with data, the objects of the device are created from it
    peripheral: hasData || !previous ? peripheral : previous.peripheral
  });
}
async function scanNearby(durationMs, onProgress) {
  const collector = /* @__PURE__ */ new Map();
  nearby = collector;
  adapter.log.info(`Scanning for all devices in range for ${Math.round(durationMs / 1e3)} s...`);
  setScanAll(true);
  try {
    const started = Date.now();
    while (Date.now() - started < durationMs && !unloading) {
      await adapter.delay(Math.min(1e3, durationMs - (Date.now() - started)));
      onProgress(Date.now() - started, collector.size);
    }
  } finally {
    nearby = void 0;
    setScanAll(false);
  }
  const found = [...collector.values()].filter((d) => d.hasData || adapter.config.allowEmptyDevices);
  adapter.log.info(`Scan finished: ${collector.size} device(s) in range, ${found.length} with data`);
  return found.sort(
    (a, b) => Number(!!b.plugin) - Number(!!a.plugin) || Number(!!b.name) - Number(!!a.name) || b.rssi - a.rssi
  );
}
async function addDevices(devices) {
  var _a, _b, _c;
  const receivingAll = services.length === 0;
  const newPlugins = [];
  const newServices = [];
  let allBecauseNoUuid = false;
  const enabledNames = new Set(enabledPlugins.map((p) => p.name.toLowerCase()));
  for (const device of devices) {
    const peripheral = device.peripheral;
    const plugin = specificPluginFor(peripheral);
    if (plugin && !enabledNames.has(plugin.name.toLowerCase())) {
      newPlugins.push(plugin);
      enabledNames.add(plugin.name.toLowerCase());
    }
    if (!receivingAll && !allBecauseNoUuid) {
      const filter = [
        ...services,
        ...newServices,
        ...newPlugins.flatMap((p) => p.advertisedServices.map((s) => fixServiceName(s)))
      ];
      if (!(0, import_nearby.matchesServices)(peripheral, filter)) {
        const dataUuids = ((_b = (_a = peripheral.advertisement) == null ? void 0 : _a.serviceData) != null ? _b : []).map((e) => fixServiceName(e.uuid));
        const uuids = dataUuids.length ? dataUuids : (0, import_nearby.serviceUuidsOf)(peripheral);
        if (uuids.length) {
          newServices.push(...uuids.filter((u, i) => !newServices.includes(u) && uuids.indexOf(u) === i));
        } else {
          allBecauseNoUuid = true;
        }
      }
    }
    ignoredNewDeviceIDs.delete(peripheral.address);
    await onDiscover(peripheral, { force: true, plugins: plugin ? [plugin, ...enabledPlugins] : enabledPlugins });
    adapter.log.info(`Added device ${peripheral.address}${plugin ? ` (plugin ${plugin.name})` : ""}`);
  }
  const native = {};
  if (newPlugins.length) {
    Object.assign(
      native,
      (0, import_plugin_settings.withPlugins)(
        adapter.config.pluginList,
        adapter.config.plugins,
        newPlugins.map((p) => p.name)
      )
    );
  }
  if (allBecauseNoUuid || receivingAll && newPlugins.length && ((_c = adapter.config.services) == null ? void 0 : _c.trim()) !== "*") {
    native.services = "*";
  } else if (newServices.length) {
    native.services = [...configuredServices(), ...newServices].join(", ");
  }
  if (Object.keys(native).length) {
    adapter.log.info(`Extending the settings: ${JSON.stringify(native)}`);
    await storeNative(native);
  }
  return { services: native.services, plugins: newPlugins.map((p) => p.name), allBecauseNoUuid };
}
function fixServiceName(name) {
  if (name == null) {
    return "";
  }
  name = name.trim();
  for (const char of ["\r", "\n", "	", " "]) {
    name = name.replace(char, "");
  }
  name = name.replace(/^0x/, "");
  return name.toLowerCase();
}
function onPacket(peripheral) {
  if (peripheral == null) {
    return;
  }
  collectNearby(peripheral);
  if (nearby && !(0, import_nearby.matchesServices)(peripheral, services)) {
    return;
  }
  void onDiscover(peripheral);
}
async function onDiscover(peripheral, options = {}) {
  var _a;
  if (peripheral == null) {
    return;
  }
  let serviceDataIsNotEmpty = false;
  let manufacturerDataIsNotEmpty = false;
  import_global.Global.adapter.log.debug(`discovered peripheral ${peripheral.address}`);
  import_global.Global.adapter.log.debug(`  has advertisement: ${peripheral.advertisement != null}`);
  if (peripheral.advertisement != null) {
    import_global.Global.adapter.log.debug(`  has serviceData: ${peripheral.advertisement.serviceData != null}`);
    if (peripheral.advertisement.serviceData != null) {
      import_global.Global.adapter.log.debug(`  serviceData = ${JSON.stringify(peripheral.advertisement.serviceData)}`);
      serviceDataIsNotEmpty = peripheral.advertisement.serviceData.length > 0;
    }
    import_global.Global.adapter.log.debug(`  has manufacturerData: ${peripheral.advertisement.manufacturerData != null}`);
    if (peripheral.advertisement.manufacturerData != null) {
      import_global.Global.adapter.log.debug(`  manufacturerData = ${peripheral.advertisement.manufacturerData.toString("hex")}`);
      manufacturerDataIsNotEmpty = peripheral.advertisement.manufacturerData.length > 0;
    }
  } else {
    return;
  }
  if (!adapter.config.allowEmptyDevices && !serviceDataIsNotEmpty && !manufacturerDataIsNotEmpty) {
    return;
  }
  const deviceId = peripheral.address;
  let plugin;
  for (const p of (_a = options.plugins) != null ? _a : enabledPlugins) {
    if (p.isHandling(peripheral)) {
      import_global.Global.adapter.log.debug(`plugin ${p.name} is handling ${deviceId}`);
      plugin = p;
      break;
    }
  }
  if (!plugin) {
    import_global.Global.adapter.log.warn(`no handling plugin found for peripheral ${peripheral.id}`);
    return;
  }
  if (!allowNewDevices && !options.force) {
    if (ignoredNewDeviceIDs.has(deviceId)) {
      return;
    }
    if (!await import_global.Global.objectCache.objectExists(`${import_global.Global.adapter.namespace}.${deviceId}.rssi`)) {
      ignoredNewDeviceIDs.add(deviceId);
      return;
    }
  }
  await (0, import_iobroker_objects.extendState)(`${deviceId}.rssi`, {
    id: "rssi",
    common: {
      role: "value.rssi",
      name: "signal strength (RSSI)",
      desc: "Signal strength of the device",
      type: "number",
      unit: "dBm",
      read: true,
      write: false
    },
    native: {}
  });
  const rssiState = await adapter.getStateAsync(`${deviceId}.rssi`);
  if (rssiState == null || // Allow updating the unchanged state because some people use it for presence detection
  rssiState.ts + rssiUpdateInterval < Date.now()) {
    import_global.Global.adapter.log.debug(`updating rssi state for ${deviceId}`);
    await adapter.setStateAsync(`${deviceId}.rssi`, peripheral.rssi, true);
  }
  const context = plugin.createContext(peripheral);
  const objects = plugin.defineObjects(context);
  const values = plugin.getValues(context);
  if (objects == null) {
    return;
  }
  await (0, import_iobroker_objects.extendDevice)(deviceId, peripheral, objects.device);
  if (objects.channels != null && objects.channels.length > 0) {
    await Promise.all(objects.channels.map((c) => (0, import_iobroker_objects.extendChannel)(`${deviceId}.${c.id}`, c)));
  }
  await Promise.all(objects.states.map((s) => (0, import_iobroker_objects.extendState)(`${deviceId}.${s.id}`, s)));
  if (values != null) {
    import_global.Global.adapter.log.debug(`${deviceId} > got values: ${JSON.stringify(values)}`);
    for (let [stateId, value] of Object.entries(values)) {
      stateId = stateId.replace(/[()]+/g, "").replace(" ", "_");
      const iobStateId = `${adapter.namespace}.${deviceId}.${stateId}`;
      if (await import_global.Global.objectCache.getObject(iobStateId) != null) {
        import_global.Global.adapter.log.debug(`setting state ${iobStateId}`);
        await adapter.setStateChangedAsync(iobStateId, value != null ? value : null, true);
      } else {
        import_global.Global.adapter.log.warn(`skipping state ${iobStateId} because the object does not exist`);
      }
    }
  } else {
    import_global.Global.adapter.log.debug(`${deviceId} > got no values`);
  }
}
function handleScanProcessError(err) {
  var _a, _b, _c;
  if (/compatible USB Bluetooth/.test(err.message) || /LIBUSB_ERROR_NOT_SUPPORTED/.test(err.message)) {
    terminate("No compatible BLE 4.0 hardware found!");
  } else if (/NODE_MODULE_VERSION/.test(err.message) && ((_a = adapter.supportsFeature) == null ? void 0 : _a.call(adapter, "CONTROLLER_NPM_AUTO_REBUILD"))) {
    terminate("A dependency requires a rebuild.", 13);
  } else if (err.message.includes(`The value of "offset" is out of range`)) {
    ((_b = adapter == null ? void 0 : adapter.log) != null ? _b : console).error(err.message);
  } else if (err.message.includes("EAFNOSUPPORT")) {
    terminate(
      "Unsupported Address Family (EAFNOSUPPORT). If ioBroker is running in a Docker container, make sure that the container uses host mode networking."
    );
  } else {
    ((_c = adapter == null ? void 0 : adapter.log) != null ? _c : console).error(err.message);
  }
}
function terminate(reason = "no reason given", exitCode = 11) {
  var _a;
  if (adapter) {
    adapter.log.error(`Terminating because ${reason}`);
    (_a = adapter.terminate) == null ? void 0 : _a.call(adapter, reason, exitCode);
  }
  return process.exit(exitCode);
}
//# sourceMappingURL=main.js.map
