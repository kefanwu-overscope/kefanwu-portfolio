// Every model a play may ask for, loaded through ctx.models and drawn once on the bench's stage, with shader errors on.
//   node tools/play-tests/models-browser.cjs <folder for the pictures>
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), fs = require('node:fs');
const OUT = process.argv[2] || '.'; fs.mkdirSync(OUT, { recursive: true });
const DETAIL = ['steering', 'brakeSim', 'pool', 'carbonSeat', 'telecaster', 'education', 'scanner', 'lineFollower', 'vineRobot', 'materialTest'];
const JOBS = [...DETAIL.map((key) => ({ name: key, kind: 'detail', args: [key] })), ...['steering', 'vineRobot', 'materialTest'].map((key) => ({ name: `${key}-half`, kind: 'detail', args: [key, { motion: true }], seek: 0.3 })),
  { name: 'weld', kind: 'file', args: ['steering-machines-20261221/weld.glb.gz', { shop: true, unit: 0.001 }] }, { name: 'room-pool', kind: 'room', args: ['pool'] }, { name: 'texture', kind: 'texture', args: ['assets/model-tour/steering-machines-20261221/knurl-n.webp', { repeat: [4, 4] }] }];
(async () => {
  const lab = await bench(); let failed = 0;
  try {
    const page = await lab.open('play=example&project=none&seed=7&room=0', { width: 900, height: 700 }); await page.playing();
    await page.evaluate(() => { const { play } = window.__exp; play.manual(true); window.__own = play.context.stage.scene.children.filter((one) => !one.isLight); for (const one of window.__own) one.visible = false; document.querySelector('.play-hud').style.opacity = 0; });
    for (const job of JOBS) {
      const before = page.errors.length;
      const said = await page.evaluate(async ({ kind, args, seek, name }) => {
        const { play } = window.__exp, { context: ctx } = play, { THREE, stage } = ctx; window.__last?.removeFromParent();
        const got = await ctx.models[kind](...args); let root = got.root, parts = 0;
        if (kind === 'texture') { root = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x9a9da1, metalness: 1, roughness: 0.4, normalMap: got })); ctx.own(root); }
        let moved = null;
        // (how many parts stand, turn, bend or show differently after a seek)
        if (seek !== undefined) { const look = () => got.nodes.map((n) => JSON.stringify([n.position.toArray(), n.quaternion.toArray().map((v) => +v.toFixed(5)), n.scale.toArray(), n.visible, [n.material].flat().map((m) => m.opacity), n.geometry.attributes.position.version])); got.seek(0); const from = look(); got.seek(seek); moved = look().filter((v, i) => v !== from[i]).length; }
        stage.scene.add(root); window.__last = root; root.updateWorldMatrix(true, true); root.traverse((one) => { if (one.isMesh) parts++; });
        const box = new THREE.Box3(); root.traverse((one) => { if (one.isMesh && one.visible) box.expandByObject(one); }); const size = box.getSize(new THREE.Vector3());
        stage.scene.fog = null; ctx.place(ctx.fit({ box, yaw: 30, pitch: 18, fill: 0.9, rect: { x: 0, y: 0, width: innerWidth, height: innerHeight } })); play.step(1 / 60); await new Promise((r) => setTimeout(r, 60)); play.step(1 / 60);
        const gl = ctx.renderer.getContext(), pixels = new Uint8Array(4 * 40 * 40); play.step(1 / 60); gl.readPixels(gl.drawingBufferWidth / 2 - 20, gl.drawingBufferHeight / 2 - 20, 40, 40, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return { name, parts, moved, size: size.toArray().map((v) => +v.toFixed(2)), finite: size.toArray().every(Number.isFinite), glError: gl.getError(), names: got.names?.().slice(0, 4) };
      }, job).catch((error) => ({ name: job.name, error: String(error).slice(0, 400) }));
      await page.screenshot({ path: `${OUT}/m-${job.name}.png` });
      const errors = page.errors.slice(before), ok = !said.error && said.finite && said.parts > 0 && said.moved !== 0 && said.glError === 0 && !errors.length; if (!ok) failed++;
      console.log(ok ? 'ok  ' : 'FAIL', JSON.stringify(said), errors.join(' | ').slice(0, 600));
    }
    const frames = await page.evaluate(async () => { const { play } = window.__exp; play.manual(false); await new Promise((r) => setTimeout(r, 400)); const f = play.frames(); return [Object.keys(f), Object.keys(f.work || {}), f.count > 0]; }); console.log('frames()', JSON.stringify(frames)); assert.ok(frames[2]);
    await page.evaluate(() => window.__exp.play.close()); await page.phase('idle'); const memory = await page.evaluate(() => window.__exp.play.memory); console.log('left', JSON.stringify(memory));
    assert.ok(memory.after.geometries === 0 && memory.after.textures <= 2 && memory.after.programs <= 1, 'more is left than after any first play');
  } catch (error) { failed++; console.log('FAIL', String(error.stack || error).slice(0, 600)); } finally { await lab.close(); }
  console.log(failed ? `${failed} failed` : 'all ok'); process.exitCode = failed ? 1 : 0;
})();
