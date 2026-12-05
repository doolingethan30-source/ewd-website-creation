const mod = require('/home/claude/ewd/node_modules/jiti');
const make = mod.createJiti || mod.default || mod;
const jiti = make(__filename, { alias: { '@': '/home/claude/ewd/src', 'server-only': '/home/claude/ewd/tests/unit/server-only.stub.ts' }, interopDefault: true, extensions: ['.ts', '.tsx', '.js', '.json'] });
(jiti.import ? jiti.import('./payments.test.ts') : Promise.resolve(jiti('./payments.test.ts'))).catch((e) => { console.error(e); process.exit(1); });
