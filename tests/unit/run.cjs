const mod = require('/home/claude/ewd/node_modules/jiti');
const make = mod.createJiti || mod.default || mod;
const jiti = make(__filename, { alias: { '@': '/home/claude/ewd/src' }, interopDefault: true, extensions: ['.ts', '.tsx', '.js', '.json'] });
(jiti.import ? jiti.import('./core.test.ts') : Promise.resolve(jiti('./core.test.ts'))).catch((e) => { console.error(e); process.exit(1); });
