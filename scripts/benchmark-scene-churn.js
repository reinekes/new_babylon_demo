// Optional DevTools probe for a diagnostic run. Load with Runtime.evaluate.
// Count synchronous Babylon registry changes, including meshes reattached after sleep.
globalThis.cityMeshSampler = function cityMeshSampler(qa) {
  const { renderer } = qa;
  const { scene } = renderer;
  const undo = [];
  const frames = [];
  const totals = new Map();
  let phase = 'between';
  let row;
  let initial;
  let stopEffects;

  function intercept(target, key, handler) {
    const original = target[key];
    if (typeof original !== 'function') throw Error('Missing probe point: ' + key);
    const own = Object.hasOwn(target, key);
    target[key] = function (...args) { return handler.call(this, original, args); };
    undo.push(() => { if (own) target[key] = original; else delete target[key]; });
  }

  function sample() {
    return { meshes: scene.meshes.length, materials: scene.materials.length,
      skeletons: scene.skeletons.length, animatables: scene.animatables.length };
  }

  function trackPhase(target, key, name) {
    intercept(target, key, function (original, args) {
      const previous = phase;
      phase = name;
      try { return original.apply(this, args); } finally { phase = previous; }
    });
  }

  function trackMeshes(key) {
    intercept(scene, key, function (original, args) {
      const count = this.meshes.length;
      const result = original.apply(this, args);
      const delta = this.meshes.length - count;
      // The game calls addMesh/removeMesh for individual nodes. Ignore aggregate
      // recursive calls, whose individual children can already have been counted.
      if (Math.abs(delta) === 1) {
        const mesh = args[0];
        const name = String(mesh?.name || '(unnamed)').replace(/\d+/g, '#').slice(0, 100);
        const family = phase + '/' + name;
        const metric = delta > 0 ? 'added' : 'removed';
        let entry = totals.get(family);
        if (!entry) totals.set(family, entry = { family, added: 0, removed: 0 });
        entry[metric]++;
        if (row) row[metric]++;
      }
      return result;
    });
  }

  return {
    start() {
      if (initial) throw Error('Create a fresh sampler for each window');
      initial = sample();
      trackMeshes('addMesh');
      trackMeshes('removeMesh');
      trackPhase(renderer.actors, 'update', 'actors');
      trackPhase(renderer.buildings, 'sync', 'buildings');
      trackPhase(renderer.landscape, 'update', 'landscape');
      trackPhase(scene, 'render', 'scene');
      intercept(renderer, 'draw', function (original, args) {
        row = { index: frames.length, simTime: args[0].simTime, added: 0, removed: 0 };
        try { return original.apply(this, args); }
        finally { Object.assign(row, sample()); frames.push(row); row = null; }
      });
      stopEffects = globalThis.cityEffectSampler?.(qa);
    },
    stop() {
      if (!undo.length) throw Error('Sampler is not running');
      const effects = stopEffects?.();
      while (undo.length) undo.pop()();
      const final = sample();
      const families = [...totals.values()].sort((a, b) => b.added + b.removed - a.added - a.removed);
      const net = families.reduce((n, f) => n + f.added - f.removed, 0);
      return { initial, final, frames, families, unaccountedNet: final.meshes - initial.meshes - net, effects };
    }
  };
};
