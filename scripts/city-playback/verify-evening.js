// Evaluate in the game page with the cityQA test adapter and the year 202 save loaded.
(async () => {
  const qa = window.cityQA;
  const {renderer, state} = qa;
  const {scene, camera, B} = renderer;
  await renderer.detailsReady;
  await renderer.actors.residentDetailsReady();
  renderer.home();
  if (state.population !== 1004 || renderer.quality !== 'high' || camera.radius !== 55) {
    throw Error('Expected the evening fixture, high quality and the starting city view');
  }

  const rect = renderer.canvas.getBoundingClientRect();
  const rootFor = citizen => renderer.actors.rootFor({citizenId: citizen.id});
  function enteringChildren() {
    return state.citizens.filter(citizen => {
      const root = rootFor(citizen);
      return citizen.age < 16 && root?.isEnabled() && root.metadata?.homeVisit?.stage === 'enter';
    });
  }
  function project(root, height) {
    const {x, y, z} = root.position;
    return B.Vector3.Project(
      new B.Vector3(x, y + height * root.scaling.y, z),
      B.Matrix.IdentityReadOnly, scene.getTransformMatrix(),
      camera.viewport.toGlobal(rect.width, rect.height)
    );
  }
  function inside(p) {
    return p.z >= 0 && p.z <= 1 && p.x >= 0 && p.x < rect.width && p.y >= 0 && p.y < rect.height;
  }
  function redraw() {
    camera.getViewMatrix(true);
    camera.getProjectionMatrix(true);
    renderer.draw(state, null, performance.now(), {paused: true, speed: 4});
  }
  function pickCitizen(root, id) {
    for (const height of [.85, 1.15, .55, 1.45, .32]) {
      const point = project(root, height);
      if (!inside(point)) continue;
      for (const dx of [0, -1, 1, -2, 2]) {
        const picked = renderer.pick(rect.left + point.x + dx, rect.top + point.y, true);
        if (picked?.citizenId === id) {
          return {x: Math.round(point.x + dx), y: Math.round(point.y), citizenId: id};
        }
      }
    }
    return null;
  }
  function sample(citizen, testPick = true) {
    const root = rootFor(citizen);
    const visit = root.metadata.homeVisit;
    const shadows = renderer.shadow.getShadowMap().renderList || [];
    const casters = shadows.filter(mesh => mesh === root || mesh.isDescendantOf(root));
    const point = project(root, .85);
    const children = enteringChildren();
    const yawDelta = root.rotation.y - visit?.yaw;
    return {
      radius: camera.radius, id: citizen.id, age: citizen.age,
      rig: root.metadata.distantResident ? 'shared' : 'detailed',
      inFrame: inside(point), screen: [point.x, point.y], position: root.position.asArray(),
      yaw: root.rotation.y, home: citizen.home, stage: visit?.stage,
      routeYaw: visit?.yaw, deck: visit?.deck, routeHeight: visit?.height,
      routeYawError: visit ? Math.abs(Math.atan2(Math.sin(yawDelta), Math.cos(yawDelta))) : null,
      floorY: visit?.deck === undefined ? null : visit.deck + visit.height,
      shadowCount: casters.length, caster: casters[0]?.name,
      picking: testPick && inside(point) ? pickCitizen(root, citizen.id) : null,
      entryCount: children.length,
      sharedEntries: children.filter(person => rootFor(person).metadata.distantResident).length,
      entriesOnscreen: children.filter(person => inside(project(rootFor(person), .85))).length
    };
  }
  const startingView = renderer.captureView();
  const startingFocus = renderer.focusCitizenId;
  const startingInspection = renderer.inspected;
  const startingSelection = renderer.selection;
  let children = [];
  qa.start();
  try {
    const started = performance.now();
    while (qa.running() && state.simTime < 144763 && performance.now() - started < 85000) {
      await new Promise(requestAnimationFrame);
      if (state.simTime < 144747) continue;
      children = enteringChildren();
      if (children.length >= 25) break;
    }
    qa.pause();
    if (children.length < 25) {
      throw Error('Mass home entry not reached at ' + state.simTime + '; children ' + children.length);
    }
    renderer.focusCitizenId = null;
    renderer.inspected = null;
    redraw();

    const shown = children.filter(c => inside(project(rootFor(c), .85))).sort((a, b) => a.id - b.id);
    // The second run can explicitly request the first run's child for an exact comparison.
    const child = shown.find(c => c.id === window.eveningChildId) || shown[0] || children[0];
    const home = sample(child);
    renderer.overview();
    redraw();
    const map = sample(child);

    const {x, y, z} = rootFor(child).position;
    camera.setTarget(new B.Vector3(x, y + .65, z));
    camera.alpha = startingView.alpha;
    camera.beta = startingView.beta;
    camera.radius = 55;
    redraw();
    const far = sample(child);
    renderer.inspected = {citizenId: child.id};
    redraw();
    const selected = sample(child);
    renderer.inspected = null;
    redraw();
    const deselected = sample(child);

    camera.radius = 8;
    redraw();
    let close = sample(child);
    const attempted = [camera.alpha];
    // Try other sides of the same doorway if a wall occludes the child.
    for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
      if (close.picking) break;
      camera.alpha = angle;
      attempted.push(angle);
      redraw();
      close = sample(child);
    }
    if (close.picking) {
      renderer.inspected = {citizenId: close.picking.citizenId};
      redraw();
    }
    const closePicked = sample(child, false);
    return {
      simTime: state.simTime, population: state.population, buildings: state.buildings.length,
      child: child.id, age: child.age, home, map, far, selected, deselected, close, closePicked, attempted,
      assetErrors: renderer.detailQueue.errors.length, webgl: renderer.engine.webGLVersion
    };
  } finally {
    qa.pause();
    renderer.inspected = startingInspection;
    renderer.focusCitizenId = startingFocus;
    renderer.mapOverview = false;
    renderer.restoreView(startingView);
    renderer.selection = startingSelection;
  }
})()
