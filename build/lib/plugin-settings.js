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
var plugin_settings_exports = {};
__export(plugin_settings_exports, {
  SELECTABLE_PLUGINS: () => SELECTABLE_PLUGINS,
  enabledPluginNames: () => enabledPluginNames,
  migratePluginSettings: () => migratePluginSettings,
  pluginNames: () => pluginNames,
  withPlugins: () => withPlugins
});
module.exports = __toCommonJS(plugin_settings_exports);
const SELECTABLE_PLUGINS = ["xiaomi", "ruuvi-tag", "bthome"];
function pluginNames(value) {
  const names = Array.isArray(value) ? value : typeof value === "string" ? value.split(",") : [];
  return names.filter((name) => typeof name === "string").map((name) => name.trim().toLowerCase()).filter((name, i, all) => name !== "" && all.indexOf(name) === i);
}
function enabledPluginNames(pluginList, plugins) {
  return pluginNames([...pluginNames(pluginList), ...pluginNames(plugins)]);
}
function withPlugins(pluginList, plugins, added) {
  const list = pluginNames(pluginList);
  const further = pluginNames(plugins);
  for (const name of pluginNames(added)) {
    if (list.includes(name) || further.includes(name)) {
      continue;
    }
    (SELECTABLE_PLUGINS.includes(name) ? list : further).push(name);
  }
  return { pluginList: list.sort(), plugins: further.join(", ") };
}
function migratePluginSettings(pluginList, plugins) {
  if (!pluginNames(plugins).some((name) => SELECTABLE_PLUGINS.includes(name))) {
    return void 0;
  }
  return withPlugins(pluginList, "", pluginNames(plugins));
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  SELECTABLE_PLUGINS,
  enabledPluginNames,
  migratePluginSettings,
  pluginNames,
  withPlugins
});
//# sourceMappingURL=plugin-settings.js.map
