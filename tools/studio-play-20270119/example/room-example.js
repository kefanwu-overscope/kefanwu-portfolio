// The example of a play in the room, without a core: it drags the exhibit round, leaves a mark on the floor that stays, and can change to a stage and back.
export async function create(ctx) {
  const { THREE, hud, input, room } = ctx, { root } = room.exhibit, start = root.rotation.y;
  const turn = hud.slider({ label: 'Turn', slot: 'center', min: -90, max: 90, step: 1, value: 0, keys: { less: 'ArrowLeft', more: 'ArrowRight' }, onInput: () => room.changed({ shadows: true }) });
  const mark = hud.button({ label: 'Leave a mark', slot: 'right', keys: ['Space'], hint: 'Space' });
  const place = hud.switch({ label: 'Place', slot: 'left', options: [{ value: 'room', label: 'Room' }, { value: 'stage', label: 'Stage' }], onChange: async (value) => { if (value === 'stage') look(); await ctx.show(value); } });
  const { stage } = ctx; stage.light({ radius: 1 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.3, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0x9a9da1, metalness: 1, roughness: 0.3 })); ball.castShadow = true; stage.scene.add(ball);
  const look = () => ctx.place(ctx.fit({ box: new THREE.Box3().setFromObject(ball), pitch: 10, fill: 0.7, camera: stage.camera }), stage.camera);
  const own = room.add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 16, 48), new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.5 })));
  own.position.copy(room.exhibit.center).setY(room.exhibit.box.max.y + 0.05);
  let marks = 0, orbit = null;
  return {
    enter() { orbit = ctx.orbit({ camera: room.camera, view: room.view, yaw: [room.view.yaw - 25, room.view.yaw + 25], pitch: [0, 40] }); input.on('down', () => hud.say('Drag to look round')); },
    update(dt) {
      root.rotation.y = start + turn.value * Math.PI / 180; own.rotation.y += dt; room.moving([own, root]); orbit.enabled = place.value === 'room';
      if (mark.hit()) { marks++; const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 40), new THREE.MeshStandardMaterial({ color: 0xece9e2, roughness: 0.6 })); spot.position.set(room.exhibit.center.x + marks * 0.12 - 0.2, room.floorY + 0.002, room.exhibit.center.z + 0.6); spot.receiveShadow = true; room.keep(spot); }
      if (marks === 3) { ctx.finish({ ok: true, score: 100 + Math.round(Math.abs(turn.value)) }); }
    },
    get state() { return { marks, turn: turn.value }; },
    again() { marks = 0; mark.forget(); },
    display: (state) => ({ big: state.marks, up: 'OF', down: 3 }),
    outcome: () => 'Three marks stay on the floor.',
    resize() { look(); },
    leave() { root.rotation.y = start; },
  };
}
