import { expect } from 'chai';
import { enabledPluginNames, migratePluginSettings, pluginNames, withPlugins } from './plugin-settings';

describe('plugin settings', () => {
    it('reads the names of a text or a list', () => {
        expect(pluginNames(' Xiaomi, bthome ,, xiaomi')).to.deep.equal(['xiaomi', 'bthome']);
        expect(pluginNames(['BTHome', 'ruuvi-tag'])).to.deep.equal(['bthome', 'ruuvi-tag']);
        expect(pluginNames(undefined)).to.deep.equal([]);
        expect(pluginNames(0)).to.deep.equal([]);
    });

    it('switches on the plugins of the list and of the text field', () => {
        expect(enabledPluginNames(['xiaomi'], 'mi-flora, Xiaomi')).to.deep.equal(['xiaomi', 'mi-flora']);
        // settings of older versions have no list
        expect(enabledPluginNames(undefined, 'bthome')).to.deep.equal(['bthome']);
    });

    it('puts added plugins into the list when it offers them', () => {
        expect(withPlugins(['xiaomi'], '', ['BTHome'])).to.deep.equal({
            pluginList: ['bthome', 'xiaomi'],
            plugins: '',
        });
        expect(withPlugins([], 'my-plugin', ['other', 'my-plugin'])).to.deep.equal({
            pluginList: [],
            plugins: 'my-plugin, other',
        });
    });

    it('moves the plugins of older settings into the list', () => {
        expect(migratePluginSettings(undefined, 'xiaomi, mi-flora, bthome')).to.deep.equal({
            pluginList: ['bthome', 'xiaomi'],
            plugins: 'mi-flora',
        });
        // nothing to move
        expect(migratePluginSettings(['xiaomi'], 'mi-flora')).to.be.undefined;
        expect(migratePluginSettings(['xiaomi'], '')).to.be.undefined;
    });
});
