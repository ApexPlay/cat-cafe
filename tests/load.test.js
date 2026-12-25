// every browser module must at least parse: one bad declaration blanks the whole game
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../js/', import.meta.url));
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
  execFileSync(process.execPath, ['--input-type=module', '--check'], { input: fs.readFileSync(dir + f), stdio: ['pipe', 'ignore', 'inherit'] });
}
console.log('load: all modules parse');
