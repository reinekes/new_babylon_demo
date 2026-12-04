// Tape values are JSON state, just like the normal game save. Intern paths to
// avoid writing the same property names for every citizen in every frame.
const own = (value, key) => Object.hasOwn(value, key);
const composite = value => value !== null && typeof value === 'object';
const copy = value => composite(value) ? JSON.parse(JSON.stringify(value)) : value;

// Objects inside both ordered collections have identity beyond their array position.
// An explicit order edit preserves the renderer's references across deaths or reordering.
const orderField = '$order';
function elementKey(group, value) {
  return group === 'citizens' ? value.id : value.x + ',' + value.y;
}
function needsReorder(group, old, current) {
  const count = Math.min(old.length, current.length);
  for (let i = 0; i < count; ++i) {
    if (group === 'citizens' ? old[i].id !== current[i].id :
        old[i].x !== current[i].x || old[i].y !== current[i].y) return true;
  }
  return false;
}
function reorder(collection, group, keys) {
  const existing = new Map(collection.map(value => [elementKey(group, value), value]));
  collection.length = keys.length;
  for (let i = 0; i < keys.length; ++i) collection[i] = existing.get(keys[i]) || {};
}

export function createRecorder(state, {archiveRevision} = {}) {
  let archive = state.lifeAnalytics;
  let archiveStamp = archiveRevision?.(archive);
  const previous = copy(state);
  const paths = [], root = {};
  function descend(node, key) {
    const children = node.children || (node.children = Object.create(null));
    return children[key] || (children[key] = {parent: node, key: String(key)});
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
  function change(old, key, before, next, node, edits) {
    if (archiveRevision && node === root && key === 'lifeAnalytics') {
      const stamp = archiveRevision(next);
      if (composite(before) && archive === next && archiveStamp === stamp) return;
      archive = next;
      archiveStamp = stamp;
    }
    const child = descend(node, key);
    if (composite(next) && composite(before) && Array.isArray(next) === Array.isArray(before)) {
      diff(before, next, child, edits);
    } else {
      const value = copy(next);
      edits.push(intern(child), value);
      write(old, key, copy(value));
    }
  }
  function diff(old, current, node, edits) {
    if (Array.isArray(current)) {
      if (node.parent === root && (node.key === 'citizens' || node.key === 'buildings') &&
          needsReorder(node.key, old, current)) {
        const keys = current.map(value => elementKey(node.key, value));
        edits.push(intern(descend(node, orderField)), keys);
        reorder(old, node.key, keys);
      }
      for (let i = 0; i < current.length; ++i) {
        const next = current[i];
        if (next === undefined) {
          if (own(old, i)) {
            edits.push(~intern(descend(node, i)), null);
            delete old[i];
          }
        } else if (old[i] !== next) change(old, i, old[i], next, node, edits);
      }
      if (old.length !== current.length) {
        edits.push(intern(descend(node, 'length')), current.length);
        old.length = current.length;
      }
      return;
    }
    // Count additions in this pass. Only enumerate the shadow's keys again on
    // an actual deletion, including an addition and deletion in the same step.
    let count = 0;
    let oldCount = node.shadow === old && node.count !== undefined ? node.count : Object.keys(old).length;
    const keys = Object.keys(current);
    for (let i = 0; i < keys.length; ++i) {
      const key = keys[i], next = current[key];
      if (next === undefined) continue;
      ++count;
      let before = old[key];
      if (before === next) continue;
      if ((before === undefined || typeof before === 'function' || key === '__proto__') && !own(old, key)) {
        ++oldCount;
        before = undefined;
      }
      change(old, key, before, next, node, edits);
    }
    if (count < oldCount) {
      for (const key of Object.keys(old)) {
        if (own(current, key) && current[key] !== undefined) continue;
        edits.push(~intern(descend(node, key)), null);
        delete old[key];
      }
    }
    node.shadow = old;
    node.count = count;
  }
  return {
    paths,
    acknowledge(incomingPaths, edits) {
      apply(previous, incomingPaths, edits, root);
    },
    capture(current) {
      const edits = [];
      diff(previous, current, root, edits);
      return edits;
    }
  };
}

function write(target, key, value) {
  if (key === '__proto__') Object.defineProperty(target,key,{value,enumerable:true,writable:true,configurable:true});
  else target[key] = value;
}

function apply(state, paths, edits, shadow) {
  for (let i = 0; i < edits.length; i += 2) {
    const id = edits[i], path = paths[id < 0 ? ~id : id];
    let parent = state, node = shadow;
    for (let j = 0; j < path.length - 1; ++j) {
      parent = parent[path[j]];
      if (node) node = node.children?.[path[j]];
    }
    const last = path[path.length - 1];
    if (path.length === 2 && last === orderField && (path[0] === 'citizens' || path[0] === 'buildings')) {
      reorder(parent, path[0], edits[i + 1]);
      continue;
    }
    if (node && (id < 0 || !own(parent, last))) node.count = undefined;
    if (id < 0) delete parent[last];
    else write(parent, last, shadow ? copy(edits[i + 1]) : edits[i + 1]);
  }
}

export function applyEdits(state, paths, edits) {
  apply(state, paths, edits);
}
