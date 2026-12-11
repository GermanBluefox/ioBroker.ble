/**
 * The Bluetooth controllers (hciX) of this host, for the selection in the settings and to find the configured one.
 *
 * Name and MAC come from the controller itself (raw HCI commands, see hci-info.ts): recent kernels no longer
 * show the MAC in sysfs. sysfs still tells the bus (USB, UART, ...) and, for USB dongles, the product name.
 */
import { existsSync, readFileSync, readdirSync, realpathSync } from 'node:fs';
import { readHciInfos } from './hci-info';
import type { AdapterTimers } from './timers';

const SYS_BLUETOOTH = '/sys/class/bluetooth';
const MAC_RE = /^[0-9a-f]{2}(?::[0-9a-f]{2}){5}$/i;

/** A Bluetooth controller of this host */
export interface HciController {
    /** N of hciN */
    id: number;
    /** MAC address (BD_ADDR) in upper case, '' if unknown */
    address: string;
    /** Name the controller reports (BlueZ sets it to the host name or the "pretty" name), '' if unknown */
    localName: string;
    /** Product name of a USB dongle, e.g. "TP-Link UB500 Adapter", '' if unknown */
    product: string;
    /** Manufacturer of a USB dongle, '' if unknown */
    manufacturer: string;
    /** USB vendor and product ID, e.g. "2357:0604", '' if unknown */
    usbId: string;
    /** "USB", "UART", "SDIO", "PCI" or '' if unknown */
    bus: string;
}

function readSysFile(path: string): string {
    try {
        return readFileSync(path, 'utf8').trim();
    } catch {
        return '';
    }
}

/** Bus, product and manufacturer from sysfs (Linux only) */
function readSysInfo(id: number): Pick<HciController, 'product' | 'manufacturer' | 'usbId' | 'bus'> & {
    address: string;
} {
    const result = { product: '', manufacturer: '', usbId: '', bus: '', address: '' };
    const base = `${SYS_BLUETOOTH}/hci${id}`;
    result.address = readSysFile(`${base}/address`).toUpperCase();
    let devicePath: string;
    try {
        devicePath = realpathSync(`${base}/device`);
    } catch {
        return result;
    }
    const lower = devicePath.toLowerCase();
    if (lower.includes('/usb')) {
        result.bus = 'USB';
        // "device" is the USB interface (e.g. 1-1.4:1.0); the names are in the USB device one level up
        for (const dir of [devicePath, `${devicePath}/..`]) {
            result.product ||= readSysFile(`${dir}/product`);
            result.manufacturer ||= readSysFile(`${dir}/manufacturer`);
            const vendorId = readSysFile(`${dir}/idVendor`);
            const productId = readSysFile(`${dir}/idProduct`);
            if (!result.usbId && vendorId && productId) {
                result.usbId = `${vendorId}:${productId}`;
            }
        }
    } else if (/serial|tty|uart/.test(lower)) {
        result.bus = 'UART';
    } else if (/mmc|sdio/.test(lower)) {
        result.bus = 'SDIO';
    } else if (lower.includes('/pci')) {
        result.bus = 'PCI';
    }
    return result;
}

/** Numbers N of the controllers hciN that sysfs lists */
function sysControllerIds(): number[] {
    try {
        if (!existsSync(SYS_BLUETOOTH)) {
            return [];
        }
        return readdirSync(SYS_BLUETOOTH)
            .map(name => /^hci(\d+)$/.exec(name))
            .filter((m): m is RegExpExecArray => !!m)
            .map(m => parseInt(m[1], 10));
    } catch {
        return [];
    }
}

/**
 * Lists the Bluetooth controllers of this host.
 *
 * @param timers the timer functions of the adapter
 * @returns the controllers sorted by their number, empty if the host has none or it cannot be read
 */
export async function listHciControllers(timers: AdapterTimers): Promise<HciController[]> {
    const controllers = new Map<number, HciController>();
    try {
        for (const info of await readHciInfos(timers)) {
            controllers.set(info.devId, {
                id: info.devId,
                address: info.address.toUpperCase(),
                localName: info.name,
                product: '',
                manufacturer: '',
                usbId: '',
                bus: '',
            });
        }
    } catch {
        // the raw HCI socket is not available, sysfs is used alone
    }
    for (const id of sysControllerIds()) {
        if (!controllers.has(id)) {
            controllers.set(id, {
                id,
                address: '',
                localName: '',
                product: '',
                manufacturer: '',
                usbId: '',
                bus: '',
            });
        }
    }
    for (const controller of controllers.values()) {
        const sys = readSysInfo(controller.id);
        controller.address ||= sys.address;
        controller.product = sys.product;
        controller.manufacturer = sys.manufacturer;
        controller.usbId = sys.usbId;
        controller.bus = sys.bus;
    }
    return [...controllers.values()].sort((a, b) => a.id - b.id);
}

/**
 * Whether the setting names a controller by its MAC address
 *
 * @param value the setting hciDevice
 */
export function isMacAddress(value: unknown): value is string {
    return typeof value === 'string' && MAC_RE.test(value.trim());
}

/**
 * The number N of the controller hciN that the setting hciDevice names.
 *
 * @param timers the timer functions of the adapter
 * @param value the MAC address of the controller, or its number (older settings: 0, "0", "hci0")
 * @returns N, or -1 if no controller of this host has the MAC address
 */
export async function resolveHciId(timers: AdapterTimers, value: unknown): Promise<number> {
    if (isMacAddress(value)) {
        const wanted = value.trim().toUpperCase();
        // The HCI probe can come back empty on a transient failure, so try once more before giving up
        for (let attempt = 0; attempt < 2; attempt++) {
            const match = (await listHciControllers(timers)).find(c => c.address === wanted);
            if (match) {
                return match.id;
            }
            if (attempt === 0) {
                await timers.delay(300);
            }
        }
        return -1;
    }
    const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
    const n = parseInt(text.replace(/^hci/i, ''), 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
}

/**
 * Text of a controller for the selection in the settings, e.g. "hci1 · TP-Link UB500 Adapter"
 *
 * @param controller the controller
 */
export function controllerLabel(controller: HciController): string {
    const name = controller.product || controller.localName;
    return name ? `hci${controller.id} · ${name}` : `hci${controller.id}`;
}

/**
 * Second line of a controller in the selection, e.g. "6C:4C:BC:3A:9B:B7 · USB 2357:0604 · TP-Link"
 *
 * @param controller the controller
 */
export function controllerDescription(controller: HciController): string {
    const parts: string[] = [];
    if (controller.address) {
        parts.push(controller.address);
    }
    if (controller.bus) {
        parts.push(controller.usbId ? `${controller.bus} ${controller.usbId}` : controller.bus);
    }
    if (controller.manufacturer && !(controller.product || '').includes(controller.manufacturer)) {
        parts.push(controller.manufacturer);
    }
    if (controller.product && controller.localName && controller.localName !== controller.product) {
        parts.push(`"${controller.localName}"`);
    }
    return parts.join(' · ');
}
