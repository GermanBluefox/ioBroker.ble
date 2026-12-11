import _default = require("./_default");
import bthome = require("./bthome");
import miFlora = require("./mi-flora");
import type { Plugin } from "./plugin";
import ruuviTag = require("./ruuvi-tag");
import xiaomi = require("./xiaomi");

export default [xiaomi, miFlora, ruuviTag, bthome, _default] as Plugin[];
