import {applyEdits, createRecorder, fingerprint, reconcileState} from './state-delta.mjs';

export function createPlaybackProbe({state, renderer, advance, start, pause}) {
  const p = {on: false, finished: false, renderer};
  let authority, tape, mode, trace, recorder, row, startTime, virtualNow, warm, frame;
  let previousCallback, initialPositions, expectedTime, resolveDone, measurements;
  const paths = new Set(), moved = new Set();
  const camera = renderer.camera;
  const originalCitizens = new Map(state.citizens.map(c => [c.id, c]));
  const sceneCamera = () => [camera.alpha, camera.beta, camera.radius, camera.target.x, camera.target.y, camera.target.z];
  function timed(name, fn) {
    const t = performance.now();
    try {return fn();}
    finally {
      const end = performance.now();
      row[name] = end - t;
      if (trace) performance.measure('city:' + name, {start:t, end, detail:{frame}});
    }
  }
  p.prepare = async (options) => {
    await renderer.detailsReady; await renderer.actors.residentDetailsReady();
    renderer.home();
    if (state.population !== 1004 || state.buildings.length !== 520 || renderer.mode !== '3d' ||
      camera.radius !== 55 || renderer.quality !== 'high' || document.hidden) throw Error('Wrong initial fixture');
    mode = options.mode; trace = options.trace; warm = options.warm;
    const intervals = options.intervals;
    tape = mode === 'record' ? {intervals, frames: [], warm} : await (await fetch('/__tape')).json();
    if (tape.intervals.length < intervals.length || warm !== tape.warm ||
      intervals.some((dt, i) => dt !== tape.intervals[i])) throw Error('Recording intervals mismatch');
    if (mode !== 'record') {
      if (tape.frames.length < intervals.length) throw Error('Recording has too few frames');
      tape.frames.length = intervals.length;
      tape.intervals.length = intervals.length;
    }
    recorder = mode === 'record' ? createRecorder(state) : null;
    if (mode !== 'record') authority = JSON.parse(JSON.stringify(state));
    initialPositions = new Map(state.citizens.map(c => [c.id, [c.x, c.y]]));
    for (const [object, key, name] of [[renderer, 'draw','draw'], [renderer.actors,'update','actors'],
      [renderer.scene, 'render','scene'], [renderer.buildings,'sync','buildings']]) {
      const original = object[key];
      object[key] = function(...args) {
        return row ? timed(name, () => original.apply(this,args)) : original.apply(this,args);
      };
    }
    p.done = new Promise(resolve => {resolveDone = resolve;});
    frame = -1; measurements = []; virtualNow = performance.now();
    start(virtualNow); p.on = true;
  };
  p.begin = (timestamp) => {
    if (frame + 1 === tape.intervals.length) {
      // The next actual rAF timestamp closes the last presented interval.
      if (frame >= warm) measurements.at(-1).interval = timestamp - previousCallback;
      pause(); p.on = false; p.finished = true; resolveDone(); return null;
    }
    if (frame >= warm) measurements.at(-1).interval = timestamp - previousCallback;
    previousCallback = timestamp; ++frame;
    virtualNow += tape.intervals[frame];
    if (mode === 'record') {
      const progress = Math.max(0, (frame - warm) / (tape.intervals.length - warm));
      // First half at Home, then a short orbit there and back.
      camera.alpha = Math.PI / 3 + (progress < .5 ? 0 : .15 * Math.sin((progress-.5)*Math.PI*4));
    } else {
      const [alpha,beta,radius,x,y,z] = tape.frames[frame].camera;
      camera.alpha = alpha; camera.beta = beta; camera.radius = radius; camera.target.set(x,y,z);
    }
    row = {frame}; startTime = performance.now();
    if (frame === warm) expectedTime = state.simTime;
    return virtualNow;
  };
  p.step = (...args) => {
    if (!p.on) return advance(...args);
    let result;
    if (mode === 'replay') {
      timed('apply', () => {
        applyEdits(authority,tape.paths,tape.frames[frame].edits);
        reconcileState(state,authority);
      });
    } else {
      result = timed('simulation', () => advance(...args));
    }
    row.pose = fingerprint(state); row.gameTime = state.simTime;
    if (mode === 'record') tape.frames.push({edits: recorder.capture(state), pose:row.pose, camera:sceneCamera()});
    else if (row.pose !== tape.frames[frame].pose) {
      const first = authority?.citizens.findIndex((c,i) => {const a=state.citizens[i]; return a.x!==c.x || a.y!==c.y || a.phase!==c.phase || JSON.stringify(a.cargo)!==JSON.stringify(c.cargo);});
      throw Error('Different city at frame ' + frame + ' ' + row.pose + ' != ' + tape.frames[frame].pose + ', authority ' + fingerprint(authority) + ', resident index ' + first);
    }
    return result;
  };
  p.end = () => {
    if (!p.on) return;
    if (row.pose === undefined) throw Error('Game stopped at frame ' + frame);
    row.active = renderer.scene.getActiveMeshes().length;
    row.meshes = renderer.scene.meshes.length;
    if (frame >= warm) measurements.push(row);
    if (mode !== 'record') {
      const expected = tape.frames[frame].camera, actual = sceneCamera();
      if (actual.some((v,i) => Math.abs(v-expected[i]) > 1e-6)) throw Error('Camera mismatch at ' + frame);
    }
    if (trace) performance.measure('city:frame',{start:startTime,end:performance.now(),detail:{frame}});
    row = null;
  };
  p.result = async () => {
    await p.done;
    if (recorder) {
      tape.paths = recorder.paths;
      const response = await fetch('/__tape',{method:'POST',body:JSON.stringify(tape)});
      if (!response.ok) throw Error('Cannot save tape: '+response.status);
    }
    for (const c of state.citizens) {
      const [x,y] = initialPositions.get(c.id) ?? [];
      if (x !== c.x || y !== c.y) moved.add(c.id);
      if (originalCitizens.get(c.id) !== c) throw Error('Lost citizen object identity '+c.id);
    }
    for (const f of tape.frames) paths.add(f.camera[0]);
    const gl = renderer.engine._gl, extension = gl.getExtension('WEBGL_debug_renderer_info');
    const endJSON = JSON.stringify(state, (key, value) =>
      value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])) : value);
    const sha = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(endJSON));
    const sorted = measurements.map(r=>r.interval).sort((a,b)=>a-b);
    const seconds = sorted.reduce((a,b)=>a+b,0)/1000;
    // The usual HUD uses the game's scripted clock in this benchmark. The
    // post-measurement screenshot shows the observed browser interval instead.
    renderer.metrics.textContent = (measurements.length / seconds).toFixed(2) + ' FPS · замер Chrome';
    return {mode, warm, frames:measurements.length, seconds, fps:measurements.length/seconds, p50:sorted[Math.ceil(sorted.length*.5)-1],
      p95:sorted[Math.ceil(sorted.length*.95)-1], startGame:expectedTime, endGame:state.simTime, simulated:state.simTime-expectedTime,
      population:state.population, buildings:state.buildings.length, citizensMoved:moved.size, cameraAngles:paths.size,
      hash:Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join(''), webgl:renderer.engine.webGLVersion,
      gpu:gl.getParameter(extension ? extension.UNMASKED_RENDERER_WEBGL : gl.RENDERER), radius:camera.radius,
      quality:renderer.quality, viewport:[innerWidth,innerHeight], assetErrors:renderer.detailQueue.errors, rows:measurements};
  };
  return p;
}
