import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';

const FIXED_REAL_SECONDS = 1 / 30;
const SPEED = 4;
const nowMs = () => Number(process.hrtime.bigint()) / 1e6;
const digest = value => createHash('sha256').update(value).digest('hex');
const engineFor = directory => import(pathToFileURL(resolve(directory, 'engine.js')));

function advance(engine, state) {
  const event = engine.getCityEvent(state);
  if (event) engine.resolveEvent(state, 'skip', event);
  return engine.advanceFrame(state, FIXED_REAL_SECONDS, SPEED);
}

function packPositions(citizens, recycled) {
  const count = citizens.length;
  const bytes = 12 * count;
  const buffer = recycled?.byteLength === bytes ? recycled : new ArrayBuffer(bytes);
  const ids = new Uint32Array(buffer, 0, count);
  const xy = new Float32Array(buffer, count * 4, count * 2);
  for (let i = 0; i < count; ++i) {
    const citizen = citizens[i];
    ids[i] = citizen.id;
    xy[2 * i] = citizen.x;
    xy[2 * i + 1] = citizen.y;
  }
  return buffer;
}

async function startWorker() {
  const engine = await engineFor(workerData.engineDir);
  const state = engine.decode(workerData.raw);
  assert.ok(state, 'worker could not decode the save');
  let revision = 0;
  let consumed = 0;
  parentPort.on('message', message => {
    try {
      assert.equal(message.seq, consumed + 1, 'out of order or duplicate command');
      assert.equal(message.at, revision, 'command for different simulation revision');
      consumed = message.seq;
      const reply = { seq: consumed };
      if (message.kind === 'setEventAutoPause') {
        assert.ok(engine.setEventAutoPause(state, message.enabled).ok);
        reply.enabled = engine.eventAutoPause(state);
      } else if (message.kind === 'warm') {
        for (let i = 0; i < message.count; ++i) advance(engine, state);
        revision += message.count;
      } else if (message.kind === 'step' || message.kind === 'poses') {
        if (message.kind === 'step') {
          const start = nowMs();
          advance(engine, state);
          reply.simulationMs = nowMs() - start;
          revision++;
        }
        const start = nowMs();
        reply.positions = packPositions(state.citizens, message.recycled);
        reply.packMs = nowMs() - start;
      } else if (message.kind === 'export') {
        const start = nowMs();
        reply.save = engine.encode(state);
        reply.packMs = nowMs() - start;
      } else {
        throw new Error('Undefined command');
      }
      reply.revision = revision;
      reply.gameTime = state.simTime;
      reply.sent = nowMs();
      parentPort.postMessage(reply, reply.positions ? [reply.positions] : []);
    } catch (error) {
      parentPort.postMessage({ seq: message.seq, error: error.message });
    }
  });
  parentPort.postMessage({ ready: true, revision, gameTime: state.simTime });
}

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const percentile = p => sorted[Math.ceil(sorted.length * p) - 1];
  return { n: values.length, avg: values.reduce((a, b) => a + b, 0) / values.length,
    p50: percentile(.5), p95: percentile(.95), max: sorted.at(-1) };
}

async function compare() {
  const [engineArg = '.', fixture = 'roadmap/evidence/2026-12-02/settlement/year202-pop1004.json',
    stepsArg = '180', warmArg = '60'] = process.argv.slice(2);
  const steps = Number(stepsArg), warm = Number(warmArg);
  assert.ok(Number.isInteger(steps) && steps >= 3 && Number.isInteger(warm) && warm >= 0);
  const engineDir = resolve(engineArg);
  const raw = await readFile(fixture, 'utf8');
  const engine = await engineFor(engineDir);
  const control = engine.decode(raw);
  assert.ok(control, 'control could not decode the save');
  for (let i = 0; i < warm; ++i) advance(engine, control);
  // Two ordered UI commands are sent at known simulation boundaries.
  const commands = new Map([[Math.floor(steps / 3), false], [Math.floor(2 * steps / 3), true]]);
  const controlPoses = createHash('sha256'), controlStep = [];
  let buffer;
  for (let i = 0; i < steps; ++i) {
    if (commands.has(i)) assert.ok(engine.setEventAutoPause(control, commands.get(i)).ok);
    const start = nowMs();
    advance(engine, control);
    controlStep.push(nowMs() - start);
    buffer = packPositions(control.citizens, buffer);
    controlPoses.update(new Uint8Array(buffer));
  }
  const expectedPoses = controlPoses.digest('hex');
  const expectedSave = engine.encode(control);
  const expectedSaveHash = digest(expectedSave);
  const worker = new Worker(new URL(import.meta.url), { workerData: { engineDir, raw } });
  // An ID and revision on each request distinguish exact saves and completed commands
  // from interpolated poses. Recycle the previous buffer only after it has been consumed.
  const replies = new Map();
  let resolveReady, rejectReady;
  const ready = new Promise((ok, no) => {resolveReady = ok; rejectReady = no;});
  let failed;
  function abort(error) {
    failed = error; rejectReady(error);
    for (const { reject } of replies.values()) reject(error);
    replies.clear();
  }
  worker.on('error', abort);
  worker.on('exit', code => {if (replies.size) abort(new Error('Worker exited: ' + code));});
  worker.on('message', reply => {
    if (reply.ready) { resolveReady(reply); return; }
    const pending = replies.get(reply.seq);
    if (!pending) { abort(new Error('Unexpected sequence ' + reply.seq)); return; }
    replies.delete(reply.seq);
    reply.received = nowMs();
    if (reply.error) pending.reject(new Error(reply.error));
    else pending.resolve(reply);
  });
  let seq = 0, revision = 0, recycled;
  function request(kind, extra = {}) {
    if (failed) throw failed;
    const message = { seq: ++seq, at: revision, kind, ...extra };
    const pending = new Promise((ok, no) => replies.set(message.seq, {resolve: ok, reject: no}));
    if (kind === 'step' || kind === 'poses') {
      message.recycled = recycled;
      recycled = undefined;
    }
    worker.postMessage(message, message.recycled ? [message.recycled] : []);
    return pending;
  }
  try {
    await ready;
    const initial = await request('warm', { count: warm });
    revision = initial.revision;
    assert.equal(revision, warm);
    const actualPoses = createHash('sha256'), sim = [], pack = [], lag = [], commandLog = [];
    const mainWakeIntervals = [];
    const start = nowMs();
    let lastWake = start;
    const heartbeat = setInterval(() => {
      const t = nowMs();
      mainWakeIntervals.push(t - lastWake);
      lastWake = t;
    }, Math.round(1000 * FIXED_REAL_SECONDS)).unref();
    for (let i = 0; i < steps; ++i) {
      if (commands.has(i)) {
        const ack = await request('setEventAutoPause', { enabled: commands.get(i) });
        assert.equal(ack.revision, revision);
        assert.equal(ack.enabled, commands.get(i));
        commandLog.push({ seq: ack.seq, revision, enabled: ack.enabled });
      }
      const result = await request('step');
      assert.equal(result.revision, ++revision);
      sim.push(result.simulationMs); pack.push(result.packMs); lag.push(result.received - result.sent);
      actualPoses.update(new Uint8Array(result.positions));
      recycled = result.positions;
    }
    const workerWallMs = nowMs() - start;
    clearInterval(heartbeat);
    const posesHash = actualPoses.digest('hex');
    assert.equal(posesHash, expectedPoses, 'per-step ID and xy stream diverged');
    const sample = { positions: { pack: [], lag: [] }, save: { pack: [], lag: [] } };
    let latest;
    for (let i = 0; i < 12; ++i) {
      // Alternate order on the frozen final revision. Both use a real worker hop.
      for (const kind of i % 2 ? ['poses', 'export'] : ['export', 'poses']) {
        const reply = await request(kind);
        assert.equal(reply.revision, revision);
        const row = kind === 'poses' ? sample.positions : sample.save;
        row.pack.push(reply.packMs);
        row.lag.push(reply.received - reply.sent);
        if (kind === 'poses') recycled = reply.positions;
        else latest = reply.save;
      }
    }
    assert.equal(latest, expectedSave, 'canonical snapshots differ');
    const saveBytes = Buffer.byteLength(latest), positionBytes = recycled.byteLength;
    const frozen = rows => ({ packMs: stats(rows.pack), arrivalAfterPostMs: stats(rows.lag) });
    console.log(JSON.stringify({ kind: 'node-worker-authoritative-prototype', node: process.version,
      experiment: { fixtureSha256: digest(raw), warm, steps, speed: SPEED, realSeconds: FIXED_REAL_SECONDS },
      population: control.citizens.length, buildings: control.buildings.length,
      gameSeconds: control.simTime - initial.gameTime, requestedWallMs: 1000 * FIXED_REAL_SECONDS * steps,
      workerWallMs, mainTimerIntervalsMs: mainWakeIntervals.length ? stats(mainWakeIntervals) : null,
      consumedCommands: commandLog, saveSha256: expectedSaveHash, poseStreamSha256: posesHash,
      saveBytes, positionBytes, sizeRatio: saveBytes / positionBytes, controlStepMs: stats(controlStep),
      workerStepMs: stats(sim), workerPositionPackMs: stats(pack), workerPositionArrivalMs: stats(lag),
      frozenTransport: { positions: frozen(sample.positions), jsonSave: frozen(sample.save) } }, null, 2));
  } finally { await worker.terminate(); }
}

if (isMainThread) await compare();
else await startWorker();
