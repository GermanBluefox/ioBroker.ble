import { expect } from 'chai';
import { controllerDescription, controllerLabel, isMacAddress, type HciController } from './hci-adapters';
import { join, t } from './i18n';
import {
    hasAdvertisedData,
    manufacturerIdOf,
    manufacturerText,
    matchesServices,
    serviceText,
    serviceUuidsOf,
} from './nearby';
import type { PeripheralInfo } from './scanProcessInterface';

function peripheral(advertisement: Partial<PeripheralInfo['advertisement']>): PeripheralInfo {
    return {
        id: 'a4c138123456',
        uuid: 'a4c138123456',
        address: 'a4:c1:38:12:34:56',
        addressType: 'public',
        connectable: false,
        advertisement: {
            localName: '',
            txPowerLevel: 0,
            manufacturerData: undefined as unknown as Buffer,
            serviceData: [],
            serviceUuids: [],
            serviceSolicitationUuids: [],
            ...advertisement,
        },
        rssi: -60,
        services: [],
        state: 'disconnected',
    };
}

describe('nearby devices =>', () => {
    const xiaomi = peripheral({ serviceData: [{ uuid: 'fe95', data: Buffer.from('3050', 'hex') }] });
    const advertised = peripheral({ serviceUuids: ['181A', 'fe95'] });
    const victron = peripheral({ manufacturerData: Buffer.from('e102100203', 'hex') });

    it('collects the service UUIDs of the advertised services and of the service data', () => {
        expect(serviceUuidsOf(xiaomi)).to.deep.equal(['fe95']);
        expect(serviceUuidsOf(advertised)).to.deep.equal(['181a', 'fe95']);
        expect(serviceUuidsOf(victron)).to.deep.equal([]);
    });

    it('filters by services like noble: all without services, else by service UUID or service data UUID', () => {
        expect(matchesServices(victron, [])).to.be.true;
        expect(matchesServices(xiaomi, ['fe95'])).to.be.true;
        expect(matchesServices(advertised, ['181a'])).to.be.true;
        expect(matchesServices(xiaomi, ['fcd2'])).to.be.false;
        expect(matchesServices(victron, ['fe95'])).to.be.false;
    });

    it('reads the company identifier of the manufacturer data', () => {
        expect(manufacturerIdOf(victron)).to.equal(0x02e1);
        expect(manufacturerIdOf(xiaomi)).to.be.undefined;
        expect(manufacturerText(0x02e1)).to.equal('Victron Energy (0x02e1)');
        expect(manufacturerText(0x1234)).to.equal('0x1234');
    });

    it('knows whether a device sends data', () => {
        expect(hasAdvertisedData(xiaomi)).to.be.true;
        expect(hasAdvertisedData(victron)).to.be.true;
        expect(hasAdvertisedData(advertised)).to.be.false;
    });

    it('names known services', () => {
        expect(serviceText('fcd2')).to.equal('fcd2 (BTHome)');
        expect(serviceText('abcd')).to.equal('abcd');
    });
});

describe('Bluetooth controllers =>', () => {
    const dongle: HciController = {
        id: 1,
        address: '6C:4C:BC:3A:9B:B7',
        localName: 'frigate',
        product: 'TP-Link UB500 Adapter',
        manufacturer: 'Realtek',
        usbId: '2357:0604',
        bus: 'USB',
    };

    it('recognizes MAC addresses', () => {
        expect(isMacAddress('6c:4c:bc:3a:9b:b7')).to.be.true;
        expect(isMacAddress(' 6C:4C:BC:3A:9B:B7 ')).to.be.true;
        expect(isMacAddress('hci0')).to.be.false;
        expect(isMacAddress(0)).to.be.false;
    });

    it('describes a controller for the selection', () => {
        expect(controllerLabel(dongle)).to.equal('hci1 · TP-Link UB500 Adapter');
        expect(controllerDescription(dongle)).to.equal('6C:4C:BC:3A:9B:B7 · USB 2357:0604 · Realtek · "frigate"');
        const onboard: HciController = { ...dongle, id: 0, product: '', manufacturer: '', usbId: '', bus: 'UART' };
        expect(controllerLabel(onboard)).to.equal('hci0 · frigate');
        expect(controllerDescription(onboard)).to.equal('6C:4C:BC:3A:9B:B7 · UART');
    });
});

describe('texts =>', () => {
    it('fills the placeholders in every language, also with texts', () => {
        const text = t('Devices found: %s', 3);
        expect(text.en).to.equal('Devices found: 3');
        expect(text.de).to.equal('Gefundene Geräte: 3');
        const nested = t('monitored services: %s', t('all services'));
        expect(nested.de).to.match(/^überwachte Dienste: alle Dienste/);
        expect(join(' · ', ['x', t('Name')]).de).to.equal('x · Name');
    });
});
