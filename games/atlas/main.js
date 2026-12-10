// Atlas entry: load the levels and start where ?level= says (default: the galaxy, the top of the zoom).
import { start, ctx } from './core.js';
import './galaxy.js';
import './solar.js';
import './earth.js';
import './family.js';   // at home only: Jarvis' approved family places (hidden when Jarvis is not reachable)

const lv = ctx.Q.get('level');
let first = ['galaxy', 'solar', 'earth', 'country'].includes(lv) ? lv : 'galaxy';
if (!ctx.gl && first === 'galaxy') first = 'solar';   // no WebGL: the galaxy has no still picture; start at the planets
start(first, { c: ctx.Q.get('c') || undefined });
