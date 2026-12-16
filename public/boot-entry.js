import {failBoot} from './match-boot.js';
try { await import('./game.js'); } catch(error) { failBoot(error); }
