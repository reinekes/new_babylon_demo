import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

test('GitHub Pages serves a city worker built from the current simulation',()=>{
  const build=fileURLToPath(new URL('../scripts/build-city-worker.mjs',import.meta.url));
  execFileSync(process.execPath,[build,'--check']);
});
