// Atlas entry: load the levels, start where ?level= says (default: the Earth until the galaxy level exists).
import { start, ctx } from './core.js';
import './earth.js';
import './solar.js';

const lv = ctx.Q.get('level');
start(['solar', 'earth', 'country'].includes(lv) ? lv : 'earth', { c: ctx.Q.get('c') || undefined });
