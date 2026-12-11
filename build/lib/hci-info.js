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
var hci_info_exports = {};
__export(hci_info_exports, {
  readHciInfos: () => readHciInfos
});
module.exports = __toCommonJS(hci_info_exports);
const HCI_COMMAND_PKT = 1;
const HCI_ACLDATA_PKT = 2;
const HCI_EVENT_PKT = 4;
const EVT_CMD_COMPLETE = 14;
const READ_BD_ADDR_OGF = 4;
const READ_BD_ADDR_OCF = 9;
const READ_LOCAL_NAME_OGF = 3;
const READ_LOCAL_NAME_OCF = 20;
function loadHciSocket() {
  try {
    const mod = require("@stoprocent/bluetooth-hci-socket");
    if (typeof mod.loadDriver !== "function") {
      return null;
    }
    return mod.loadDriver("native");
  } catch {
    return null;
  }
}
function makeCmd(ogf, ocf) {
  const op = ogf << 10 | ocf;
  const buf = Buffer.alloc(4);
  buf.writeUInt8(HCI_COMMAND_PKT, 0);
  buf.writeUInt16LE(op, 1);
  buf.writeUInt8(0, 3);
  return buf;
}
function makeFilter() {
  const filter = Buffer.alloc(14);
  const typeMask = 1 << HCI_COMMAND_PKT | 1 << HCI_EVENT_PKT | 1 << HCI_ACLDATA_PKT;
  filter.writeUInt32LE(typeMask, 0);
  filter.writeUInt32LE(1 << EVT_CMD_COMPLETE, 4);
  filter.writeUInt32LE(0, 8);
  filter.writeUInt16LE(0, 12);
  return filter;
}
function fmtMac(buf, off) {
  const out = [];
  for (let i = 5; i >= 0; i--) {
    out.push(buf[off + i].toString(16).padStart(2, "0"));
  }
  return out.join(":").toUpperCase();
}
function sanitizeName(raw) {
  const nul = raw.indexOf(0);
  const slice = nul >= 0 ? raw.slice(0, nul) : raw;
  const text = slice.toString("utf8");
  let end = text.length;
  while (end > 0) {
    const code = text.charCodeAt(end - 1);
    if (code >= 32 && code !== 127 && code !== 65533) {
      break;
    }
    end--;
  }
  return text.slice(0, end).trim();
}
const startedSockets = [];
function probe(Ctor, devId, timers, timeoutMs) {
  return new Promise((resolve) => {
    const s = new Ctor();
    startedSockets.push(s);
    let address = null;
    let name = null;
    let done = false;
    const own = {};
    const finish = (result) => {
      if (done) {
        return;
      }
      done = true;
      timers.clearTimeout(own.timer);
      try {
        s.stop();
      } catch {
      }
      s.removeAllListeners();
      s.on("error", () => {
      });
      resolve(result);
    };
    own.timer = timers.setTimeout(() => {
      finish(address ? { devId, address, name: name != null ? name : "" } : null);
    }, timeoutMs);
    s.on("error", () => finish(null));
    s.on("data", (data) => {
      if (data[0] !== HCI_EVENT_PKT || data[1] !== EVT_CMD_COMPLETE) {
        return;
      }
      const opcode = data.readUInt16LE(4);
      const ogf = opcode >> 10;
      const ocf = opcode & 1023;
      if (data[6] !== 0) {
        return;
      }
      if (ogf === READ_BD_ADDR_OGF && ocf === READ_BD_ADDR_OCF) {
        address = fmtMac(data, 7);
      } else if (ogf === READ_LOCAL_NAME_OGF && ocf === READ_LOCAL_NAME_OCF) {
        name = sanitizeName(data.slice(7, 7 + 248));
      }
      if (address !== null && name !== null) {
        finish({ devId, address, name });
      }
    });
    try {
      s.bindRaw(devId);
      s.setFilter(makeFilter());
      s.start();
      s.write(makeCmd(READ_BD_ADDR_OGF, READ_BD_ADDR_OCF));
      s.write(makeCmd(READ_LOCAL_NAME_OGF, READ_LOCAL_NAME_OCF));
    } catch {
      finish(null);
    }
  });
}
let inflight = null;
function readHciInfos(timers, timeoutMs = 1500) {
  if (!inflight) {
    inflight = doReadHciInfos(timers, timeoutMs).finally(() => {
      inflight = null;
    });
  }
  return inflight;
}
async function doReadHciInfos(timers, timeoutMs) {
  const Ctor = loadHciSocket();
  if (!Ctor) {
    return [];
  }
  let ids;
  try {
    const lister = new Ctor();
    ids = lister.getDeviceList().map((d) => d.devId);
  } catch {
    return [];
  }
  ids.sort((a, b) => a - b);
  const out = [];
  for (const devId of ids) {
    const info = await probe(Ctor, devId, timers, timeoutMs);
    if (info) {
      out.push(info);
    }
  }
  return out;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  readHciInfos
});
//# sourceMappingURL=hci-info.js.map
