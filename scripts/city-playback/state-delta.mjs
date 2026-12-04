// Tape values are JSON state, just like the normal game save. Intern paths to
// avoid writing the same property names for every citizen in every frame.
const own = (value, key) => Object.hasOwn(value, key);
const composite = value => value !== null && typeof value === 'object';
const copy = value => composite(value) ? JSON.parse(JSON.stringify(value)) : value;

export function createRecorder(state) {
  const previous = copy(state);
  const paths = [], root = {children: new Map()};
  function descend(node, key) {
    let child = node.children.get(key);
    if (!child) {
      child = {parent: node, key, children: new Map()};
      node.children.set(key, child);
    }
    return child;
  }
  function intern(node) {
    if (node.id === undefined) {
      const parts = [];
      for (let part = node; part.parent; part = part.parent) parts.push(part.key);
      node.id = paths.length;
      paths.push(parts.reverse());
    }
    return node.id;
  }
  function diff(old, current, node, edits) {
    for (const key of Object.keys(old)) {
      if (own(current, key) && current[key] !== undefined) continue;
      edits.push(~intern(descend(node, key)), null);
      delete old[key];
    }
    for (const key of Object.keys(current)) {
      const next = current[key], before = old[key];
      if (before === next || next === undefined) continue;
      const child = descend(node, key);
      if (composite(next) && composite(before) && Array.isArray(next) === Array.isArray(before)) {
        diff(before, next, child, edits);
      } else {
        const value = copy(next);
        edits.push(intern(child), value);
        old[key] = copy(value);
      }
    }
    if (Array.isArray(current) && old.length !== current.length) {
      edits.push(intern(descend(node, 'length')), current.length);
      old.length = current.length;
    }
  }
  return {paths, capture(current) {const edits = []; diff(previous, current, root, edits); return edits;}};
}

export function applyEdits(state, paths, edits) {
  for (let i = 0; i < edits.length; i += 2) {
    const id = edits[i], path = paths[id < 0 ? ~id : id];
    let parent = state;
    for (let j = 0; j < path.length - 1; ++j) parent = parent[path[j]];
    const last = path[path.length - 1];
    if (id < 0) delete parent[last];
    else parent[last] = edits[i + 1];
  }
}

// Includes all positions at microunit precision and citizen phase/cargo, plus
// building locations, type and level. The complete JSON is checked at the end.
export function fingerprint(state) {
  let hash = 2166136261;
  const word = n => {hash = Math.imul(hash ^ n, 16777619) >>> 0;};
  const text = s => {for (let i = 0; i < (s?.length || 0); ++i) word(s.charCodeAt(i));};
  word(Math.round(state.simTime * 1e5));
  for (const citizen of state.citizens) {
    word(citizen.id); word(Math.round(citizen.x * 1e6)); word(Math.round(citizen.y * 1e6));
    text(citizen.phase); text(JSON.stringify(citizen.cargo));
  }
  for (const b of state.buildings) {word(b.x); word(b.y); word(b.level); text(b.type);}
  return hash.toString(16);
}

// Presentation and autosaves can also mutate the state between simulation steps.
// Keep the reference timeline private, and reconcile into the existing game
// objects without letting either side retain the other's mutable children.
export function reconcileState(target, expected) {
  for (const key of Object.keys(target)) {
    if (!own(expected,key)) delete target[key];
  }
  for (const key of Object.keys(expected)) {
    const next = expected[key], before = target[key];
    if (before === next) continue;
    if (composite(next) && composite(before) && Array.isArray(next) === Array.isArray(before)) {
      reconcileState(before, next);
    } else {
      target[key] = copy(next);
    }
  }
  if (Array.isArray(expected)) target.length = expected.length;
}
