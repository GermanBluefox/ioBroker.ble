/**
 * The plugins in the settings: the ones of the list (pluginList) and further names in a text field (plugins).
 * Older settings have only the text field.
 */

/** The plugins the settings offer in the list, in lower case as the settings store them */
export const SELECTABLE_PLUGINS: readonly string[] = ['xiaomi', 'ruuvi-tag', 'bthome'];

/**
 * Lower case plugin names of a setting
 *
 * @param value comma separated names, or a list of names
 */
export function pluginNames(value: unknown): string[] {
    const names = Array.isArray(value) ? value : typeof value === 'string' ? value.split(',') : [];
    return names
        .filter((name): name is string => typeof name === 'string')
        .map(name => name.trim().toLowerCase())
        .filter((name, i, all) => name !== '' && all.indexOf(name) === i);
}

/**
 * The plugins switched on in the settings
 *
 * @param pluginList the setting pluginList: the plugins selected in the list
 * @param plugins the setting plugins: further names, comma separated
 */
export function enabledPluginNames(pluginList: unknown, plugins: unknown): string[] {
    return pluginNames([...pluginNames(pluginList), ...pluginNames(plugins)]);
}

/**
 * The settings with more plugins: the ones the list offers go there, the others into the text field
 *
 * @param pluginList the setting pluginList
 * @param plugins the setting plugins
 * @param added the names of the plugins to switch on
 */
export function withPlugins(
    pluginList: unknown,
    plugins: unknown,
    added: string[],
): { pluginList: string[]; plugins: string } {
    const list = pluginNames(pluginList);
    const further = pluginNames(plugins);
    for (const name of pluginNames(added)) {
        if (list.includes(name) || further.includes(name)) {
            continue;
        }
        (SELECTABLE_PLUGINS.includes(name) ? list : further).push(name);
    }
    return { pluginList: list.sort(), plugins: further.join(', ') };
}

/**
 * Older settings list all plugins in the text field: the ones the list offers move there
 *
 * @param pluginList the setting pluginList
 * @param plugins the setting plugins
 * @returns the changed settings, or undefined when nothing moves
 */
export function migratePluginSettings(
    pluginList: unknown,
    plugins: unknown,
): { pluginList: string[]; plugins: string } | undefined {
    if (!pluginNames(plugins).some(name => SELECTABLE_PLUGINS.includes(name))) {
        return undefined;
    }
    return withPlugins(pluginList, '', pluginNames(plugins));
}
