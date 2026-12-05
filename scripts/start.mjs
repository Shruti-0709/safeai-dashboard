import { spawn } from 'node:child_process';
import { seed } from '../lib/usage.mjs';

seed();
const server = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', ...process.argv.slice(2)], {
  stdio: 'inherit',
});
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.kill(signal));
}
server.on('exit', code => { process.exitCode = code ?? 0; });
