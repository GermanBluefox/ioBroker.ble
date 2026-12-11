/** Feature flag of js-controller 8+, which keeps the used resources (ports, serial ports, ...) per host */
const USED_RESOURCES_FEATURE = 'CONTROLLER_USED_RESOURCES';

/** An entry of the registry of js-controller */
interface RegisteredResource {
    data?: { hci?: unknown };
    instance?: string;
    /** true: the instance runs and uses it; false: it is stopped and would take it when started */
    isBlocked?: boolean;
}

/** The methods of js-controller 8+, typed here so that it compiles with older `@iobroker/types` too */
interface ResourceAdapter {
    namespace: string;
    registerUsedResource?: (type: string, data: Record<string, unknown>) => Promise<void>;
    getHostUsedResources?: (type: string) => Promise<RegisteredResource[]>;
    supportsFeature?: (feature: string) => boolean;
}

/** An instance that announced a Bluetooth controller */
export interface ControllerUser {
    instance: string;
    /** false if the instance is stopped (it would take the controller when started) */
    running: boolean;
}

function supportsRegistry(adapter: ioBroker.Adapter): boolean {
    const resourceAdapter = adapter as unknown as ResourceAdapter;
    // A js-controller without the registry would never answer - every call would wait for the timeout
    return (
        typeof resourceAdapter.supportsFeature === 'function' &&
        !!resourceAdapter.supportsFeature.call(adapter, USED_RESOURCES_FEATURE)
    );
}

/**
 * Report a resource this instance uses to js-controller, which lists it per host and warns when it is used twice.
 * Does nothing on a js-controller without the registry.
 *
 * @param adapter the adapter instance
 * @param type the resource type
 * @param data the resource, e.g. { hci: "hci0" }
 * @returns true if js-controller registered it
 */
export async function registerUsedResource(
    adapter: ioBroker.Adapter,
    type: 'bluetooth',
    data: Record<string, string | number>,
): Promise<boolean> {
    const resourceAdapter = adapter as unknown as ResourceAdapter;
    if (typeof resourceAdapter.registerUsedResource !== 'function' || !supportsRegistry(adapter)) {
        return false;
    }
    try {
        await resourceAdapter.registerUsedResource.call(adapter, type, data);
        return true;
    } catch (err: any) {
        adapter.log.warn(
            `Cannot report the used ${type} ${JSON.stringify(data)} to js-controller: ${err?.message ?? err}`,
        );
        return false;
    }
}

/**
 * The Bluetooth controllers the other instances on this host announced to js-controller 8+.
 *
 * @param adapter the adapter instance
 * @returns e.g. "hci0" -> [{ instance: "ble-gateway.0", running: true }]; empty without the registry
 */
export async function bluetoothControllerUsers(adapter: ioBroker.Adapter): Promise<Map<string, ControllerUser[]>> {
    const result = new Map<string, ControllerUser[]>();
    const resourceAdapter = adapter as unknown as ResourceAdapter;
    if (typeof resourceAdapter.getHostUsedResources !== 'function' || !supportsRegistry(adapter)) {
        return result;
    }
    try {
        const entries = await resourceAdapter.getHostUsedResources.call(adapter, 'bluetooth');
        for (const entry of entries || []) {
            const hci = typeof entry?.data?.hci === 'string' ? entry.data.hci.trim().toLowerCase() : '';
            const instance = entry?.instance;
            if (!/^hci\d+$/.test(hci) || !instance || instance === adapter.namespace) {
                continue;
            }
            const users = result.get(hci) || [];
            if (!users.some(u => u.instance === instance)) {
                users.push({ instance, running: entry.isBlocked !== false });
            }
            result.set(hci, users);
        }
    } catch (err: any) {
        adapter.log.debug(`Cannot read the used Bluetooth controllers: ${err?.message ?? err}`);
    }
    return result;
}
