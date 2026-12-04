// Optional second pass for profile-city-trace.py. No code from this probe loads in the game.
globalThis.cityEffectSampler = function cityEffectSampler(qa) {
  const { renderer } = qa;
  const { scene, engine } = renderer;
  const known = new WeakSet(Object.values(engine._compiledEffects));
  const variants = new Map(), frames = [], undo = [];
  let context, current;
  function intercept(target, key, handler) {
    const original = target[key];
    const own = Object.hasOwn(target, key);
    target[key] = function (...args) { return handler.call(this, original, args); };
    undo.push(() => { if (own) target[key] = original; else delete target[key]; });
  }
  // Capture the material that actually requested the effect, even when it is
  // inside the material readiness check for another mesh.
  const prototypes = new Set();
  for (const material of scene.materials) {
    let prototype = Object.getPrototypeOf(material);
    while (prototype && !Object.hasOwn(prototype, 'isReadyForSubMesh')) prototype = Object.getPrototypeOf(prototype);
    if (prototype) prototypes.add(prototype);
  }
  for (const prototype of prototypes) {
    intercept(prototype, 'isReadyForSubMesh', function (original, args) {
      const previous = context;
      context = this;
      try { return original.apply(this, args); } finally { context = previous; }
    });
  }
  intercept(engine, 'createEffect', function (original, args) {
    const at = performance.now(), effect = original.apply(this, args);
    const elapsed = performance.now() - at;
    if (!current) return effect;
    const key = effect.key;
    let variant = variants.get(key);
    if (!variant) {
      variant = { id: variants.size, shader: String(key).split('@')[0], defines: effect.defines,
        calls: 0, newObjects: 0, ms: 0, maxCallMs: 0 };
      variants.set(key, variant);
    }
    const fresh = !known.has(effect);
    if (fresh) known.add(effect);
    variant.calls++; variant.newObjects += Number(fresh); variant.ms += elapsed;
    variant.maxCallMs = Math.max(variant.maxCallMs, elapsed);
    current.calls++; current.ms += elapsed; current.newObjects += Number(fresh);
    if (fresh || elapsed >= 5) current.requests.push({ variant: variant.id, fresh, ms: elapsed,
      material: context?.name || null, materialClass: context?.getClassName?.() || null });
    return effect;
  });
  // The resident marker re-enters the scene once for each detailed character
  // entering the registry. Read the resulting pose after the renderer finishes.
  const residentMarker = /^citizen-(\d+)-inspired$/;
  let activated;
  intercept(scene, 'addMesh', function (original, args) {
    const count = this.meshes.length;
    const result = original.apply(this, args);
    if (activated && this.meshes.length > count) {
      const match = residentMarker.exec(args[0].name);
      if (match) activated.add(Number(match[1]));
    }
    return result;
  });
  const residents = new Map(qa.state.citizens.map(c => [c.id, c]));
  intercept(renderer, 'draw', function (original, args) {
    current = { frame: frames.length, simTime: args[0].simTime, calls: 0, newObjects: 0, ms: 0, requests: [],
      activatedResidents: 0, homeStages: {}, child: 0, playing: 0 };
    activated = new Set();
    try { return original.apply(this, args); }
    finally {
      for (const id of activated) {
        const resident = residents.get(id);
        const root = renderer.actors.rootFor({citizenId: id});
        const stage = root?.metadata?.homeVisit?.stage ?? 'withoutHomeStage';
        current.homeStages[stage] = (current.homeStages[stage] || 0) + 1;
        if (resident?.age < 16) current.child++;
        if (resident?.playing) current.playing++;
      }
      current.activatedResidents = activated.size;
      if (current.activatedResidents !== 0 || current.calls !== 0) frames.push(current);
      else frames.push({frame: current.frame, simTime: current.simTime, calls: 0, activatedResidents: 0});
      current = null; activated = null;
    }
  });
  return () => {
    while (undo.length) undo.pop()();
    return { frames, variants: [...variants.values()] };
  };
};
