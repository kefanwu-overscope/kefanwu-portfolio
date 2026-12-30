// The example play: it uses every part of the frame once, and is not shipped. Open tools/studio-play-20270119/lab.html?play=example.
import * as core from './example-core.js';

export async function create(ctx) {
  const { THREE, hud, input, audio } = ctx, { scene, camera } = ctx.stage;

  // What is seen: a published model with its finishes, on a floor, in the studio light with a soft shadow.
  const brake = await ctx.models.detail('brakeSim'); ctx.progress(0.7);
  brake.root.scale.setScalar(0.28); brake.root.position.set(-0.55, 0, -0.35); brake.root.rotation.y = -0.5; scene.add(brake.root);
  const mesh = (geometry, material, x, y, z) => { const made = new THREE.Mesh(geometry, material); made.position.set(x, y, z); made.castShadow = made.receiveShadow = true; scene.add(made); return made; };
  const floor = mesh(new THREE.CircleGeometry(9, 64), new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.62 }), 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
  const foot = mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.06, 48), new THREE.MeshPhysicalMaterial({ color: 0x2a2c30, roughness: 0.42, metalness: 0.7 }), 0.32, 0.03, 0.1);
  const glass = mesh(new THREE.CylinderGeometry(0.085, 0.085, 1, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.06, transmission: 1, thickness: 0.01, ior: 1.45, side: THREE.DoubleSide }), 0.32, 0.56, 0.1); glass.castShadow = false;
  const ball = mesh(new THREE.SphereGeometry(0.06, 48, 32), new THREE.MeshPhysicalMaterial({ color: 0xc8552b, roughness: 0.34, clearcoat: 0.6 }), 0.32, 0.12, 0.1);
  const light = ctx.stage.light({ center: [0, 0.4, 0], radius: 1.5 });
  scene.background = new THREE.Color(0x15171a); scene.fog = new THREE.Fog(0x15171a, 4, 9);
  const box = new THREE.Box3(new THREE.Vector3(-0.95, 0, -0.5), new THREE.Vector3(0.6, 1.1, 0.4));

  // What is offered (three controls in one game, four in the other: more do not fit a phone): a hold button, a slider with a good range that stands up, a switch, a gauge with a band, a key of its own; and the row of lamps.
  const blow = hud.button({ label: 'Blow', slot: 'right', hold: true, keys: ['Space'], hint: 'Space' });
  const power = hud.slider({ label: 'Power', slot: 'left', vertical: true, min: 0.7, max: 1.4, step: 0.01, value: 1, band: [0.95, 1.15], wheel: true, keys: { less: 'KeyS', more: 'KeyW' }, hint: 'W S' });
  const air = hud.switch({ label: 'Air', slot: 'center', options: [{ value: 'calm', label: 'Calm', note: 'still air' }, { value: 'gusts', label: 'Gusts', note: 'it pushes' }], value: 'gusts', keys: ['KeyG'] });
  const level = hud.gauge({ label: 'Height', slot: 'center', band: core.BAND, bandLabel: 'Stay here' });
  const lamps = hud.lamps({ label: 'Held' });

  // (your own element: here a small key that looks from the side while it is held)
  const pad = document.createElement('button'); pad.type = 'button'; pad.className = 'play-button'; pad.textContent = 'Side';
  const side = hud.custom(pad, { slot: 'right', name: 'Side view' });

  let orbit = null;
  ctx.own({ dispose: input.drag(pad, { down: () => orbit?.set({ yaw: 60 }), up: () => orbit?.set({ yaw: 14 }) }) });
  // The view that suits this screen and what of it is free; the floor fades out behind what is looked at, however far that is.
  const view = () => { const found = ctx.fit({ box, yaw: 14, pitch: 13, fill: 0.92, camera }); scene.fog.near = found.distance + 0.8; scene.fog.far = found.distance + 4; return found; };
  // A sound that runs on: built once there is a context, steered from then on.
  const wind = audio.voice((context, out) => {
    const source = context.createBufferSource(), filter = context.createBiquadFilter(), gain = context.createGain();
    source.buffer = audio.buffer('air', 1, (data) => { let last = 0, seed = 7; for (let i = 0; i < data.length; i++) { seed = Math.imul(seed, 16807) % 2147483647; last = last * 0.96 + (Math.abs(seed) / 1073741823 - 1) * 0.04; data[i] = last * 4; } });
    source.loop = true; filter.type = 'bandpass'; filter.frequency.value = 500; gain.gain.value = 0; source.connect(filter).connect(gain).connect(out); source.start();
    return { set: ({ level: to }) => gain.gain.setTargetAtTime(to, context.currentTime, 0.05) };
  });
  audio.cues({ bounce(sound, { gain, delay }) { sound.tone({ freq: 210, to: 120, seconds: 0.12, gain: 0.3 * gain, delay }); } }); // (a word of its own)

  return {
    core,
    // Two games of one machine. What a game names itself stands in the place of the play's own.
    modes: [
      { value: 'hold', label: 'Hold it', options: () => ({ power: power.value }) },
      { value: 'free', label: 'Free air', sign: 'Free air', line: 'Play with the ball. Nothing counts here.', free: true, options: () => ({ power: power.value, endless: true }), display: (state) => ({ big: `${Math.round(state.height * 100)}`, up: 'HEIGHT', down: '%' }) },
    ],
    // (what only one of the games needs)
    mode(value) { const free = value === 'free'; air.hide(!free); side.hide(!free); level.hide(free); },
    demo: { skill: 0.9, words: 'Autopilot playing' },
    input: () => ({ blow: blow.held }),
    view: (state) => [state.height, state.turn, state.held], angles: [1],
    // the display: a number and two short words; the lamps: how much of the five seconds
    display: (state) => ({ big: state.score, up: 'LEFT', down: Math.ceil(core.MOST_SECONDS - state.time) }),
    // music (none here: no set is named for this example in names.js): what drives it, and which of its two endings
    music: { heat: (state) => state.held / core.HOLD_SECONDS, won: (result) => result.ok },
    // what the rules report, and what one hears and reads then
    react: { in: 'tick', second: { sound: 'good', gain: 0.8 }, out: ({ held }) => held > 1 && { sound: 'miss', flash: 'It slipped out', hit: true }, floor: 'bounce', top: 'bounce' },
    enter() {
      orbit = ctx.orbit({ camera, view: view(), yaw: [-40, 60], pitch: [4, 50], speed: 0.25 });
      // A ball that is touched jumps: pointers, picking, a sound, and the live region.
      input.on('tap', (pointer) => { if (ctx.pick(pointer, ball).length) { hud.flash('That is the ball'); audio.tone({ freq: 520, to: 780, seconds: 0.16 }); } });
    },
    update() { ctx.runner.state.power = power.value; if (air.value === 'calm') ctx.runner.state.gust = 0; },
    draw({ view: now, phase }) {
      ball.position.y = 0.12 + now[0] * 0.86; ball.rotation.y = now[1];
      level.set(now[0]); lamps.set(now[2] / core.HOLD_SECONDS); wind.set({ level: phase === 'running' && blow.held ? 0.35 : 0 });
      light.follow([0, 0.4, 0]); foot.visible = glass.visible = true;
    },
    resize(width, height, { cut }) { orbit?.set({ ...view(), yaw: orbit.wanted.yaw, pitch: orbit.wanted.pitch }, { cut }); },
    outcome: (result) => (result.ok ? `Held after ${result.seconds.toFixed(1)} s.` : { text: 'The time is up.', detail: 'Short puffs hold it better.' }),
  };
}
