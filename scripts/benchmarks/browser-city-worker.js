import {advanceFrame, decode, encode, eventAutoPause, getCityEvent, resolveEvent, setEventAutoPause} from '../../engine.js';
import {validateDistricts} from '../../district-logistics.js';
import {BASE_TIME_RATE} from '../../calendar.js';
import {displayName} from '../../citizen-epithets.js';

const fixture = '/roadmap/evidence/2026-12-02/settlement/year202-pop1004.json';
const speed = 4;
const stepSeconds = 1 / 30;
const warm = 60;
const steps = 300;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function advance(state) {
  const event = getCityEvent(state);
  if (event) resolveEvent(state, 'skip', event);
  advanceFrame(state, stepSeconds, speed);
}

function cityHost() {
  let state, revision = 0, lastSequence = 0;
  return function process({seq, at, kind, value, recycled}) {
    check(seq === ++lastSequence && at === revision, 'Command out of sequence');
    const reply = {seq};
    if (kind === 'init') {
      state = decode(value);
      check(state, 'Invalid fixture');
      for (let i = 0; i < warm; i++) advance(state);
      revision += warm;
    } else if (kind === 'step') {
      const start = performance.now();
      advance(state);
      reply.simMs = performance.now() - start;
      revision++;
      const packStart = performance.now();
      const n = state.citizens.length;
      const buffer = recycled?.byteLength === n * 12 ? recycled : new ArrayBuffer(n * 12);
      const ids = new Uint32Array(buffer, 0, n), xy = new Float32Array(buffer, n * 4);
      for (let i = 0; i < n; i++) {
        const c = state.citizens[i];
        ids[i] = c.id;
        xy[2 * i] = c.x;
        xy[2 * i + 1] = c.y;
      }
      reply.buffer = buffer;
      reply.packMs = performance.now() - packStart;
    } else if (kind === 'inspect') {
      const c = state.citizens.find(person => person.id === value);
      check(c, 'Selected ID missing');
      reply.resident = {id:c.id, name:displayName(state,c), phase:c.phase, home:c.home,
        cargo:{...c.cargo}, x:c.x, y:c.y};
    } else if (kind === 'preference') {
      check(setEventAutoPause(state, value).ok, 'Settings command failed');
      reply.enabled = eventAutoPause(state);
    } else if (kind === 'freight') {
      check(validateDistricts(state), 'Freight ledger imbalance');
      reply.deliveries = state.deliveries;
      reply.delivered = {...state.delivered};
      reply.carriers = state.citizens.filter(c => c.districtJob && Object.values(c.cargo).some(n => n > 0))
        .map(c => [c.id, c.districtJob, {...c.cargo}]);
      reply.orders = state.district.jobs.map(q => [q.id, q.resource, q.remaining, q.delivered, q.cancelled]);
    } else if (kind === 'save') {
      reply.save = encode(state);
    } else if (kind === 'load') {
      state = decode(value);
      check(state && validateDistricts(state), 'Failed to restore checkpoint');
    } else throw new Error('Unknown command');
    Object.assign(reply, {revision, gameTime:state.simTime, population:state.citizens.length,
      sentAt:performance.timeOrigin + performance.now()});
    return reply;
  };
}

if (typeof document === 'undefined') {
  const process = cityHost();
  self.onmessage = ({data}) => {
    try {
      const result = process(data);
      self.postMessage(result, result.buffer ? [result.buffer] : []);
    } catch (error) {
      self.postMessage({error:String(error)});
    }
  };
}

function transport(mode) {
  if (mode === 'main') {
    const process = cityHost();
    return {send: async message => process(message), close() {}};
  }
  const worker = new Worker(import.meta.url, {type:'module'});
  let active;
  worker.onmessage = ({data}) => {
    if (data.error) active.reject(new Error(data.error));
    else active.resolve(data);
  };
  worker.onerror = event => active.reject(new Error(event.message));
  return {
    send(message) {
      return new Promise((resolve, reject) => {
        active = {resolve, reject};
        worker.postMessage(message, message.recycled ? [message.recycled] : []);
      });
    },
    close() {worker.terminate();}
  };
}

// A MessageChannel yields to the browser without the nested setTimeout(0) clamp.
// Both transports use the same scheduler when a step is already due.
function makeScheduler() {
  const {port1, port2} = new MessageChannel();
  return {
    yieldUntil(time) {
      const delay = time - performance.now();
      if (delay >= 1) return new Promise(ok => setTimeout(ok, delay));
      return new Promise(ok => { port1.onmessage = ok; port2.postMessage(null); });
    },
    close() { port1.close(); port2.close(); }
  };
}
async function digest(input) {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)),
    byte => byte.toString(16).padStart(2, '0')).join('');
}
function stats(values) {
  if (!values.length) return null;
  const sorted = values.slice().sort((x, y) => x - y);
  return {count:sorted.length, mean:values.reduce((a,b) => a+b, 0)/values.length,
    p50:sorted[Math.ceil(sorted.length * .5)-1], p95:sorted[Math.ceil(sorted.length * .95)-1], max:sorted.at(-1)};
}

async function trial(mode, raw) {
  const host = transport(mode);
  const scheduler = makeScheduler();
  let seq = 0, revision = 0;
  async function send(kind, extra = {}) {
    const reply = await host.send({kind, at:revision, seq:++seq, ...extra});
    check(reply.seq === seq, 'Unexpected reply sequence');
    revision = reply.revision;
    return reply;
  }
  try {
    const initial = await send('init', {value:raw});
    check(initial.population === 1004 && revision === warm, 'Wrong city');
    const startLedger = await send('freight');
    check(startLedger.carriers.length, 'Fixture has no porter carrying a district order');
    const selectedId = startLedger.carriers[0][0];
    const poses = new Uint8Array(initial.population * 12 * steps);
    const button = document.querySelector('button'), output = document.querySelector('output');
    const selections = [], preferences = [];
    let selected;
    button.onclick = () => {
      selected = send('inspect',{value:selectedId}).then(({resident, revision}) => {
        output.value = resident.name;
        check(resident.id === selectedId && output.value.length > 0, 'Selection failed');
        selections.push({revision, resident});
      });
    };
    let frame, lastFrame;
    const gaps = [];
    const animate = t => {
      if (lastFrame !== undefined) gaps.push(t-lastFrame);
      lastFrame = t;
      frame = requestAnimationFrame(animate);
    };
    await new Promise(resolve => requestAnimationFrame(t => {animate(t); resolve();}));
    const simulation = [], packing = [], hops = [], deadlines = [];
    let buffer, lastGameTime;
    const start = performance.now();
    try {
      for (let i = 0; i < steps; i++) {
        const due = start + (i + 1) * 1000 * stepSeconds;
        // Yield once even when behind so an idle page can process input and rAF.
        await scheduler.yieldUntil(due);
        if (i === 100 || i === 200) {
          button.click();
          await selected;
          const enabled = i === 200;
          const ack = await send('preference', {value:enabled});
          check(ack.enabled === enabled, 'Wrong acknowledged preference');
          preferences.push({revision:ack.revision, enabled});
        }
        const reply = await send('step', {recycled:buffer});
        const now = performance.now();
        check(reply.revision === warm+i+1 && reply.buffer.byteLength === initial.population*12, 'Missing pose');
        buffer = reply.buffer;
        poses.set(new Uint8Array(buffer), i*buffer.byteLength);
        simulation.push(reply.simMs);
        packing.push(reply.packMs);
        hops.push(Math.max(0, performance.timeOrigin+now-reply.sentAt));
        deadlines.push(now-due);
        lastGameTime = reply.gameTime;
      }
    } finally {cancelAnimationFrame(frame);}
    const wallMs = performance.now()-start;
    const endLedger = await send('freight');
    check(endLedger.deliveries > startLedger.deliveries, 'No goods delivered');
    const freight = async row => ({
      carriers:row.carriers.length, deliveries:row.deliveries, orders:row.orders.length,
      sha256:await digest(JSON.stringify([row.carriers, row.orders, row.deliveries, row.delivered]))
    });
    const deliveredAmounts = Object.fromEntries(Object.keys(endLedger.delivered)
      .map(key => [key, endLedger.delivered[key] - (startLedger.delivered[key] || 0)])
      .filter(([, amount]) => amount !== 0));
    const finalSave = (await send('save')).save;
    await send('load', {value:finalSave});
    check((await send('save')).save === finalSave, 'Reload changed canonical state');
    const resumed = await send('step', {recycled:buffer});
    check(resumed.revision === warm+steps+1, 'Reload did not resume');
    const resumedSave = (await send('save')).save;
    return {mode, wallMs, gameSeconds:lastGameTime-initial.gameTime,
      achievedGameSpeed:(lastGameTime-initial.gameTime)/(wallMs/1000)/BASE_TIME_RATE,
      emptyPageRafGapsMs:stats(gaps), simulationMs:stats(simulation), packMs:stats(packing),
      deliveryAfterPostMs:stats(hops), latenessAfterScheduledStartMs:stats(deadlines),
      positionBytesPerStep:buffer.byteLength || resumed.buffer.byteLength,
      poseStreamSha256:await digest(poses), saveSha256:await digest(finalSave),
      resumedSaveSha256:await digest(resumedSave), reloadExact:true,
      freight:{start:await freight(startLedger), end:await freight(endLedger), deliveredAmounts}, selections, preferences};
  } finally {host.close(); scheduler.close();}
}

export async function benchmark() {
  const raw = await (await fetch(fixture)).text();
  const runs = [];
  for (const mode of ['main','worker','worker','main']) {
    runs.push(await trial(mode,raw));
    console.info('Completed', mode);
  }
  const parity = Object.fromEntries(
    ['poseStreamSha256','saveSha256','resumedSaveSha256','freight','selections','preferences']
      .map(key => [key, runs.every(row => JSON.stringify(row[key]) === JSON.stringify(runs[0][key]))]));
  return {browser:navigator.userAgent, scenario:'isolated browser fixed-step engine; no WebGL, HUD or IndexedDB',
    fixture, fixtureSha256:await digest(raw), warm, steps, speed, stepSeconds,
    targetGameSecondsPerWallSecond:speed*BASE_TIME_RATE, parity, runs};
}
