globalThis.cityTraceWarmup = async function () {
  const qa = window.cityQA, renderer = qa.renderer;
  await renderer.detailsReady;
  await renderer.actors.residentDetailsReady();
  renderer.home();
  if (qa.state.population !== 1004 || qa.state.buildings.length !== 520 ||
      renderer.camera.radius !== 55 || renderer.quality !== 'high' || renderer.engine.webGLVersion !== 2 ||
      document.hidden || innerWidth !== 1440 || innerHeight !== 773) throw Error('Unexpected trace fixture');
  const start = qa.state.simTime;
  qa.start();
  while (qa.state.simTime - start < 12 && qa.running()) await new Promise(requestAnimationFrame);
  if (!qa.running()) throw Error('Simulation stopped during warmup');
  qa.pause();
};

globalThis.cityTraceSample = async function () {
  const qa = window.cityQA, renderer = qa.renderer, scene = renderer.scene;
  const undo = [];
  function wrap(target, method, name) {
    const original = target[method];
    target[method] = function (...args) {
      const start = performance.now();
      try { return original.apply(this, args); }
      finally { if (window.traceCityActive) performance.measure('city:'+name, {start, end:performance.now()}); }
    };
    undo.push(() => { target[method] = original; });
  }
  for (const [target, method, name] of [
    [renderer, 'draw', 'draw'], [renderer.actors, 'update', 'actors'], [scene, 'render', 'scene'],
    [renderer.buildings, 'sync', 'buildings'], [scene,'_evaluateActiveMeshes','activeMeshes']
  ]) wrap(target, method, name);
  let mainDrawStart;
  const startHook = scene.onBeforeDrawPhaseObservable.add(() => { mainDrawStart = performance.now(); });
  const endHook = scene.onAfterDrawPhaseObservable.add(() => {
    if (window.traceCityActive) performance.measure('city:mainDraw', {start:mainDrawStart, end:performance.now()});
  });
  const churn = cityMeshSampler(qa);
  try {
    await new Promise(requestAnimationFrame);
    const start = performance.now(), startSim = qa.state.simTime;
    qa.start();
    churn.start();
    window.traceCityActive = true;
    let frames = 0;
    while (qa.state.simTime-startSim < 24 && qa.running()) {
      await new Promise(requestAnimationFrame);
      frames++;
    }
    const wallSeconds = (performance.now()-start)/1000;
    return {frames, wallSeconds, startSim, endSim:qa.state.simTime, running:qa.running(),
      population:qa.state.population, buildings:qa.state.buildings.length, assetErrors:renderer.detailQueue.errors.length,
      radius:renderer.camera.radius, quality:renderer.quality, churn:churn.stop()};
  } finally {
    window.traceCityActive = false;
    qa.pause();
    scene.onBeforeDrawPhaseObservable.remove(startHook);
    scene.onAfterDrawPhaseObservable.remove(endHook);
    for (const restore of undo.reverse()) restore();
  }
};
