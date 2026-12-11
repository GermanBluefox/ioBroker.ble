import type { PeripheralInfo } from './scanProcessInterface';

/** A device that a scan of the device manager received */
export interface NearbyDevice {
    /** MAC address as received, e.g. "a4:c1:38:12:34:56" */
    address: string;
    /** Advertised name, '' if none */
    name: string;
    /** Strongest signal received during the scan */
    rssi: number;
    /** UUIDs of the advertised services and of the service data, without duplicates */
    serviceUuids: string[];
    /** Company identifier of the manufacturer data */
    manufacturerId?: number;
    /** Whether the device sends service data or manufacturer data */
    hasData: boolean;
    /** Name of the plugin that understands the data, '' if only the raw data can be stored */
    plugin: string;
    /** The last advertisement, to create the objects of the device */
    peripheral: PeripheralInfo;
}

/** Names of common service UUIDs, to make the scan result readable */
const SERVICE_NAMES: Record<string, string> = {
    '180f': 'Battery',
    '181a': 'Environmental Sensing',
    fcd2: 'BTHome',
    fd6f: 'Exposure Notification',
    fe95: 'Xiaomi',
    fe9f: 'Google',
    feaa: 'Eddystone',
    fef3: 'Google',
    fee0: 'Anhui Huami',
    fdcd: 'Qingping',
    fe2c: 'Google Fast Pair',
    fd5a: 'Samsung',
};

/** Names of common company identifiers (Bluetooth SIG assigned numbers) */
const MANUFACTURER_NAMES: Record<number, string> = {
    0x0006: 'Microsoft',
    0x004c: 'Apple',
    0x0059: 'Nordic Semiconductor',
    0x0075: 'Samsung',
    0x00e0: 'Google',
    0x0157: 'Huami',
    0x02e1: 'Victron Energy',
    0x038f: 'Xiaomi',
    0x0499: 'Ruuvi Innovations',
    0x0969: 'Woan Technology (SwitchBot)',
    0x0ba9: 'Allterco Robotics (Shelly)',
};

/**
 * UUIDs of the advertised services and of the service data of a peripheral
 *
 * @param peripheral the peripheral
 */
export function serviceUuidsOf(peripheral: PeripheralInfo): string[] {
    const uuids = new Set<string>();
    for (const uuid of peripheral.advertisement?.serviceUuids ?? []) {
        uuids.add(String(uuid).toLowerCase());
    }
    for (const entry of peripheral.advertisement?.serviceData ?? []) {
        uuids.add(String(entry.uuid).toLowerCase());
    }
    return [...uuids];
}

/**
 * Whether the scan of noble would deliver the peripheral for these services: like noble, it compares the
 * advertised service UUIDs and the UUIDs of the service data.
 *
 * @param peripheral the peripheral
 * @param services the monitored services, empty for all
 */
export function matchesServices(peripheral: PeripheralInfo, services: string[]): boolean {
    if (!services.length) {
        return true;
    }
    return serviceUuidsOf(peripheral).some(uuid => services.includes(uuid));
}

/**
 * Company identifier of the manufacturer data (its first two bytes, little endian)
 *
 * @param peripheral the peripheral
 */
export function manufacturerIdOf(peripheral: PeripheralInfo): number | undefined {
    const data = peripheral.advertisement?.manufacturerData;
    return Buffer.isBuffer(data) && data.length >= 2 ? data.readUInt16LE(0) : undefined;
}

/**
 * Whether the peripheral sends service data or manufacturer data
 *
 * @param peripheral the peripheral
 */
export function hasAdvertisedData(peripheral: PeripheralInfo): boolean {
    const adv = peripheral.advertisement;
    return (
        !!adv &&
        (!!adv.serviceData?.length || (Buffer.isBuffer(adv.manufacturerData) && adv.manufacturerData.length > 0))
    );
}

/**
 * A service UUID with its name, e.g. "fe95 (Xiaomi)"
 *
 * @param uuid the UUID
 */
export function serviceText(uuid: string): string {
    const name = SERVICE_NAMES[uuid];
    return name ? `${uuid} (${name})` : uuid;
}

/**
 * A company identifier with its name, e.g. "Apple (0x004c)"
 *
 * @param id the company identifier
 */
export function manufacturerText(id: number): string {
    const hex = `0x${id.toString(16).padStart(4, '0')}`;
    const name = MANUFACTURER_NAMES[id];
    return name ? `${name} (${hex})` : hex;
}
