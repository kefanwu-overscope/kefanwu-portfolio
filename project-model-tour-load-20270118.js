// An analysis' load comes on while the field is watched (realism-20270118): the arrows grow and the colours follow them up to the analysis'
// own values, instead of a finished picture being uncovered. Only the way there is drawn: the field, its scale and the picture that is read are
// the analysis' own, unchanged, from the moment the load is full.
// On the way the colours are schematic: the seat's displacement is taken as the load's share of its own full value, the brake disc's stress
// likewise (so its factor of safety is the full one divided by the share). The analyses were run at the full load only; no number stands on the
// page before the load is full.
//   field: { load: 'share' }          displacement, u = 0 to 1 from nothing: the load's share of it. Comes on with the beat's `loads` arrows.
//   field: { load: 'safety', ... }    factor of safety, u = 0 at 6 and more to 1 at 1. Full when the beat's `reading` stands. A second, harder
//                                     case grows out of the first over the beat's `stress` window, in place of a line passing over the disc.
// withLoad(toolkit) puts it round a tour's toolkit; the engine draws the field as ever, and this gives its shader the one factor more.
const smooth = (x) => { const u = Math.min(1, Math.max(0, x)); return u * u * (3 - 2 * u); };
const CODE = {
  share: { value: 'vValue * uLoad', stress: 'vStress * uLoad' },
  safety: { value: '(6.0 - (6.0 - 5.0 * vValue) / max(uLoad, 0.02)) / 5.0', stress: '(6.0 - (6.0 - 5.0 * vStress) / mix(0.4, 1.0, uStress)) / 5.0',
    wipe: 'smoothstep(0.0, 0.2, uStress)' }, // (0.4: the second case at the first one's own lowest factor of safety, 1.19 / 2.95; it grows from there)
};
// When a beat's load comes on, on the tour's own clock: [from, full]
export function loadWindow(beat) {
  const kind = beat?.field?.load; if (!kind) return null;
  const drawn = (name) => beat.overlays?.find((item) => item.kind === name)?.draw;
  return kind === 'share' ? drawn('loads') : [beat.field.sweep[0], drawn('reading')[1]];
}
// (the engine draws an arrow full long at 0.7 of its window: the share is the arrow's own length)
export const loadAt = (beat, t) => { const w = loadWindow(beat); if (!w) return 1; const drawn = smooth((t - w[0]) / (w[1] - w[0])); return beat.field.load === 'share' ? Math.min(1, drawn / 0.7) : drawn; };

export function withLoad(base) {
  return Object.freeze({
    ...base,
    conflicts(timeline, tools = {}) {
      const found = [...base.conflicts(timeline, tools)];
      for (const beat of timeline.beats) if (beat.field?.load) {
        const w = loadWindow(beat);
        if (!CODE[beat.field.load] || !w) found.push(`${beat.id}: its load has no way of coming on`);
        else if (!(w[1] > w[0] && w[1] < beat.field.out[0] && (!beat.field.stress || beat.field.stress[0] >= w[1] || beat.field.stress[1] <= w[0]))) found.push(`${beat.id}: its load is not full before the field goes or changes`);
      }
      return found;
    },
    director(context) {
      const inner = base.director(context), uLoad = { value: 1 }, dressed = new WeakSet(), kind = context.timeline.beats.find((beat) => beat.field?.load)?.field.load;
      // (the field's own surfaces and the skins of the parts that wear it: they come with the field's file, so they are looked for until they are there)
      let found = null, fresh = null;
      const dress = (scene) => {
        const field = scene.getObjectByName('tour-fea-field'); if (!field || found === field) return;
        scene.traverse(({ material }) => {
          if (!material?.uniforms?.uSweep || !material.fragmentShader?.includes('rainbow(vValue)') || dressed.has(material)) return;
          dressed.add(material); fresh = field; material.uniforms.uLoad = uLoad;
          material.fragmentShader = `uniform float uLoad;\n${material.fragmentShader.replace('rainbow(vValue)', `rainbow(${CODE[kind].value})`).replace('rainbow(vStress)', `rainbow(${CODE[kind].stress})`)}`;
          if (CODE[kind].wipe) material.fragmentShader = material.fragmentShader.replace(/float wipe = [^;]+;/, `float wipe = ${CODE[kind].wipe};`);
          material.needsUpdate = true;
        });
        found = field;
      };
      return {
        ...inner,
        stage(state, scene) {
          if (kind && scene) dress(scene);
          const beat = state.free || state.ended ? null : context.beatAt(state.t);
          uLoad.value = beat?.field?.load && !state.still ? loadAt(beat, state.t) : 1;
          return inner.stage(state, scene);
        },
        // (the changed shader is made ready before the beat that shows it)
        after(view) { if (fresh) { const mesh = fresh, { visible } = mesh; fresh = null; mesh.visible = true; view.renderer.compileAsync?.(mesh, view.camera, mesh.parent).catch(() => {}); mesh.visible = visible; } return inner.after?.(view); },
        signature: () => `${inner.signature()}|${uLoad.value.toFixed(3)}`,
      };
    },
  });
}
