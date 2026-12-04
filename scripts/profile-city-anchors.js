// DevTools diagnostic. This hook receives the original search result after
// ambientAnchor returns, before the stock seek function mutates the animal.
globalThis.createCityAnchorSampler = function () {
  const previous = new WeakMap();
  const frames = new Map();
  const animals = new Map();

  function counters() {
    return {calls:0, failed:0, repeatedFailures:0, repeatedMs:0, searchMs:0, unexpectedPairs:0};
  }

  return {
    observe(actor, state, occupied, found, duration) {
      const frame = globalThis.cityAnchorFrame;
      const name = actor.species + '/' + actor.index;
      const last = previous.get(actor);
      const repeated = last?.frame === frame;
      const equal = repeated && last.state === state && last.buildings === state.buildings &&
        last.count === state.buildings.length && last.species === actor.species && last.index === actor.index &&
        occupied.length === last.occupied.length && occupied.every((p,i) =>
          p.x === last.occupied[i][0] && p.y === last.occupied[i][1]);
      const prevFound = repeated && last.found;
      const sameFailure = equal && !prevFound && !found;
      if (!frames.has(frame)) frames.set(frame, counters());
      if (!animals.has(name)) animals.set(name, counters());
      for (const entry of [frames.get(frame), animals.get(name)]) {
        entry.calls++;
        entry.searchMs += duration;
        if (!found) entry.failed++;
        if (sameFailure) {
          entry.repeatedFailures++;
          entry.repeatedMs += duration;
        } else if (repeated) {
          entry.unexpectedPairs++;
        }
      }
      previous.set(actor, {frame, state, buildings:state.buildings, count:state.buildings.length,
        species:actor.species, index:actor.index, occupied:occupied.map(p => [p.x,p.y]), found});
    },
    finish() {
      const total = counters();
      for (const row of frames.values()) {
        for (const key of Object.keys(total)) total[key] += row[key];
      }
      for (const key of Object.keys(total)) total[key] = Math.round(total[key]*1000)/1000;
      return {method:'Existing synchronous ambientAnchor calls. Second failed search for same actor within a displayed frame counted only when species, index, state/buildings identity and count, ordered occupied coordinates and null results match. Search milliseconds exclude observation and candidate-list setup.',
        frames:Object.fromEntries(frames), animals:Object.fromEntries(animals), total};
    }
  };
};
