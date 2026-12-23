import { buildMain } from './path.js'; import { RIVALS, simulate } from './rival.js';
const main = buildMain(); for (const d of RIVALS) postMessage(simulate(main, d)); postMessage(null);
