// This file extends the AdapterConfig type from "@types/iobroker"
// Augment the globally declared type ioBroker.AdapterConfig
declare global {
	namespace ioBroker {
		interface AdapterConfig {
			/** Where the advertisements come from. Empty in settings of older versions: derived from gateway and server */
			mode: 'local' | 'gateway' | 'remote' | '';
			services: string;
			/** Address of the scan server (bin/blerp.js) on another computer, host:port */
			server: string;
			/** Instance of the ble-gateway adapter to receive the advertisements from, e.g. "ble-gateway.0" */
			gateway: string;
			/** MAC address of the Bluetooth controller, or its number N of hciN (older settings) */
			hciDevice: number | string;
			/** The plugins selected in the list, in lower case, e.g. ["bthome", "xiaomi"] (missing in older settings) */
			pluginList: string[];
			/** Further plugin names, comma separated. Older settings have all plugins here. */
			plugins: string;
			allowEmptyDevices: boolean;
			rssiThrottle: number;
		}
	}
}
// this is required so the above AdapterConfig is found by TypeScript / type checking
export {};
