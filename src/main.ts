import * as utils from '@iobroker/adapter-core';
import { fork, type ChildProcess } from 'node:child_process';
import { Socket } from 'node:net';
import * as path from 'node:path';
import { BleGatewayClient, type BleGatewayPacket } from './lib/ble-gateway-client';
import { BleDeviceManagement } from './lib/device-management';
import { Global as _ } from './lib/global';
import {
    controllerDescription,
    controllerLabel,
    isMacAddress,
    listHciControllers,
    resolveHciId,
} from './lib/hci-adapters';
import { t } from './lib/i18n';
import { extendChannel, extendDevice, extendState } from './lib/iobroker-objects';
import { hasAdvertisedData, manufacturerIdOf, matchesServices, serviceUuidsOf, type NearbyDevice } from './lib/nearby';
import { ObjectCache } from './lib/object-cache';
import { enabledPluginNames, migratePluginSettings, withPlugins } from './lib/plugin-settings';
import {
    ScanExitCodes,
    getMessageReviver,
    type InboundMessage,
    type PeripheralInfo,
    type ScanMessage,
} from './lib/scanProcessInterface';
import type { AdapterTimers } from './lib/timers';
import { bluetoothControllerUsers, registerUsedResource } from './lib/usedResources';
// Load all registered plugins
import plugins from './plugins';
import type { Plugin } from './plugins/plugin';

/** Where the advertisements come from */
type SourceMode = 'local' | 'gateway' | 'remote';

let enabledPlugins: Plugin[];
let services: string[] = [];

/** Whether new devices may be recorded */
let allowNewDevices = false;
let resetAllowNewDevicesTimeout: NodeJS.Timeout | undefined;

function autoResetAllowNewDevices(): void {
    if (resetAllowNewDevicesTimeout) {
        clearTimeout(resetAllowNewDevicesTimeout);
    }

    // After 5 minutes, reset it to false
    resetAllowNewDevicesTimeout = setTimeout(() => {
        allowNewDevices = false;
        void _.adapter.setState('options.allowNewDevices', false, true);
        resetAllowNewDevicesTimeout = undefined;

        _.adapter.log.info('No longer accepting new devices (automatic timeout)');
    }, 5000 * 60);
}

/** Cache of new devices we already ignored */
const ignoredNewDeviceIDs = new Set<string>();

/** How frequent the RSSI of devices should be updated */
let rssiUpdateInterval = 0;

let mode: SourceMode = 'local';
/** Number N of the controller hciN the local scan process uses */
let hciId = 0;
/** Whether advertisements are being received (the state info.connection) */
let connected = false;
let unloading = false;

/** A reference to the scanning process */
let scanProcess: ChildProcess | undefined;
/** The connection to the scan server on another computer */
let socket: Socket | undefined;
/** Receives the advertisements from a ble-gateway instance instead of scanning ourselves */
let gatewayClient: BleGatewayClient | undefined;
/** The devices a scan of the device manager received, keyed by the lower case MAC address; set while it runs */
let nearby: Map<string, NearbyDevice> | undefined;

// Adapter-Objekt erstellen
const adapter = utils.adapter({
    name: 'ble',
    // is called when databases are connected and adapter received configuration.
    // start here!
    ready: async () => {
        // Adapter-Instanz global machen
        _.adapter = adapter;

        // Cache objects for 1 minute
        _.objectCache = new ObjectCache(60000);

        // Workaround für fehlende InstanceObjects nach update
        await _.ensureInstanceObjects();

        // Plugins laden
        _.adapter.log.info(`loaded plugins: ${plugins.map(p => p.name).join(', ')}`);
        const enabledPluginNames = configuredPlugins().concat('_default');
        enabledPlugins = plugins.filter(p => enabledPluginNames.indexOf(p.name.toLowerCase()) > -1);
        _.adapter.log.info(`enabled plugins: ${enabledPlugins.map(p => p.name).join(', ')}`);

        // Bring the monitored service names into the correct form
        if (adapter.config.services?.trim() === '*') {
            services = [];
            _.adapter.log.info(`monitoring all services`);
        } else {
            services = configuredServices()
                .concat(...enabledPlugins.map(p => p.advertisedServices)) // concat with plugin-defined ones
                .map(s => fixServiceName(s)) // cleanup the names
                .filter((s, i, all) => s !== '' && all.indexOf(s) === i); // no empty names and no duplicates
            _.adapter.log.info(
                services.length ? `monitored services: ${services.join(', ')}` : 'monitoring all services',
            );
        }

        // Limit RSSI updates
        if (adapter.config.rssiThrottle != null) {
            rssiUpdateInterval = Math.max(0, Math.min(10000, adapter.config.rssiThrottle));
        }
        // monitor our own states and objects
        adapter.subscribeStates('*');
        adapter.subscribeObjects('*');

        // Beim Start des Adapters sicher stellen, dass keine neuen Geräte erfasst werden,
        // bis der User es explizit erlaubt.
        await adapter.setStateAsync('options.allowNewDevices', false, true);

        // The tab "Devices" of the settings
        // It registers its own message handler, which answers the messages dm:*
        new BleDeviceManagement(adapter, { isUnloading: () => unloading, scanBlocker, scanNearby, addDevices });

        // And start scanning
        if (!process.env.TESTING) {
            // Settings of older versions are completed once: js-controller restarts the instance with them
            const changes: Partial<ioBroker.AdapterConfig> = {
                ...migratePluginSettings(adapter.config.pluginList, adapter.config.plugins),
            };
            mode = await determineMode(changes);
            if (Object.keys(changes).length && (await storeNative(changes))) {
                adapter.log.info(`Settings completed: ${JSON.stringify(changes)}. Restarting with them...`);
                return;
            }
            switch (mode) {
                case 'gateway':
                    startGatewaySubscription(adapter.config.gateway.trim());
                    break;
                case 'remote':
                    connectToBLEServer();
                    break;
                default:
                    await startLocalScan();
                    break;
            }
        }
    },

    // is called when adapter shuts down - callback has to be called under any circumstances!
    unload: callback => {
        unloading = true;
        // The admin may still ask (e.g. for the devices) while the instance stops: the answer cannot be sent anymore
        adapter.removeAllListeners('message');
        try {
            scanProcess?.kill();
        } catch {
            // the process may already be gone
        }
        socket?.destroy();
        if (gatewayClient) {
            // Unsubscribe, so the gateway stops forwarding right away. It also
            // drops our subscription on its own once our alive state is false.
            const client = gatewayClient;
            gatewayClient = undefined;
            void Promise.race([
                client.destroy().catch(() => undefined),
                new Promise(resolve => setTimeout(resolve, 1000)),
            ]).then(() => callback());
            return;
        }
        callback();
    },

    // is called if a subscribed object changes
    objectChange: (id, obj) => {
        if (obj) {
            // it has just been changed, so update the cached object
            _.objectCache.updateObject(obj);
        } else {
            // it has been deleted, so delete it from the cache
            _.objectCache.invalidateObject(id);
        }
    },

    // is called if a subscribed state changes
    stateChange: (id, state) => {
        // The gateway's alive state: re-subscribes when the gateway restarts
        gatewayClient?.handleStateChange(id, state);
        if (/options\.allowNewDevices$/.test(id) && state != undefined && !state.ack) {
            if (typeof state.val === 'boolean' && state.val !== allowNewDevices) {
                allowNewDevices = state.val;
                // ACK the state change
                void _.adapter.setState(id, state.val, true);
                _.adapter.log.info(allowNewDevices ? 'Now accepting new devices' : 'No longer accepting new devices');

                if (allowNewDevices) {
                    // Whenever allowNewDevices is set to true,
                    // forget all devices we previously ignored
                    ignoredNewDeviceIDs.clear();
                    // Clear or restart the auto-reset timer
                    autoResetAllowNewDevices();
                }
            }
        }
    },

    message: obj => {
        // Advertisements pushed by the ble-gateway
        if (gatewayClient?.handleMessage(obj)) {
            return;
        }
        // The device manager answers its messages itself
        if (!obj?.command || obj.command.startsWith('dm:')) {
            return;
        }
        switch (obj.command) {
            case 'listHciAdapters':
                void sendControllerList(obj);
                return;
            default:
                if (obj.callback) {
                    adapter.sendTo(obj.from, obj.command, { error: 'Unknown command!' }, obj.callback);
                }
                return;
        }
    },
});

/** The timer functions of the adapter: js-controller clears them when the adapter stops */
const timers: AdapterTimers = {
    setTimeout: (callback, ms) => adapter.setTimeout(callback, ms),
    clearTimeout: timer => adapter.clearTimeout(timer),
    delay: ms => adapter.delay(ms),
};

/** The plugin names of the settings, in lower case */
function configuredPlugins(): string[] {
    return enabledPluginNames(adapter.config.pluginList, adapter.config.plugins);
}

/** The services of the settings, without the ones of the plugins */
function configuredServices(): string[] {
    const value = (adapter.config.services || '').trim();
    return value === '*'
        ? []
        : value
              .split(',')
              .map(s => fixServiceName(s))
              .filter(s => s !== '');
}

// ---- Bluetooth source -------------------------------------------------------------------------

/**
 * The selected Bluetooth source. Settings of older versions and new instances have none: then it is derived from
 * the other settings - or a running ble-gateway on this host is used, which owns the Bluetooth adapter - and stored.
 *
 * @param changes receives the settings to store
 */
async function determineMode(changes: Partial<ioBroker.AdapterConfig>): Promise<SourceMode> {
    const configured = adapter.config.mode;
    if (configured === 'local' || configured === 'gateway' || configured === 'remote') {
        if (configured === 'gateway' && !adapter.config.gateway?.trim()) {
            adapter.log.error('No ble-gateway instance is selected in the settings, using the local Bluetooth adapter');
            return 'local';
        }
        if (configured === 'remote' && !adapter.config.server?.trim()) {
            adapter.log.error(
                'No address of the scan server is set in the settings, using the local Bluetooth adapter',
            );
            return 'local';
        }
        if (configured === 'local') {
            const hciDevice = await hciDeviceByMac();
            if (hciDevice) {
                changes.hciDevice = hciDevice;
            }
        }
        return configured;
    }

    let gateway = adapter.config.gateway?.trim() || '';
    let detected: SourceMode;
    if (gateway) {
        detected = 'gateway';
    } else if (adapter.config.server?.trim()) {
        detected = 'remote';
    } else {
        gateway = await findGatewayOnThisHost();
        detected = gateway ? 'gateway' : 'local';
        if (gateway) {
            adapter.log.info(`${gateway} runs on this host and owns the Bluetooth adapter: using it as source`);
        }
    }
    adapter.config.gateway = gateway;
    adapter.log.info(`Bluetooth source: ${detected}`);
    // Store it, so the settings show it
    changes.mode = detected;
    changes.gateway = gateway;
    const hciDevice = detected === 'local' ? await hciDeviceByMac() : undefined;
    if (hciDevice) {
        changes.hciDevice = hciDevice;
    }
    return detected;
}

/**
 * The MAC address of the Bluetooth adapter, when the settings name it by its number as older versions did.
 * The number hciX can change after a reboot, and the settings cannot show the number 0 as selected.
 */
async function hciDeviceByMac(): Promise<string | undefined> {
    const value = adapter.config.hciDevice;
    if (process.platform !== 'linux' || isMacAddress(value)) {
        return undefined;
    }
    const id = await resolveHciId(timers, value);
    const address = (await listHciControllers(timers)).find(c => c.id === id)?.address;
    if (address) {
        adapter.log.info(`The Bluetooth adapter hci${id} is stored by its MAC address ${address} from now on`);
    }
    return address || undefined;
}

/**
 * Changes the settings of this instance. js-controller restarts the instance then.
 *
 * @param native the changed settings
 * @returns whether they are stored
 */
async function storeNative(native: Partial<ioBroker.AdapterConfig>): Promise<boolean> {
    try {
        await adapter.extendForeignObjectAsync(`system.adapter.${adapter.namespace}`, { native });
        return true;
    } catch (e: any) {
        adapter.log.warn(`Cannot store the settings: ${e?.message ?? e}`);
        return false;
    }
}

/** An enabled ble-gateway instance on this host, e.g. "ble-gateway.0", or '' */
async function findGatewayOnThisHost(): Promise<string> {
    try {
        const view = await adapter.getObjectViewAsync('system', 'instance', {
            startkey: 'system.adapter.ble-gateway.',
            endkey: 'system.adapter.ble-gateway.香',
        });
        for (const row of view.rows) {
            const common = row.value?.common as ioBroker.InstanceCommon | undefined;
            if (common?.enabled && common.host === adapter.host) {
                return row.id.slice('system.adapter.'.length);
            }
        }
    } catch {
        // no gateway then
    }
    return '';
}

function setConnected(value: boolean): void {
    connected = value;
    void adapter.setState('info.connection', value, true);
}

// ---- Local scan process -----------------------------------------------------------------------

async function startLocalScan(): Promise<void> {
    if (unloading) {
        return;
    }
    const id = await resolveHciId(timers, adapter.config.hciDevice);
    if (id < 0) {
        adapter.log.error(
            `The Bluetooth adapter ${String(adapter.config.hciDevice)} is not connected to this host - ` +
                'select another one in the settings. Trying again in 1 minute.',
        );
        timers.setTimeout(() => void startLocalScan(), 60000);
        return;
    }
    hciId = id;
    if (process.platform === 'linux') {
        // Two programs scanning on one adapter disturb each other
        const others = (await bluetoothControllerUsers(adapter)).get(`hci${hciId}`);
        if (others?.length) {
            adapter.log.warn(
                `The Bluetooth adapter hci${hciId} is also used by ${others.map(u => u.instance).join(', ')}. ` +
                    'Select another adapter in the settings, or select "ble-gateway" as Bluetooth source to share it.',
            );
        }
    }
    startScanProcess();
}

function startScanProcess(): void {
    if (unloading) {
        return;
    }
    const args: string[] = ['-d', hciId.toString(), '-s', ...services];
    adapter.log.info(`starting scanner process on hci${hciId}...`);
    scanProcess = fork(path.join(__dirname, 'scanProcess'), args, {
        stdio: ['pipe', 'pipe', 'pipe', 'ipc'],
    }).on('exit', (code, signal) => {
        if (!unloading && !signal && code !== 0 && code !== ScanExitCodes.RequireNobleFailed) {
            adapter.log.warn('scanner process crashed, restarting...');
            setImmediate(startScanProcess);
        } else {
            scanProcess = undefined;
        }
    });
    scanProcess.on('message', getMessageReviver(handleMessage));
}

// ---- Scan server on another computer ----------------------------------------------------------

function sendToServer(message: InboundMessage): void {
    if (socket && !socket.destroyed) {
        socket.write(`${JSON.stringify(message)}\n`);
    }
}

function connectToBLEServer(): void {
    if (unloading) {
        return;
    }
    const [host, port] = adapter.config.server.trim().split(':', 2);
    if (!host || !(+port > 0)) {
        adapter.log.error(`The address of the scan server "${adapter.config.server}" is invalid, use host:port`);
        return;
    }
    const current = new Socket();
    socket = current;

    const reviver = getMessageReviver(handleMessage);
    let receiveBuffer = '';

    current
        .on('error', err => {
            adapter.log.warn(`Scan server ${adapter.config.server}: ${err.message}`);
        })
        .on('close', () => {
            setConnected(false);
            if (socket === current) {
                socket = undefined;
            }
            if (!unloading) {
                adapter.log.info('Disconnected from BLE server, connecting again in 10 seconds');
                timers.setTimeout(connectToBLEServer, 10000);
            }
        })
        .on('connect', () => {
            adapter.log.info('Connected to BLE server');
            setConnected(true);
            // Servers of older versions ignore it and scan for the services of their command line
            sendToServer({ type: 'setServices', services });
        })
        .on('data', data => {
            // Each message ends with a newline. We might receive multiple messages at once,
            // and we might also receive incomplete messages.
            receiveBuffer += data.toString();
            let newlineIndex: number;
            while ((newlineIndex = receiveBuffer.indexOf('\n')) > -1) {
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

// ---- ble-gateway ------------------------------------------------------------------------------

function startGatewaySubscription(gateway: string): void {
    adapter.log.info(`receiving BLE advertisements through ${gateway}...`);
    gatewayClient = new BleGatewayClient(adapter, gateway, isConnected => {
        setConnected(isConnected);
        // The gateway owns the bluetooth driver; it answers only while it is powered on.
        void adapter.setState('info.driverState', isConnected ? 'poweredOn' : 'poweredOff', true);
    });
    // Same selection as the local scan: the monitored services, or everything.
    // Like noble, the gateway matches advertised service UUIDs and service data UUIDs.
    gatewayClient
        .subscribe('ble', services.length > 0 ? { serviceUuids: services } : {}, packet =>
            onPacket(packetToPeripheral(packet)),
        )
        .catch((e: Error) => adapter.log.warn(`subscribing at ${gateway} failed: ${e.message}`));
}

/**
 * Converts a ble-gateway packet into the shape the scan process delivers
 *
 * @param packet the packet of the gateway
 */
function packetToPeripheral(packet: BleGatewayPacket): PeripheralInfo {
    // noble uses the MAC address without colons as id on Linux
    const id = packet.address.replace(/:/g, '');
    return {
        id,
        uuid: id,
        address: packet.address,
        addressType: packet.addressType as PeripheralInfo['addressType'],
        connectable: packet.connectable ?? false,
        advertisement: {
            localName: packet.localName as string,
            txPowerLevel: packet.txPowerLevel as number,
            manufacturerData: packet.manufacturerData as Buffer,
            serviceData: packet.serviceData ?? [],
            serviceUuids: packet.serviceUuids ?? [],
            serviceSolicitationUuids: [],
        },
        rssi: packet.rssi,
        services: [],
        state: 'disconnected',
    };
}

function handleMessage(message: ScanMessage): void {
    switch (message.type) {
        case 'connected':
            setConnected(true);
            break;
        case 'disconnected':
            setConnected(false);
            break;
        case 'discover':
            onPacket(message.peripheral);
            break;
        case 'driverState':
            void adapter.setState('info.driverState', message.driverState, true);
            // The local scan process (not a remote BLE server) uses the HCI device of this host
            if (message.driverState === 'poweredOn' && scanProcess && process.platform === 'linux') {
                void registerUsedResource(adapter, 'bluetooth', { hci: `hci${hciId}` });
            }
            break;
        case 'error': // fall through
        case 'fatal':
            handleScanProcessError(message.error);
            break;
        case 'log':
            adapter.log[message.level ?? 'info'](message.message);
            break;
    }
}

// ---- Settings: list of the Bluetooth adapters ---------------------------------------------------

/**
 * Answers the selection of the Bluetooth adapter in the settings
 *
 * @param obj the message; `message.current` is the current setting
 */
async function sendControllerList(obj: ioBroker.Message): Promise<void> {
    if (!obj.callback) {
        return;
    }
    const current = (obj.message as { current?: unknown } | undefined)?.current;
    // Settings of older versions store the number N of hciN: that entry keeps the number, so it is shown as selected
    const legacyId =
        (typeof current === 'number' || typeof current === 'string') && current !== '' && !isMacAddress(current)
            ? parseInt(String(current).replace(/^hci/i, ''), 10)
            : NaN;
    const language = await systemLanguage();
    const users = await bluetoothControllerUsers(adapter);
    const list: { value: string | number; label: string; description?: string; noTranslation: boolean }[] = [];
    for (const controller of await listHciControllers(timers)) {
        const others = users.get(`hci${controller.id}`) ?? [];
        const usedBy = others.length
            ? t(
                  'Used by %s',
                  others
                      .map(u => (u.running ? u.instance : `${u.instance} (${t('stopped')[language] ?? 'stopped'})`))
                      .join(', '),
              )[language]
            : '';
        list.push({
            value: controller.id === legacyId ? legacyId : controller.address || controller.id,
            label: others.length ? `${controllerLabel(controller)} ⚠` : controllerLabel(controller),
            description: [controllerDescription(controller), usedBy].filter(Boolean).join(' · ') || undefined,
            noTranslation: true,
        });
    }
    if (!list.length) {
        // Not readable (e.g. not Linux): offer the usual numbers
        list.push({ value: 0, label: 'hci0', noTranslation: true }, { value: 1, label: 'hci1', noTranslation: true });
    }
    adapter.sendTo(obj.from, obj.command, list, obj.callback);
}

async function systemLanguage(): Promise<ioBroker.Languages> {
    try {
        const config = await adapter.getForeignObjectAsync('system.config');
        return (config?.common?.language as ioBroker.Languages) || 'en';
    } catch {
        return 'en';
    }
}

// ---- Scan of the device manager ---------------------------------------------------------------

function scanBlocker(): 'notReady' | 'busy' | null {
    if (nearby) {
        return 'busy';
    }
    return connected ? null : 'notReady';
}

/**
 * The plugin that understands the data of a peripheral; an enabled one first (e.g. the alias "mi-flora")
 *
 * @param peripheral the peripheral
 */
function specificPluginFor(peripheral: PeripheralInfo): Plugin | undefined {
    for (const plugin of [...enabledPlugins, ...plugins]) {
        if (plugin.name === '_default') {
            continue;
        }
        try {
            if (plugin.isHandling(peripheral)) {
                return plugin;
            }
        } catch {
            // not this one
        }
    }
    return undefined;
}

/** Receive all devices in range (not only the monitored services) while a scan of the device manager runs */
function setScanAll(on: boolean): void {
    if (!services.length) {
        // everything is received anyway
        return;
    }
    const message: InboundMessage = { type: 'setServices', services: on ? [] : services };
    switch (mode) {
        case 'local':
            scanProcess?.send(message);
            break;
        case 'remote':
            sendToServer(message);
            break;
        case 'gateway':
            if (on) {
                // A second subscription for everything. It only fills the list of the scan, the monitored
                // devices still come through the first one.
                gatewayClient
                    ?.subscribe('ble-scan', {}, packet => collectNearby(packetToPeripheral(packet)), 500)
                    .catch((e: Error) => adapter.log.warn(`scanning through ${adapter.config.gateway}: ${e.message}`));
            } else {
                void gatewayClient?.unsubscribe('ble-scan').catch(() => undefined);
            }
            break;
    }
}

function collectNearby(peripheral: PeripheralInfo): void {
    if (!nearby || !peripheral?.address) {
        return;
    }
    const key = peripheral.address.toLowerCase();
    const previous = nearby.get(key);
    const hasData = hasAdvertisedData(peripheral);
    nearby.set(key, {
        address: peripheral.address,
        name: peripheral.advertisement?.localName || previous?.name || '',
        rssi: Math.max(peripheral.rssi, previous?.rssi ?? -1000),
        serviceUuids: [...new Set([...(previous?.serviceUuids ?? []), ...serviceUuidsOf(peripheral)])],
        manufacturerId: manufacturerIdOf(peripheral) ?? previous?.manufacturerId,
        hasData: hasData || !!previous?.hasData,
        plugin: specificPluginFor(peripheral)?.name || previous?.plugin || '',
        // Keep an advertisement with data, the objects of the device are created from it
        peripheral: hasData || !previous ? peripheral : previous.peripheral,
    });
}

async function scanNearby(
    durationMs: number,
    onProgress: (elapsedMs: number, found: number) => void,
): Promise<NearbyDevice[]> {
    const collector = new Map<string, NearbyDevice>();
    nearby = collector;
    adapter.log.info(`Scanning for all devices in range for ${Math.round(durationMs / 1000)} s...`);
    setScanAll(true);
    try {
        const started = Date.now();
        while (Date.now() - started < durationMs && !unloading) {
            await adapter.delay(Math.min(1000, durationMs - (Date.now() - started)));
            onProgress(Date.now() - started, collector.size);
        }
    } finally {
        nearby = undefined;
        setScanAll(false);
    }
    const found = [...collector.values()].filter(d => d.hasData || adapter.config.allowEmptyDevices);
    adapter.log.info(`Scan finished: ${collector.size} device(s) in range, ${found.length} with data`);
    // Devices a plugin understands first, then the named ones: unnamed ones are mostly phones and computers
    return found.sort(
        (a, b) => Number(!!b.plugin) - Number(!!a.plugin) || Number(!!b.name) - Number(!!a.name) || b.rssi - a.rssi,
    );
}

/**
 * Records the devices and extends the settings, so that they are recorded from now on.
 *
 * @param devices the devices of a scan
 */
async function addDevices(
    devices: NearbyDevice[],
): Promise<{ services?: string; plugins: string[]; allBecauseNoUuid: boolean }> {
    // Nothing configured and no plugin means all services. A new plugin would narrow it to the plugin services.
    const receivingAll = services.length === 0;
    const newPlugins: Plugin[] = [];
    const newServices: string[] = [];
    let allBecauseNoUuid = false;
    const enabledNames = new Set(enabledPlugins.map(p => p.name.toLowerCase()));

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
                ...newPlugins.flatMap(p => p.advertisedServices.map(s => fixServiceName(s))),
            ];
            if (!matchesServices(peripheral, filter)) {
                // The service data carries the values, so its UUID is preferred
                const dataUuids = (peripheral.advertisement?.serviceData ?? []).map(e => fixServiceName(e.uuid));
                const uuids = dataUuids.length ? dataUuids : serviceUuidsOf(peripheral);
                if (uuids.length) {
                    newServices.push(...uuids.filter((u, i) => !newServices.includes(u) && uuids.indexOf(u) === i));
                } else {
                    // e.g. devices that send only manufacturer data: no service filter lets them through
                    allBecauseNoUuid = true;
                }
            }
        }
        ignoredNewDeviceIDs.delete(peripheral.address);
        await onDiscover(peripheral, { force: true, plugins: plugin ? [plugin, ...enabledPlugins] : enabledPlugins });
        adapter.log.info(`Added device ${peripheral.address}${plugin ? ` (plugin ${plugin.name})` : ''}`);
    }

    const native: Partial<ioBroker.AdapterConfig> = {};
    if (newPlugins.length) {
        Object.assign(
            native,
            withPlugins(
                adapter.config.pluginList,
                adapter.config.plugins,
                newPlugins.map(p => p.name),
            ),
        );
    }
    if (allBecauseNoUuid || (receivingAll && newPlugins.length && adapter.config.services?.trim() !== '*')) {
        native.services = '*';
    } else if (newServices.length) {
        native.services = [...configuredServices(), ...newServices].join(', ');
    }
    if (Object.keys(native).length) {
        adapter.log.info(`Extending the settings: ${JSON.stringify(native)}`);
        // js-controller restarts the instance with the new settings
        await storeNative(native);
    }
    return { services: native.services, plugins: newPlugins.map(p => p.name), allBecauseNoUuid };
}

// ---- Recording ----------------------------------------------------------------------------------

function fixServiceName(name: string | null | undefined): string {
    if (name == null) {
        return '';
    }
    name = name.trim();
    // No whitespace
    for (const char of ['\r', '\n', '\t', ' ']) {
        name = name.replace(char, '');
    }
    // No leading 0x
    name = name.replace(/^0x/, '');
    // lowerCase
    return name.toLowerCase();
}

/**
 * Every received advertisement
 *
 * @param peripheral the advertisement
 */
function onPacket(peripheral: PeripheralInfo): void {
    if (peripheral == null) {
        return;
    }
    collectNearby(peripheral);
    // While a scan of the device manager receives all devices, only the monitored ones are recorded
    if (nearby && !matchesServices(peripheral, services)) {
        return;
    }
    void onDiscover(peripheral);
}

/**
 * Creates the objects of a peripheral and sets its states
 *
 * @param peripheral the advertisement
 * @param options options
 * @param options.force record it even if it is new and new devices are not accepted
 * @param options.plugins the plugins to use, default the enabled ones
 */
async function onDiscover(
    peripheral: PeripheralInfo,
    options: { force?: boolean; plugins?: Plugin[] } = {},
): Promise<void> {
    if (peripheral == null) {
        return;
    }

    let serviceDataIsNotEmpty = false;
    let manufacturerDataIsNotEmpty = false;

    _.adapter.log.debug(`discovered peripheral ${peripheral.address}`);
    _.adapter.log.debug(`  has advertisement: ${peripheral.advertisement != null}`);
    if (peripheral.advertisement != null) {
        _.adapter.log.debug(`  has serviceData: ${peripheral.advertisement.serviceData != null}`);
        if (peripheral.advertisement.serviceData != null) {
            _.adapter.log.debug(`  serviceData = ${JSON.stringify(peripheral.advertisement.serviceData)}`);
            serviceDataIsNotEmpty = peripheral.advertisement.serviceData.length > 0;
        }
        _.adapter.log.debug(`  has manufacturerData: ${peripheral.advertisement.manufacturerData != null}`);
        if (peripheral.advertisement.manufacturerData != null) {
            _.adapter.log.debug(`  manufacturerData = ${peripheral.advertisement.manufacturerData.toString('hex')}`);
            manufacturerDataIsNotEmpty = peripheral.advertisement.manufacturerData.length > 0;
        }
    } else {
        // don't create devices for peripherals without advertised data
        return;
    }
    // create devices if we selected to allow empty devices
    // or the peripheral transmits serviceData or manufacturerData
    if (!adapter.config.allowEmptyDevices && !serviceDataIsNotEmpty && !manufacturerDataIsNotEmpty) {
        return;
    }

    const deviceId = peripheral.address;

    // find out which plugin is handling this
    let plugin: Plugin | undefined;
    for (const p of options.plugins ?? enabledPlugins) {
        if (p.isHandling(peripheral)) {
            _.adapter.log.debug(`plugin ${p.name} is handling ${deviceId}`);
            plugin = p;
            break;
        }
    }
    if (!plugin) {
        _.adapter.log.warn(`no handling plugin found for peripheral ${peripheral.id}`);
        return;
    }

    // Test if we may record this device
    if (!allowNewDevices && !options.force) {
        // We may not. First test if we already ignored this device
        if (ignoredNewDeviceIDs.has(deviceId)) {
            return;
        }
        // If not, check if the RSSI object exists, as that exists for every one
        if (!(await _.objectCache.objectExists(`${_.adapter.namespace}.${deviceId}.rssi`))) {
            // This is a new device. Remember that we need to ignore it
            ignoredNewDeviceIDs.add(deviceId);
            return;
        }
        // This is a known device
    }

    // Always ensure the rssi state exists and gets a value
    await extendState(`${deviceId}.rssi`, {
        id: 'rssi',
        common: {
            role: 'value.rssi',
            name: 'signal strength (RSSI)',
            desc: 'Signal strength of the device',
            type: 'number',
            unit: 'dBm',
            read: true,
            write: false,
        },
        native: {},
    });
    // update RSSI information
    const rssiState = await adapter.getStateAsync(`${deviceId}.rssi`);
    if (
        rssiState == null ||
        // Allow updating the unchanged state because some people use it for presence detection
        rssiState.ts + rssiUpdateInterval < Date.now() // But don't update too frequently
    ) {
        _.adapter.log.debug(`updating rssi state for ${deviceId}`);
        await adapter.setStateAsync(`${deviceId}.rssi`, peripheral.rssi, true);
    }

    // Now update device-specific objects and states
    const context = plugin.createContext(peripheral);
    const objects = plugin.defineObjects(context);
    const values = plugin.getValues(context);

    // We can't do anything without objects
    if (objects == null) {
        return;
    }

    // Ensure the device object exists
    await extendDevice(deviceId, peripheral, objects.device);
    // Ensure the channel objects exist (optional)
    if (objects.channels != null && objects.channels.length > 0) {
        await Promise.all(objects.channels.map(c => extendChannel(`${deviceId}.${c.id}`, c)));
    }
    // Ensure the state objects exist. These might change in every advertisement frame
    await Promise.all(objects.states.map(s => extendState(`${deviceId}.${s.id}`, s)));

    // Now fill the states with values
    if (values != null) {
        _.adapter.log.debug(`${deviceId} > got values: ${JSON.stringify(values)}`);
        // eslint-disable-next-line prefer-const
        for (let [stateId, value] of Object.entries(values)) {
            // Fix special chars
            stateId = stateId.replace(/[()]+/g, '').replace(' ', '_');
            // set the value if there's an object for the state
            const iobStateId = `${adapter.namespace}.${deviceId}.${stateId}`;
            if ((await _.objectCache.getObject(iobStateId)) != null) {
                _.adapter.log.debug(`setting state ${iobStateId}`);
                await adapter.setStateChangedAsync(iobStateId, value ?? null, true);
            } else {
                _.adapter.log.warn(`skipping state ${iobStateId} because the object does not exist`);
            }
        }
    } else {
        _.adapter.log.debug(`${deviceId} > got no values`);
    }
}

function handleScanProcessError(err: Error): void {
    if (/compatible USB Bluetooth/.test(err.message) || /LIBUSB_ERROR_NOT_SUPPORTED/.test(err.message)) {
        terminate('No compatible BLE 4.0 hardware found!');
    } else if (/NODE_MODULE_VERSION/.test(err.message) && adapter.supportsFeature?.('CONTROLLER_NPM_AUTO_REBUILD')) {
        terminate('A dependency requires a rebuild.', 13);
    } else if (err.message.includes(`The value of "offset" is out of range`)) {
        // ignore, this happens in noble sometimes
        (adapter?.log ?? console).error(err.message);
    } else if (err.message.includes('EAFNOSUPPORT')) {
        terminate(
            'Unsupported Address Family (EAFNOSUPPORT). If ioBroker is running in a Docker container, make sure that the container uses host mode networking.',
        );
    } else {
        // This is something unexpected. We don't want to bring down the main process, so just log it
        (adapter?.log ?? console).error(err.message);
    }
}

function terminate(reason: string = 'no reason given', exitCode: number = 11): never {
    if (adapter) {
        adapter.log.error(`Terminating because ${reason}`);
        adapter.terminate?.(reason, exitCode);
    }
    return process.exit(exitCode);
}
