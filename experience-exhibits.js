import { applyPhotoFinish } from './studio-photo-materials.js?v=steel-20261216';
import { installSourceMaterial } from './studio-inspector-materials.js?v=refined-20260930';

// Static source sample zero, with geometry/material provenance recorded in
// models/room-current/index.json. URLs hash the gzip bytes actually transferred.
// Regenerate this catalog with tools/room-exhibits/export.mjs.
// GENERATED CATALOG START
export const ROOM_EXHIBITS = Object.freeze({
  "steering": {
    "url": "models/room-current/steering.f96a09aaf3c75d73.glb.gz",
    "bytes": 444600,
    "triangles": 25552,
    "bounds": {
      "min": [
        -1.3999998569488525,
        0,
        -1.387578010559082
      ],
      "max": [
        1.3999998569488525,
        2.6226468086242676,
        1.387578010559082
      ]
    },
    "frontYaw": -0.5667292443623301
  },
  "vineRobot": {
    "url": "models/room-current/vineRobot.ea16b27563441d53.glb.gz",
    "bytes": 193024,
    "triangles": 17603,
    "bounds": {
      "min": [
        -1.33795166015625,
        0,
        -0.986328125
      ],
      "max": [
        1.33795166015625,
        2.8045654296875,
        0.986328125
      ]
    },
    "frontYaw": 1.0022718051098825
  },
  "javelin": {
    "url": "models/room-current/javelin.1487c63debb3ef82.glb.gz",
    "bytes": 264741,
    "triangles": 23162,
    "bounds": {
      "min": [
        -1.400634765625,
        0,
        -0.6468505859375
      ],
      "max": [
        1.400634765625,
        1.5047607421875,
        0.6468505859375
      ]
    },
    "frontYaw": 1.3258176636680326
  },
  "scanner": {
    "url": "models/room-current/scanner.776d168340b5a6ba.glb.gz",
    "bytes": 271566,
    "triangles": 21158,
    "bounds": {
      "min": [
        -1.44964599609375,
        0,
        -0.669921875
      ],
      "max": [
        1.44964599609375,
        1.989990234375,
        0.669921875
      ]
    },
    "frontYaw": -0.5317240057171826
  },
  "brakeSim": {
    "url": "models/room-current/brakeSim.a7c31c4b9a101575.glb.gz",
    "bytes": 87448,
    "triangles": 5751,
    "bounds": {
      "min": [
        -0.496826171875,
        0,
        -1.511474609375
      ],
      "max": [
        0.496826171875,
        2.7999267578125,
        1.511474609375
      ]
    },
    "frontYaw": -1.2924967077927758
  },
  "aura": {
    "url": "models/room-current/aura.e85c650cb61022f2.glb.gz",
    "bytes": 140557,
    "triangles": 13072,
    "bounds": {
      "min": [
        -1.303466796875,
        0,
        -1.3262939453125
      ],
      "max": [
        1.303466796875,
        1.6707763671875,
        1.3262939453125
      ]
    },
    "frontYaw": 0.8726646259971647
  },
  "carbonSeat": {
    "url": "models/room-current/carbonSeat.d229204f424e3103.glb.gz",
    "bytes": 215698,
    "triangles": 19384,
    "bounds": {
      "min": [
        -1.2686767578125,
        0,
        -1.39764404296875
      ],
      "max": [
        1.2686767578125,
        2.798583984375,
        1.39764404296875
      ]
    },
    "frontYaw": -0.5317239837032438
  },
  "seat": {
    "url": "models/room-current/seat.ad2622552b67c021.glb.gz",
    "bytes": 122501,
    "triangles": 9328,
    "bounds": {
      "min": [
        -1.45465087890625,
        0,
        -1.0745849609375
      ],
      "max": [
        1.45465087890625,
        2.026611328125,
        1.0745849609375
      ]
    },
    "frontYaw": 0.9453114442836704
  },
  "materialTest": {
    "url": "models/room-current/materialTest.bced6eaa6ef9bbcf.glb.gz",
    "bytes": 292148,
    "triangles": 14886,
    "bounds": {
      "min": [
        -0.5744431018829346,
        0,
        -0.5564211010932922
      ],
      "max": [
        0.5744431018829346,
        2.799999952316284,
        0.5564211010932922
      ]
    },
    "frontYaw": -0.531723990299728
  },
  "ansysCfd": {
    "url": "models/room-current/ansysCfd.7de2c7c1b72bde26.glb.gz",
    "bytes": 381517,
    "triangles": 15470,
    "bounds": {
      "min": [
        -2.4942526817321777,
        0,
        -0.8410531282424927
      ],
      "max": [
        2.4942526817321777,
        1.5253639221191406,
        0.8410531282424927
      ]
    },
    "frontYaw": 0.4636477140325156
  },
  "pool": {
    "url": "models/room-current/pool.d4baa4f11d1d1456.glb.gz",
    "bytes": 257658,
    "triangles": 14980,
    "bounds": {
      "min": [
        -0.49974173307418823,
        0,
        -1.399999976158142
      ],
      "max": [
        0.49974173307418823,
        0.6793400049209595,
        1.399999976158142
      ]
    },
    "frontYaw": -0.5317239837032438
  },
  "lineFollower": {
    "url": "models/room-current/lineFollower.a404ac560c819008.glb.gz",
    "bytes": 557309,
    "triangles": 37380,
    "bounds": {
      "min": [
        -1.050067663192749,
        0,
        -1.399999976158142
      ],
      "max": [
        1.050067663192749,
        0.7498182654380798,
        1.399999976158142
      ]
    },
    "frontYaw": -0.531723990299728
  },
  "formlabs": {
    "url": "models/room-current/formlabs.c9ecb6e08e46363d.glb.gz",
    "bytes": 831111,
    "triangles": 42902,
    "bounds": {
      "min": [
        -1.399999976158142,
        0,
        -0.8705546855926514
      ],
      "max": [
        1.399999976158142,
        1.8093104362487793,
        0.8705546855926514
      ]
    },
    "frontYaw": -0.5317239837032438
  },
  "telecaster": {
    "url": "models/room-current/telecaster.0efe13eb5ac4b385.glb.gz",
    "bytes": 553606,
    "triangles": 35054,
    "bounds": {
      "min": [
        -0.45466798543930054,
        0,
        -0.08528709411621094
      ],
      "max": [
        0.45466798543930054,
        2.799999952316284,
        0.08528709411621094
      ]
    },
    "frontYaw": -0.5317239837032438
  },
  "education": {
    "url": "models/room-current/education.17269d7f34e3e0d4.glb.gz",
    "bytes": 574571,
    "triangles": 29940,
    "bounds": {
      "min": [
        -1.399999976158142,
        0,
        -0.14648550748825073
      ],
      "max": [
        1.399999976158142,
        1.6896294355392456,
        0.14648550748825073
      ]
    },
    "frontYaw": -0.19739561827898963
  },
  "ftc": {
    "url": "models/room-current/ftc.bf4eb6a30cc29165.glb.gz",
    "bytes": 491894,
    "triangles": 40682,
    "bounds": {
      "min": [
        -0.843864381313324,
        0,
        -1.222517728805542
      ],
      "max": [
        0.843864381313324,
        2.799999952316284,
        1.222517728805542
      ]
    },
    "frontYaw": -0.531723990299728
  }
});
// GENERATED CATALOG END

const ATTRIBUTES = {
  _sourcecoordinates: 'sourceCoordinates',
  _objectcoordinates: 'objectCoordinates',
  _attributeopacity: 'attributeOpacity',
  _attributeroughness: 'attributeRoughness',
};

/** Restore the same source shaders used by the project workbench. */
export function prepareRoomExhibit(root, key) {
  const prepared = new Set();
  root.traverse((object) => {
    if (!object.isMesh) return;
    const geometry = object.geometry;
    for (const [semantic, attribute] of Object.entries(ATTRIBUTES)) {
      if (geometry.attributes[semantic]) geometry.setAttribute(attribute, geometry.attributes[semantic]);
    }
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (!material || prepared.has(material)) continue;
      prepared.add(material);
      let source = material.userData.roomSourceMaterial;
      if (!source) throw new Error(`Missing source material for room exhibit ${key || root.name}.`);
      source = applyPhotoFinish(key, material, source, { room: true });
      material.userData.source = source;
      material.userData.motionUniforms = {};
      if (source.depthWrite !== undefined) material.depthWrite = source.depthWrite;
      if (source.unlit) material.toneMapped = false;
      installSourceMaterial(material, source);
      material.needsUpdate = true;
    }
  });
  root.userData.roomExhibit = key;
  root.userData.roomExhibitSource = 'studio-motion-index/sample-0';
  return root;
}
