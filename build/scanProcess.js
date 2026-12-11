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
var import_net = require("net");
var import_misc = require("./lib/misc");
var import_scanProcessInterface = require("./lib/scanProcessInterface");
var import_yargs = __toESM(require("yargs"));
const argv = (0, import_yargs.default)(process.argv.slice(2)).env("IOB_BLE").strict().usage("ioBroker.ble scanner process\n\nUsage: $0 [options]").options({
  hciDevice: {
    alias: "-d",
    type: "number",
    desc: "Index of the HCI device to use for scanning",
    default: 0
  },
  services: {
    alias: "-s",
    type: "string",
    array: true,
    desc: "Which BLE services to scan for",
    default: []
  },
  listenInterface: {
    alias: "-i",
    type: "string",
    desc: "If not spawned as a child process, the interface to listen for TCP connections. Default: all interfaces."
  },
  listenPort: {
    alias: "-p",
    type: "number",
    desc: "If not spawned as a child process, the port to listen on.",
    default: 8734
  }
}).parseSync();
let noble;
let server;
let scanServices = argv.services;
const clients = /* @__PURE__ */ new Set();
function sendAsync(message, sendHandle, swallowErrors = true) {
  if (process.send) {
    return new Promise((resolve, reject) => {
      process.send(message, sendHandle, void 0, (err) => {
        if (err && !swallowErrors) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
  const promises = [...clients].map((client) => {
    return new Promise((resolve, reject) => {
      client.write(`${JSON.stringify(message)}
`, (err) => {
        if (err && !swallowErrors) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  });
  return Promise.all(promises).then(() => void 0);
}
Error.prototype.toJSON = function() {
  const ret = {
    type: "Error",
    name: this.name,
    message: this.message,
    stack: this.stack
  };
  for (const key of Object.keys(this)) {
    if (!ret[key]) {
      ret[key] = this[key];
    }
  }
  return ret;
};
process.on("uncaughtException", (error) => {
  void sendAsync({ type: "error", error });
});
process.on("unhandledRejection", (error) => {
  void sendAsync({
    type: "error",
    error: (
      // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
      error instanceof Error ? error : new Error(`${error}`)
    )
  });
});
process.on("message", (msg) => {
  handleMessage(msg);
});
function handleMessage(msg) {
  switch (msg.type) {
    case "startScanning":
      void startScanning();
      break;
    case "stopScanning":
      stopScanning();
      break;
    case "setServices":
      void setServices(Array.isArray(msg.services) ? msg.services.map(String) : []);
      break;
  }
}
function serializePeripheral(peripheral) {
  return (0, import_misc.pick)(peripheral, [
    "id",
    "uuid",
    "address",
    "addressType",
    "connectable",
    "advertisement",
    "rssi",
    "services",
    "state"
  ]);
}
function onDiscover(peripheral) {
  if (peripheral == void 0) {
    return;
  }
  void sendAsync({
    type: "discover",
    peripheral: serializePeripheral(peripheral)
  });
}
let isScanning = false;
async function startScanning() {
  if (isScanning) {
    return;
  }
  await sendAsync({ type: "connected" });
  await sendAsync({
    type: "log",
    message: scanServices.length ? `starting scan for services ${JSON.stringify(scanServices)}` : "starting scan for all devices"
  });
  noble.on("discover", onDiscover);
  await noble.startScanningAsync(scanServices, true);
  isScanning = true;
}
async function setServices(services) {
  if (JSON.stringify(services) === JSON.stringify(scanServices)) {
    return;
  }
  scanServices = services;
  if (!isScanning) {
    return;
  }
  try {
    await noble.stopScanningAsync();
    await noble.startScanningAsync(scanServices, true);
    await sendAsync({
      type: "log",
      level: "debug",
      message: scanServices.length ? `scanning for services ${JSON.stringify(scanServices)} now` : "scanning for all devices now"
    });
  } catch (error) {
    await sendAsync({ type: "error", error });
  }
}
function stopScanning() {
  if (!isScanning) {
    return;
  }
  noble.removeAllListeners("discover");
  void sendAsync({
    type: "log",
    message: `stopping scan`
  });
  noble.stopScanning();
  void sendAsync({ type: "disconnected" });
  isScanning = false;
}
function maybeStartServer() {
  if (process.send) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    server = (0, import_net.createServer)((socket) => {
      console.log("Client connected");
      clients.add(socket);
      let receiveBuffer = "";
      socket.on("data", (data) => {
        receiveBuffer += data.toString();
        let newlineIndex;
        while ((newlineIndex = receiveBuffer.indexOf("\n")) > -1) {
          const line = receiveBuffer.slice(0, newlineIndex);
          receiveBuffer = receiveBuffer.slice(newlineIndex + 1);
          try {
            handleMessage(JSON.parse(line));
          } catch {
            console.error(`Invalid command from the client: ${line}`);
          }
        }
      });
      socket.on("close", () => {
        console.log("Client disconnected");
        clients.delete(socket);
      });
    });
    server.maxConnections = 1;
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        reject(err);
      }
    });
    server.listen(
      {
        host: argv.listenInterface,
        port: argv.listenPort
      },
      () => {
        const address = server.address();
        console.log(`Server listening on tcp://${address.address}:${address.port}`);
        resolve();
      }
    );
  });
}
async function loadNoble() {
  process.env.NOBLE_HCI_DEVICE_ID = argv.hciDevice.toString();
  try {
    noble = require("@stoprocent/noble");
    if (typeof noble.on !== "function") {
      noble = noble({ extended: false });
    }
  } catch (error) {
    await sendAsync({ type: "fatal", error });
    process.exit(import_scanProcessInterface.ScanExitCodes.RequireNobleFailed);
  }
}
function main() {
  noble.on("stateChange", (state) => {
    switch (state) {
      case "poweredOn":
        void startScanning();
        break;
      case "poweredOff":
        stopScanning();
        break;
    }
    console.log(`driver state is ${state}`);
    void sendAsync({ type: "driverState", driverState: state });
  });
  if (noble.state === "poweredOn") {
    void startScanning();
  }
  void sendAsync({ type: "driverState", driverState: noble.state });
}
void (async () => {
  await loadNoble();
  await maybeStartServer();
  if (server) {
    server.once("connection", () => {
      main();
    });
  } else {
    main();
  }
})();
//# sourceMappingURL=scanProcess.js.map
