import _default from './_default';
import bthome from './bthome';
import miFlora from './mi-flora';
import type { Plugin } from './plugin';
import ruuviTag from './ruuvi-tag';
import xiaomi from './xiaomi';

export default [xiaomi, miFlora, ruuviTag, bthome, _default] as Plugin[];
