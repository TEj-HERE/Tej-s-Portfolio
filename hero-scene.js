/* global THREE */
/**
 * Hero showcase: large CAD flight computers and project cards
 * that float into the center as the pinned hero scrolls.
 */
(function () {
  const heroScroll = { p: 0, mx: 0, my: 0 };
  window.__heroScroll = heroScroll;

  const BEATS = [
    {
      kind: "pcb",
      src: "./models/arbalest-flight-computer.glb",
      kicker: "Arbalest Rocketry",
      title: "Team Flight Computer",
      tech: "IMU · Barometer · GPS · Telemetry",
    },
    {
      kind: "photo",
      src: "./images/ai-desk-robot-hero-cutout.png",
      kicker: "AI Desk Robot",
      title: "4-DOF Focus Arm",
      tech: "YOLO · OpenCV · Phone Detection",
    },
    {
      kind: "photo",
      src: "./images/battery-pack-hero-cutout.png",
      kicker: "Power Systems",
      title: "2s2p 18650 Pack",
      tech: "BMS · Protected Li-ion · DC-DC",
    },
    {
      kind: "photo",
      src: "./images/jetech-jetbox-hero-cutout.png",
      kicker: "JETech Labs",
      title: "Robotics Kits for Kids & Teens",
      tech: "Arduino Kits · STEAM Curriculum",
    },
    {
      kind: "photo",
      src: "./images/gestura-hero-cutout.png",
      kicker: "Gestura",
      title: "Air Gesture Control",
      tech: "OpenCV Hands · Open Sourced Work · <100 ms Latency",
    },
    {
      kind: "pcb",
      src: "./models/personal-flight-computer.glb",
      kicker: "Designed by Tej",
      title: "Personal Flight Computer",
      tech: "Full Board, Designed and Built by Me",
    },
    {
      kind: "photo",
      src: "./images/arm-6dof-hero-cutout.png",
      kicker: "6-DOF Arm",
      title: "Vision-Guided Robotic Arm",
      tech: "OpenCV Tracking · 3D-Printed Joints",
    },
    {
      kind: "end",
      kicker: "More builds",
      title: "Too Young To Learn All",
      tech: "Arduino · LoRa · Radar · PCB Guides",
      href: "https://www.youtube.com/@tooyoungtolearnall",
    },
  ];

  function isNarrow() {
    return window.innerWidth < 920;
  }

  function isCompact() {
    return window.innerWidth < 1100;
  }

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function makePortraitCard(image) {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 768;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.beginPath();
    ctx.arc(384, 384, 348, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    const side = Math.min(image.width, image.height);
    const sx = (image.width - side) / 2;
    const sy = (image.height - side) / 2;
    ctx.drawImage(image, sx, sy, side, side, 36, 36, 696, 696);
    ctx.restore();
    ctx.strokeStyle = "rgba(16,185,129,0.85)";
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(384, 384, 348, 0, Math.PI * 2);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function orientBoard(object, targetSize, fitBox) {
    const box = fitBox || new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    object.position.sub(center);

    const wrap = new THREE.Group();
    wrap.add(object);
    const dims = [
      { axis: "x", value: size.x },
      { axis: "y", value: size.y },
      { axis: "z", value: size.z },
    ].sort((a, b) => a.value - b.value);
    if (dims[0].axis === "z") wrap.rotation.x = -Math.PI / 2;
    else if (dims[0].axis === "x") wrap.rotation.z = Math.PI / 2;

    const longest = Math.max(size.x, size.y, size.z) || 1;
    wrap.scale.setScalar(targetSize / longest);
    wrap.userData.baseScale = wrap.scale.x;
    return wrap;
  }

  const PCB_MASK = 0x111318;
  const PCB_GOLD = 0xd4af37;

  function solid(color, metal, rough) {
    return new THREE.MeshStandardMaterial({
      color,
      metalness: metal,
      roughness: rough,
    });
  }

  function goldMaterial() {
    const mat = solid(PCB_GOLD, 0.9, 0.26);
    mat.emissive = new THREE.Color(PCB_GOLD);
    mat.emissiveIntensity = 0.03;
    mat.envMapIntensity = 1.0;
    return mat;
  }

  // Studio softboxes baked into an environment map so metal and glossy parts reflect.
  function makeStudioEnv(renderer) {
    const studio = new THREE.Scene();
    const room = new THREE.Mesh(
      new THREE.BoxGeometry(20, 20, 20),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.055, 0.065), side: THREE.BackSide })
    );
    studio.add(room);
    const panel = (w, h, x, y, z, power, tint) => {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(tint || 0xffffff).multiplyScalar(power), side: THREE.DoubleSide })
      );
      mesh.position.set(x, y, z);
      mesh.lookAt(0, 0, 0);
      studio.add(mesh);
    };
    panel(7, 3, -4, 9, 2, 2.6);
    panel(8, 0.8, 3, 7, -7, 6);
    panel(1.4, 9, -9, 3, 1, 5, 0xdbe8ff);
    panel(1.4, 9, 9, 3, -1, 5, 0xfff0dc);
    panel(12, 2, 0, 1.5, 9, 1.6);
    panel(12, 6, 0, -9, 0, 0.5);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const target = pmrem.fromScene(studio, 0.02);
    pmrem.dispose();
    return target.texture;
  }

  // Routed-looking traces for the personal board, which ships without a layout image.
  function makeRoutedTraces(aspect) {
    const canvas = document.createElement("canvas");
    canvas.width = 560;
    canvas.height = Math.round(560 / aspect);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#fff";
    ctx.fillStyle = "#fff";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const W = canvas.width;
    const H = canvas.height;
    for (let bus = 0; bus < 16; bus++) {
      const count = 3 + Math.floor(rand() * 5);
      const x0 = 30 + rand() * (W - 120);
      const y0 = 40 + rand() * (H - 80);
      const dirX = x0 > W / 2 ? -1 : 1;
      const dirY = y0 > H / 2 ? -1 : 1;
      const run1 = 30 + rand() * 90;
      const diag = 20 + rand() * 50;
      const run2 = 40 + rand() * 140;
      const vertical = bus % 2 === 0;
      ctx.lineWidth = bus % 5 === 0 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const o = i * 8;
        const pts = [
          [0, o],
          [run1 - o * 0.41, o],
          [run1 - o * 0.41 + diag, o + diag],
          [run1 - o * 0.41 + diag + run2 + rand() * 20, o + diag],
        ].map(([u, v]) => (vertical ? [x0 + v * dirX, y0 + u * dirY] : [x0 + u * dirX, y0 + v * dirY]));
        ctx.beginPath();
        pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
        [pts[0], pts[3]].forEach(([x, y]) => {
          ctx.beginPath();
          ctx.arc(x, y, 3.4, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    return tex;
  }

  // Matte black solder mask with inlaid gold traces and a polished board edge.
  function makeBoardMaterial(box, traceMap, cornerRadius) {
    const mat = new THREE.MeshPhysicalMaterial({
      color: PCB_MASK,
      metalness: 0,
      roughness: 0.62,
      specularIntensity: 0.35,
      envMapIntensity: 0.9,
      side: THREE.DoubleSide,
    });
    const uniforms = {
      uTrace: { value: traceMap },
      uGold: { value: new THREE.Color(PCB_GOLD) },
      uBox: { value: new THREE.Vector4(box.min.x, box.min.y, box.max.x - box.min.x, box.max.y - box.min.y) },
      uCorner: { value: cornerRadius },
    };
    mat.userData.uniforms = uniforms;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPcbPos;\nvarying vec3 vPcbNrm;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPcbPos = position;\nvPcbNrm = normal;");
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nvarying vec3 vPcbPos;\nvarying vec3 vPcbNrm;\nuniform sampler2D uTrace;\nuniform vec3 uGold;\nuniform vec4 uBox;\nuniform float uCorner;"
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          vec2 pcbUv = (vPcbPos.xy - uBox.xy) / uBox.zw;
          float pcbFace = smoothstep(0.6, 0.9, abs(normalize(vPcbNrm).z));
          float pcbTop = pcbFace * step(-0.1, vPcbPos.z);
          float pcbTrace = texture2D(uTrace, pcbUv).r * pcbTop;
          vec2 pcbHalf = uBox.zw * 0.5;
          vec2 pcbQ = abs(vPcbPos.xy - uBox.xy - pcbHalf) - (pcbHalf - uCorner);
          float pcbInset = -(length(max(pcbQ, 0.0)) + min(max(pcbQ.x, pcbQ.y), 0.0) - uCorner);
          float pcbEdge = 1.0 - pcbFace;
          float pcbBevel = (1.0 - smoothstep(0.1, 0.4, pcbInset)) * pcbFace;
          diffuseColor.rgb = mix(diffuseColor.rgb, uGold * 0.6, pcbTrace * 0.7);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.21, 0.24), max(pcbEdge, pcbBevel * 0.8));`
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.34, pcbTrace);\nroughnessFactor = mix(roughnessFactor, 0.22, max(pcbEdge, pcbBevel));"
        )
        .replace(
          "#include <metalnessmap_fragment>",
          "#include <metalnessmap_fragment>\nmetalnessFactor = max(pcbTrace * 0.75, max(pcbEdge, pcbBevel) * 0.6);"
        )
        .replace(
          "#include <emissivemap_fragment>",
          "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGold * pcbTrace * 0.07 + vec3(0.55, 0.62, 0.75) * (pcbBevel * 0.22 + pcbEdge * 0.04);"
        );
    };
    return mat;
  }

  // Grazing-angle sheen keeps dark component bodies readable on the black mask.
  function addSheen(mat, strength) {
    mat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float sheen = pow(1.0 - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.0);
        totalEmissiveRadiance += vec3(0.7, 0.78, 0.95) * sheen * ${strength.toFixed(3)};`
      );
    };
    mat.customProgramCacheKey = () => "sheen" + strength;
    return mat;
  }

  function splitGeometry(geometry, keep) {
    const pos = geometry.attributes.position.array;
    const nrm = geometry.attributes.normal.array;
    const idx = geometry.index ? geometry.index.array : null;
    const count = idx ? idx.length : pos.length / 3;
    const a = [];
    const b = [];
    for (let i = 0; i < count; i += 3) {
      const t = idx ? [idx[i], idx[i + 1], idx[i + 2]] : [i, i + 1, i + 2];
      const z0 = pos[t[0] * 3 + 2];
      const z1 = pos[t[1] * 3 + 2];
      const z2 = pos[t[2] * 3 + 2];
      (keep(Math.min(z0, z1, z2), Math.max(z0, z1, z2)) ? a : b).push(t[0], t[1], t[2]);
    }
    const build = (list) => {
      if (!list.length) return null;
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("normal", new THREE.BufferAttribute(nrm, 3));
      g.setIndex(list);
      g.computeBoundingBox();
      return g;
    };
    return [build(a), build(b)];
  }

  function addBox(group, w, h, d, material, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }

  function makeRaspberryPi() {
    const pi = new THREE.Group();
    const pcb = solid(0x0c6a30, 0.03, 0.62);
    const chip = solid(0x1a1d1c, 0.18, 0.42);
    const metal = solid(0xc5ccd2, 0.72, 0.28);
    const plastic = solid(0x1c1c1c, 0.08, 0.55);
    const gold = solid(0xb4bac2, 0.85, 0.26);
    const white = solid(0xf4f1ea, 0.04, 0.48);
    addBox(pi, 32, 62, 1.5, pcb, 0, 0, 0);
    addBox(pi, 10.4, 10.4, 1.3, chip, -2.4, 3.2, 1.35);
    addBox(pi, 7.6, 7.6, 1.05, chip, 7.2, 11.2, 1.2);
    addBox(pi, 8.6, 2.8, 1.9, metal, -10.2, -27.6, 1.3);
    addBox(pi, 7.4, 3.0, 2.1, metal, 1.8, -27.8, 1.4);
    addBox(pi, 6.4, 2.6, 1.7, plastic, 10.4, -27.6, 1.25);
    addBox(pi, 3.8, 10.2, 1.5, plastic, -13.2, -9.5, 1.2);
    addBox(pi, 14.2, 2.8, 2.8, plastic, 0.4, 27.6, 1.7);
    for (let i = 0; i < 20; i++) {
      const y = 25.4 - i * 2.5;
      addBox(pi, 0.85, 0.85, 3.6, gold, -14.1, y, 2.4);
      addBox(pi, 0.85, 0.85, 3.6, gold, -11.4, y, 2.4);
    }
    const mark = document.createElement("canvas");
    mark.width = 128;
    mark.height = 128;
    const ctx = mark.getContext("2d");
    ctx.fillStyle = "#c51a4a";
    ctx.beginPath();
    ctx.ellipse(64, 78, 28, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3f9a45";
    ctx.beginPath();
    ctx.ellipse(46, 40, 12, 16, -0.5, 0, Math.PI * 2);
    ctx.ellipse(82, 40, 12, 16, 0.5, 0, Math.PI * 2);
    ctx.fill();
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 7.2),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(mark),
        transparent: true,
        toneMapped: false,
      })
    );
    logo.scale.setScalar(1.35);
    logo.position.set(7.4, -10.2, 0.8);
    pi.add(logo);
    addBox(pi, 5.2, 1.3, 0.22, white, -5.2, -17.2, 0.82);
    pi.userData.kind = "pi";
    return pi;
  }

  function addCan(group, radius, height, material, x, y) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 14), material);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, height * 0.5 + 0.08);
    group.add(mesh);
    return mesh;
  }

  function addHeader(group, x, y, pins, alongY, plastic, gold) {
    const pitch = 2.54;
    const span = (pins - 1) * pitch;
    addBox(group, alongY ? 2.6 : span + 2.4, alongY ? span + 2.4 : 2.6, 2.4, plastic, x, y, 1.3);
    for (let i = 0; i < pins; i++) {
      const ox = alongY ? 0 : -span / 2 + i * pitch;
      const oy = alongY ? -span / 2 + i * pitch : 0;
      addBox(group, 0.64, 0.64, 4.2, gold, x + ox, y + oy, 2.4);
    }
  }

  function dressPersonalBoard(root) {
    const pad = goldMaterial();
    const body = addSheen(solid(0x2a2e35, 0.25, 0.28), 0.12);
    const ceramic = solid(0x8f959e, 0.2, 0.3);
    const copper = solid(0x8a7226, 0.8, 0.34);
    const silver = solid(0xd5dbe0, 0.9, 0.22);
    const white = solid(0xe7e2d6, 0.06, 0.32);
    const plastic = addSheen(solid(0x24272c, 0.2, 0.3), 0.12);
    const gold = solid(0xb4bac2, 0.85, 0.26);
    const blue = solid(0x1d4f8c, 0.2, 0.3);
    const can = solid(0x4a525a, 0.8, 0.26);

    const sites = [
      [116, 43.5], [123, 43.5], [130, 43.5], [137.2, 46.2],
      [110, 108], [118, 108], [126, 108],
      [114, 96], [114, 88], [114, 78],
      [107.2, 58], [107.2, 66], [107.4, 74], [107.2, 90],
    ];
    sites.forEach(([x, y], i) => {
      addBox(root, 2.1, 1.05, 0.18, pad, x - 1.45, y, 0.12);
      addBox(root, 2.1, 1.05, 0.18, pad, x + 1.45, y, 0.12);
      addBox(root, 2.3, 1.15, 0.55, i % 2 ? ceramic : body, x, y, 0.46);
      addBox(root, 0.34, 4.2, 0.07, copper, x, y + 2.8, 0.06);
    });

    // Right half of the CAD export is mostly bare pads. Populate those slots.
    addBox(root, 13.2, 13.2, 1.5, white, 148.2, 109.2, 0.95);
    addBox(root, 8.4, 8.4, 0.7, ceramic, 148.2, 109.2, 1.9);
    addBox(root, 15.4, 11.2, 1.7, blue, 147.6, 93.4, 1.05);
    addBox(root, 4.6, 3.2, 0.8, silver, 147.6, 93.4, 2.15);
    addBox(root, 5.2, 5.2, 1.15, body, 141.6, 79.4, 0.72);
    addBox(root, 3.4, 3.4, 0.95, body, 150.6, 78.6, 0.62);
    addBox(root, 6.4, 4.4, 1.35, body, 142.4, 68.2, 0.82);
    addBox(root, 4.8, 3.2, 1.5, ceramic, 151.2, 67.4, 0.9);
    addBox(root, 7.2, 7.2, 1.2, body, 147.2, 56.6, 0.75);
    addCan(root, 1.7, 3.6, can, 141.2, 104.2);
    addCan(root, 1.7, 3.6, can, 153.4, 102.6);
    addCan(root, 1.45, 3.1, can, 153.2, 86.4);
    addHeader(root, 141.4, 48.6, 6, false, plastic, gold);
    addHeader(root, 152.6, 48.8, 4, true, plastic, gold);
    addBox(root, 8.6, 5.4, 4.6, plastic, 148.4, 40.6, 2.4);
    addBox(root, 6.4, 1.3, 1.6, gold, 148.4, 38.2, 2.2);

    const passives = [
      [139.6, 73.2], [144.8, 73.4], [150.2, 72.8], [154.2, 73.6],
      [139.8, 62.4], [144.6, 61.8], [149.4, 62.6], [154.0, 61.4],
      [140.2, 52.6], [145.4, 53.2], [150.6, 52.4],
      [139.4, 86.2], [144.2, 85.4], [153.6, 84.8],
      [140.6, 114.4], [146.2, 116.2], [152.8, 115.4],
      [108.4, 50.2], [108.6, 102.4], [136.8, 110.6],
      [137.4, 98.6], [137.6, 90.4], [137.2, 82.2], [137.4, 74.6],
      [137.6, 58.4], [142.8, 44.2], [150.2, 44.8], [154.4, 44.2],
      [141.8, 36.4], [152.6, 35.8], [146.4, 34.2],
      [108.2, 42.6], [108.4, 84.2], [108.6, 114.2],
      [106.4, 46.5], [106.2, 54.5], [106.4, 62.5], [106.2, 70.5], [106.4, 78.5],
      [106.2, 86.5], [106.4, 94.5], [106.2, 106.5], [106.6, 112.5],
      [138.8, 66.4], [139.2, 70.2], [154.6, 54.6], [154.8, 58.8],
      [145.6, 80.2], [150.8, 81.4], [143.2, 96.6], [151.6, 97.2],
    ];
    addBox(root, 4.6, 8.4, 1.15, body, 107.4, 64.5, 0.72);
    addBox(root, 4.2, 6.6, 1.05, blue, 107.2, 98.4, 0.66);
    addCan(root, 1.35, 2.8, can, 154.4, 64.8);
    addHeader(root, 154.2, 74.5, 5, true, plastic, gold);
    addBox(root, 8.8, 6.2, 1.25, body, 141.8, 88.4, 0.78);
    addBox(root, 6.6, 4.8, 1.1, blue, 152.4, 88.8, 0.7);
    addBox(root, 5.4, 5.4, 1.05, body, 141.4, 114.2, 0.68);
    passives.forEach(([x, y], i) => {
      addBox(root, 1.7, 0.9, 0.16, pad, x - 1.15, y, 0.12);
      addBox(root, 1.7, 0.9, 0.16, pad, x + 1.15, y, 0.12);
      addBox(root, 2.05, 1.05, 0.62, i % 3 === 0 ? ceramic : body, x, y, 0.48);
    });

    const pi = makeRaspberryPi();
    pi.scale.setScalar(0.72);
    pi.position.set(122.4, 70.5, 9.2);
    root.add(pi);
    [[-8, -17], [8, -17], [-8, 17], [8, 17]].forEach(([x, y]) => {
      addBox(root, 1.6, 1.6, 7.4, solid(0xd8dde2, 0.7, 0.3), 122.4 + x, 70.5 + y, 4.2);
    });
  }

  const TEAM_CALLOUTS = [
    { text: "GPS Module", x: 47.2, y: 23.6, z: 3.2, side: -1, dy: 36, narrow: true, narrowDy: 54 },
    { text: "STM32 MCU", x: 42.4, y: 46.8, z: 3.4, side: -1, dy: 18, narrow: true, narrowDy: 8 },
    { text: "IMU", x: 30.6, y: 38.8, z: 2.6, side: -1, dy: -42, narrow: false },
    { text: "Barometer", x: 33.8, y: 56.4, z: 2.4, side: -1, dy: -8, narrow: false },
    { text: "SPI Header", x: 38.8, y: 83.4, z: 6.4, side: 1, dy: -22, narrow: true, narrowDy: -28 },
    { text: "12V Input", x: 63.6, y: 48.8, z: 5.6, side: 1, dy: 14, narrow: true, narrowDy: 18 },
    { text: "Screw Terminal", x: 64.0, y: 70.8, z: 5.0, side: 1, dy: -8, narrow: false },
  ];

  // Recolor the CAD layer renders to match the black and gold board.
  function tintLayer(mat, kind) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uGold = { value: new THREE.Color(PCB_GOLD) };
      shader.uniforms.uMask = { value: new THREE.Color(PCB_MASK) };
      const body =
        kind === "gnd"
          ? `float pour = clamp(src.g / 0.08, 0.0, 1.4);
             float padAmt = smoothstep(0.15, 0.5, src.r);
             vec3 base = uMask * (0.8 + pour * 2.2);
             diffuseColor.rgb = mix(base, uGold, padAmt);`
          : `float topCu = smoothstep(0.1, 0.6, src.r - max(src.g, src.b));
             float botCu = smoothstep(0.1, 0.6, src.b - max(src.r, src.g));
             float silk = smoothstep(0.25, 0.6, src.g - src.b);
             float keep = smoothstep(0.2, 0.6, min(src.g, src.b) - src.r);
             float mech = smoothstep(0.15, 0.5, min(src.r, src.b) - src.g);
             vec3 col = uMask * (1.4 + clamp(src.g * 30.0, 0.0, 1.0));
             col = mix(col, uGold * 0.32, botCu);
             col = mix(col, vec3(0.12, 0.13, 0.16), mech);
             col = mix(col, vec3(0.22, 0.25, 0.3), keep);
             col = mix(col, vec3(0.72, 0.74, 0.78), silk);
             col = mix(col, uGold, topCu);
             diffuseColor.rgb = col;`;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 uGold;\nuniform vec3 uMask;")
        .replace("#include <map_fragment>", `#include <map_fragment>\nvec3 src = diffuseColor.rgb;\n${body}`);
    };
    mat.customProgramCacheKey = () => "layer" + kind;
  }

  function makeLayer(texture, kind) {
    const image = texture.image || {};
    const aspect = (image.width || 3) / (image.height || 4);
    const h = isNarrow() ? 3.15 : 3.85;
    const w = h * aspect;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        alphaTest: 0.18,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    tintLayer(mesh.material, kind);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  function makePhotoCard(texture, maxW, maxH) {
    const image = texture.image || {};
    const aspect = (image.width || 4) / (image.height || 3);
    let w = maxW;
    let h = w / aspect;
    if (h > maxH) {
      h = maxH;
      w = h * aspect;
    }
    const group = new THREE.Group();
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        alphaTest: 0.08,
        toneMapped: false,
        side: THREE.DoubleSide,
        depthWrite: true,
      })
    );
    group.add(face);
    group.userData.baseScale = 1;
    return group;
  }

  function initHeroCenterpiece() {
    const canvas = document.getElementById("bg-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) return;
    if (typeof THREE === "undefined") return;

    const reduced =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      canvas.style.display = "none";
      return;
    }

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isNarrow(),
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isNarrow() ? 1.35 : 1.75));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070a, 0.028);

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 80);
    camera.position.set(0, 4.4, 7.4);

    scene.environment = makeStudioEnv(renderer);

    scene.add(new THREE.HemisphereLight(0xeef3ff, 0x1a1c22, 0.5));
    const key = new THREE.DirectionalLight(0xfff6ea, 2.0);
    key.position.set(-3.5, 8, 3.5);
    scene.add(key);
    // Back light sits near the mirror angle of the camera to catch crisp highlights.
    const back = new THREE.DirectionalLight(0xdfeaff, 1.8);
    back.position.set(4.5, 5, -6);
    scene.add(back);
    const edge = new THREE.DirectionalLight(0xffffff, 1.1);
    edge.position.set(7, 1.2, 3);
    scene.add(edge);
    const fill = new THREE.PointLight(0x10b981, 1.2, 26, 1.5);
    fill.position.set(-3.2, 1.4, 4.2);
    scene.add(fill);
    const rim = new THREE.PointLight(0x9cc8ff, 3, 22, 1.5);
    rim.position.set(4.2, 0.6, 3.6);
    scene.add(rim);
    const underside = new THREE.DirectionalLight(0xc8d4ff, 0.5);
    underside.position.set(0.4, -5.2, 2.6);
    scene.add(underside);

    const stage = new THREE.Group();
    scene.add(stage);

    const starCount = 160;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 26;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 16;
      starPos[i * 3 + 2] = -4 - Math.random() * 6;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        color: 0xd8ffe9,
        size: 0.07,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        sizeAttenuation: true,
        fog: false,
      })
    );
    scene.add(stars);

    const items = BEATS.map(() => {
      const slot = new THREE.Group();
      slot.visible = false;
      stage.add(slot);
      return slot;
    });

    const caption = document.getElementById("hero-caption");
    const kickerEl = document.getElementById("hero-caption-kicker");
    const titleEl = document.getElementById("hero-caption-title");
    const techEl = document.getElementById("hero-caption-tech");
    const linkEl = document.getElementById("hero-caption-link");
    const heroContent = document.querySelector(".hero-content");
    const portrait = document.querySelector(".hero-portrait");
    const depth = document.querySelector(".hero-depth");
    const calloutRoot = document.getElementById("hero-callouts");
    const calloutLines = document.getElementById("hero-callout-lines");
    let activeBeat = -1;
    let layerCaptionOn = false;
    const calloutNodes = [];
    const calloutPoint = new THREE.Vector3();

    if (calloutRoot && calloutLines) {
      TEAM_CALLOUTS.forEach((callout) => {
        const label = document.createElement("span");
        label.className = "hero-callout " + (callout.side < 0 ? "is-left" : "is-right") + (callout.narrow ? "" : " is-extra");
        label.textContent = callout.text;
        calloutRoot.appendChild(label);
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        dot.setAttribute("r", "2.4");
        calloutLines.appendChild(line);
        calloutLines.appendChild(dot);
        calloutNodes.push({ callout, label, line, dot, anchor: null });
      });
    }

    function updateCallouts(opacity) {
      if (!calloutRoot) return;
      calloutRoot.style.opacity = String(opacity);
      if (opacity < 0.02) return;
      const rect = canvas.getBoundingClientRect();
      const pin = calloutRoot.getBoundingClientRect();
      calloutLines.setAttribute("viewBox", "0 0 " + pin.width + " " + pin.height);
      const narrow = isNarrow();
      const reach = narrow ? 58 : 156;
      calloutNodes.forEach((node) => {
        if (!node.anchor) return;
        node.anchor.getWorldPosition(calloutPoint);
        calloutPoint.project(camera);
        const x = (calloutPoint.x * 0.5 + 0.5) * rect.width + (rect.left - pin.left);
        const y = (-calloutPoint.y * 0.5 + 0.5) * rect.height + (rect.top - pin.top);
        const side = narrow && node.callout.narrowSide ? node.callout.narrowSide : node.callout.side;
        const dy = narrow && node.callout.narrowDy != null ? node.callout.narrowDy : node.callout.dy;
        node.label.classList.toggle("is-left", side < 0);
        node.label.classList.toggle("is-right", side > 0);
        let labelX = x + side * reach;
        let labelY = y + dy;
        const labelW = node.label.offsetWidth || 72;
        const labelH = node.label.offsetHeight || 18;
        if (side < 0) labelX = Math.max(labelX, labelW + 8);
        else labelX = Math.min(labelX, pin.width - labelW - 8);
        labelY = Math.min(pin.height - labelH, Math.max(labelH, labelY));
        node.label.style.left = labelX + "px";
        node.label.style.top = labelY + "px";
        node.line.setAttribute("x1", String(x));
        node.line.setAttribute("y1", String(y));
        node.line.setAttribute("x2", String(labelX));
        node.line.setAttribute("y2", String(labelY));
        node.dot.setAttribute("cx", String(x));
        node.dot.setAttribute("cy", String(y));
        const onScreen = calloutPoint.z < 1 && x > -20 && x < pin.width + 20;
        node.label.style.visibility = onScreen ? "visible" : "hidden";
        node.line.style.visibility = node.label.style.visibility;
        node.dot.style.visibility = node.label.style.visibility;
      });
    }

    function setCaption(index) {
      const beat = BEATS[index];
      if (!beat || !caption) return;
      if (kickerEl) kickerEl.textContent = beat.kicker;
      if (titleEl) titleEl.textContent = beat.title;
      if (techEl) techEl.textContent = beat.tech;
      if (linkEl) {
        if (beat.href) {
          linkEl.hidden = false;
          linkEl.href = beat.href;
        } else {
          linkEl.hidden = true;
        }
      }
    }

    const texLoader = new THREE.TextureLoader();
    function loadTexture(url) {
      return new Promise((resolve, reject) => {
        texLoader.load(
          url,
          (tex) => {
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            resolve(tex);
          },
          undefined,
          reject
        );
      });
    }

    function readAccessor(json, bin, accessorIndex) {
      const accessor = json.accessors[accessorIndex];
      const view = json.bufferViews[accessor.bufferView];
      const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type] || 1;
      const typeMap = {
        5121: Uint8Array,
        5123: Uint16Array,
        5125: Uint32Array,
        5126: Float32Array,
      };
      const Ctor = typeMap[accessor.componentType];
      const byteOffset = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      const count = accessor.count * comps;
      return new Ctor(bin.buffer, bin.byteOffset + byteOffset, count);
    }

    const blankTrace = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    blankTrace.needsUpdate = true;

    function loadGlb(url, isTeam) {
      return fetch(url)
        .then((res) => {
          if (!res.ok) throw new Error("GLB " + res.status);
          return res.arrayBuffer();
        })
        .then((buffer) => {
          const view = new DataView(buffer);
          const jsonLen = view.getUint32(12, true);
          const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, jsonLen)));
          const binHeader = 20 + jsonLen;
          const binLen = view.getUint32(binHeader, true);
          const bin = new Uint8Array(buffer, binHeader + 8, binLen);
          const root = new THREE.Group();
          (json.meshes || []).forEach((meshDef) => {
            meshDef.primitives.forEach((prim) => {
              const geometry = new THREE.BufferGeometry();
              const pos = readAccessor(json, bin, prim.attributes.POSITION);
              geometry.setAttribute("position", new THREE.BufferAttribute(pos.slice(), 3));
              if (prim.indices != null) {
                const idx = readAccessor(json, bin, prim.indices);
                geometry.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
              }
              if (prim.attributes.NORMAL != null) {
                const nrm = readAccessor(json, bin, prim.attributes.NORMAL);
                geometry.setAttribute("normal", new THREE.BufferAttribute(nrm.slice(), 3));
              } else {
                geometry.computeVertexNormals();
              }
              const matDef = (json.materials && json.materials[prim.material]) || {};
              const pbr = matDef.pbrMetallicRoughness || {};
              const color = pbr.baseColorFactor || [0.6, 0.6, 0.6, 1];
              const isSoldermask =
                prim.material === 0 && color[0] < 0.05 && color[1] > 0.12 && color[1] < 0.28 && color[2] < 0.08;
              if (isSoldermask) {
                const flat = geometry.index ? geometry.toNonIndexed() : geometry.clone();
                flat.computeVertexNormals();
                geometry.copy(flat);
                geometry.computeBoundingBox();
                const box = geometry.boundingBox;
                const aspect = (box.max.x - box.min.x) / (box.max.y - box.min.y);
                const board = makeBoardMaterial(box, isTeam ? blankTrace : makeRoutedTraces(aspect), isTeam ? 5 : 1.5);
                if (isTeam) {
                  loadTexture("./images/hero-pcb-trace-mask.png")
                    .then((tex) => {
                      tex.colorSpace = THREE.NoColorSpace;
                      board.userData.uniforms.uTrace.value = tex;
                    })
                    .catch(() => {});
                }
                root.add(new THREE.Mesh(geometry, board));
                return;
              }

              const metal = pbr.metallicFactor == null ? 0.18 : pbr.metallicFactor;
              const isGold = Math.abs(metal - 0.2) < 0.01 || Math.abs(metal - 0.45) < 0.01;
              let bodyGeo = geometry;
              if (metal > 0.8 || isGold) {
                // Flat metal on the board surface is exposed pads; plate those gold.
                const [pads, rest] = splitGeometry(geometry, (lo, hi) => (lo > -0.05 && hi < 0.12) || (hi < -1.55 && lo > -1.75));
                if (pads) root.add(new THREE.Mesh(pads, goldMaterial()));
                if (!rest) return;
                bodyGeo = rest;
              }
              if (isGold) {
                const isCap = metal > 0.4;
                root.add(new THREE.Mesh(bodyGeo, isCap ? solid(0x9aa1ab, 0.85, 0.3) : solid(0x5c626c, 0.8, 0.32)));
                return;
              }
              const tint = new THREE.Color().setRGB(color[0], color[1], color[2], THREE.SRGBColorSpace);
              const isYellow = color[0] > 0.6 && color[1] > 0.3 && color[0] - color[2] > 0.4 && color[1] > color[0] * 0.4;
              if (isYellow) {
                root.add(new THREE.Mesh(bodyGeo, solid(0x8d939c, 0.75, 0.3)));
                return;
              }
              const dark = Math.max(color[0], color[1], color[2]) < 0.25;
              if (dark) tint.lerp(new THREE.Color(0x30343c), 0.5);
              else if (metal <= 0.8) tint.multiplyScalar(0.8);
              const material = new THREE.MeshStandardMaterial({
                color: tint,
                metalness: metal > 0.8 ? 0.95 : dark ? 0.25 : 0.12,
                roughness: metal > 0.8 ? 0.2 : dark ? 0.28 : 0.3,
                envMapIntensity: 1.1,
              });
              if (dark) addSheen(material, 0.12);
              root.add(new THREE.Mesh(bodyGeo, material));
            });
          });
          return { scene: root };
        });
    }

    const layerState = { gnd: null, traces: null, board: null };
    Promise.all([
      loadTexture("./images/hero-pcb-gnd.png"),
      loadTexture("./images/hero-pcb-traces.png"),
    ]).then(([gndTex, traceTex]) => {
      const stack = new THREE.Group();
      const gnd = makeLayer(gndTex, "gnd");
      const traces = makeLayer(traceTex, "traces");
      gnd.material.opacity = 0;
      traces.material.opacity = 0;
      gnd.visible = false;
      traces.visible = false;
      gnd.position.y = -0.22;
      traces.position.y = -0.08;
      stack.add(gnd);
      stack.add(traces);
      items[0].add(stack);
      items[0].userData.stack = stack;
      layerState.gnd = gnd;
      layerState.traces = traces;
    });

    BEATS.forEach((beat, index) => {
      const slot = items[index];
      if (beat.kind === "pcb") {
        loadGlb(beat.src, index === 0)
          .then((gltf) => {
            const fit = new THREE.Box3().setFromObject(gltf.scene);
            if (index !== 0) dressPersonalBoard(gltf.scene);
            if (index === 0) {
              TEAM_CALLOUTS.forEach((callout, calloutIndex) => {
                const anchor = new THREE.Object3D();
                anchor.position.set(callout.x, callout.y, callout.z);
                gltf.scene.add(anchor);
                if (calloutNodes[calloutIndex]) calloutNodes[calloutIndex].anchor = anchor;
              });
            }
            const board = orientBoard(gltf.scene, isNarrow() ? 3.05 : 3.85, fit);
            if (index === 0) {
              board.visible = true;
              board.position.y = 0.06;
              const attach = () => {
                if (!slot.userData.stack) {
                  requestAnimationFrame(attach);
                  return;
                }
                slot.userData.stack.add(board);
                layerState.board = board;
                slot.userData.ready = true;
              };
              attach();
            } else {
              slot.add(board);
              slot.userData.ready = true;
            }
          })
          .catch(() => {
            if (index !== 0) slot.userData.ready = false;
          });
      } else if (beat.kind === "photo") {
        loadTexture(beat.src)
          .then((tex) => {
            slot.add(makePhotoCard(tex, isNarrow() ? 2.35 : 4.2, isNarrow() ? 3.3 : 4.05));
            slot.userData.ready = true;
          })
          .catch(() => {
            slot.userData.ready = false;
          });
      } else {
        loadTexture("./profile.png")
          .then((tex) => {
            slot.add(makePhotoCard(makePortraitCard(tex.image), isNarrow() ? 2.5 : 3.15, isNarrow() ? 2.5 : 3.15));
            slot.userData.ready = true;
          })
          .catch(() => {
            slot.userData.ready = false;
          });
      }
    });

    const clock = new THREE.Clock();
    const pointer = { x: 0, y: 0 };
    const pointerSmooth = { x: 0, y: 0 };
    let running = false;
    let raf = 0;
    let pSmooth = 0;

    function resize() {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener("resize", resize, { passive: true });

    window.addEventListener(
      "pointermove",
      (e) => {
        pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
      },
      { passive: true }
    );

    function tick() {
      if (!running) return;
      const t = clock.getElapsedTime();
      const narrow = isNarrow();
      const compact = isCompact();
      const targetP = clamp(heroScroll.p || 0, 0, 1);
      pSmooth += (targetP - pSmooth) * 0.34;
      const p = pSmooth;
      const layerSpan = 0.15;
      const showcaseSpan = narrow ? 0.07 : 0.09;
      const assembleSpan = 0.05;
      const storyStart = layerSpan + showcaseSpan + assembleSpan;
      const layerPhase = clamp(p / layerSpan, 0, 1);
      const showT = clamp((p - layerSpan) / showcaseSpan, 0, 1);
      const showArc = p > layerSpan && p < storyStart ? Math.sin(showT * Math.PI) : 0;
      const storyP = p <= storyStart ? 0 : (p - storyStart) / (1 - storyStart);
      const introHold = narrow ? 0.04 : layerSpan;
      const intro = p < introHold ? 1 : 1 - smoothstep(introHold, introHold + (narrow ? 0.05 : 0.05), p);
      const exit = smoothstep(0.985, 1, p);
      const beat = storyP * (BEATS.length - 1);
      const nearest = Math.round(beat);

      pointerSmooth.x += (pointer.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointer.y - pointerSmooth.y) * 0.06;

      if (p < storyStart) {
        const layerCaption =
          p >= layerSpan + showcaseSpan
            ? { kicker: "Arbalest Rocketry", title: "Team Flight Computer", tech: "IMU · Barometer · GPS · Telemetry" }
            : p >= layerSpan
              ? { kicker: "Arbalest Rocketry", title: "Layer Stack", tech: "Finished Board · Traces · Ground Plane" }
            : layerPhase < 0.22
              ? { kicker: "Arbalest Rocketry", title: "Team Flight Computer", tech: "IMU · Barometer · GPS · Telemetry" }
              : layerPhase < 0.52
                ? { kicker: "Arbalest Rocketry", title: "Signal Layers", tech: "Top and Bottom Traces · Pads · Silkscreen" }
                : { kicker: "Arbalest Rocketry", title: "Ground Plane", tech: "Inner GND · Copper Pour · Stitching Vias" };
        if (kickerEl) kickerEl.textContent = layerCaption.kicker;
        if (titleEl) titleEl.textContent = layerCaption.title;
        if (techEl) techEl.textContent = layerCaption.tech;
        if (linkEl) linkEl.hidden = true;
        activeBeat = 0;
        layerCaptionOn = true;
      } else if (layerCaptionOn || nearest !== activeBeat) {
        layerCaptionOn = false;
        activeBeat = nearest;
        setCaption(activeBeat);
      }
      if (caption) caption.classList.toggle("is-on", true);

      if (heroContent) {
        heroContent.style.opacity = String(intro);
        heroContent.style.pointerEvents = intro > 0.35 ? "auto" : "none";
        heroContent.style.transform = `translateY(${(1 - intro) * -18}px)`;
      }
      if (portrait) {
        portrait.style.opacity = "0";
        portrait.classList.remove("is-end");
      }
      if (depth) depth.style.opacity = String(0.35 + intro * 0.65);

      const mouseAmt = narrow ? 0.08 : 0.16;
      stage.rotation.y = pointerSmooth.x * mouseAmt;
      stage.rotation.x = -pointerSmooth.y * mouseAmt * 0.45;
      const layerLift = p < layerSpan ? smoothstep(0.0, 0.96, layerPhase) : p < storyStart ? 1 : 1 - smoothstep(storyStart, storyStart + 0.045, p);
      const pcbView = 1 - smoothstep(storyStart, storyStart + 0.08, p);
      stage.position.y = (narrow ? -0.22 + (1 - intro) * 0.28 : 0.32) + layerLift * (narrow ? 0.08 : 0.02) + showArc * 0.08;
      const camY = (narrow ? 3.7 : 4.85) + layerLift * (narrow ? 0.18 : 0.22) - (1 - pcbView) * (narrow ? 0.12 : 0.18) + showArc * 0.12;
      const camZ = (narrow ? 8.4 : 7.45) + layerLift * (narrow ? 0.35 : 0.7) - showArc * (narrow ? 0.2 : 0.42);
      camera.position.set(pointerSmooth.x * 0.12, camY, camZ);
      camera.lookAt(narrow ? 0 : intro * 0.18, stage.position.y + (narrow ? intro * 1.02 - 0.08 : -0.08), 0);

      items.forEach((slot, i) => {
        const d = beat - i;
        const ad = Math.abs(d);
        const upcoming = d < -0.04;
        const layerLock = p < storyStart && upcoming;
        const ahead = clamp(-d, 0, 1.2);
        const fadeIn = upcoming ? 1 - smoothstep(1.02, 1.32, ad) : 1;
        const fadeOut = upcoming ? 1 : 1 - smoothstep(0.38, 0.88, ad);
        const fade = fadeIn * fadeOut;
        const show = !layerLock && fade > 0.02 && slot.userData.ready;
        slot.visible = show;
        if (!show) return;

        const focus = 1 - clamp(ad, 0, 1);
        const introShift = i === 0 ? intro * (narrow ? 0.02 : 1.42) : 0;
        const spread = compact ? 1.7 + (3.15 - 1.7) * (1 - clamp(-d, 0, 1)) : 3.55;
        const x = introShift + d * spread;
        const endStill = i === BEATS.length - 1 && beat > BEATS.length - 1.35;
        const bob = endStill ? 0 : Math.sin(t * 0.8 + i) * 0.04 * focus;
        const y = (narrow ? 0.08 : 0.16) + bob - d * (compact ? 0.03 : 0.05) - (compact ? ahead * 0.62 : 0);
        const z = -ad * (compact ? 1.05 : 0.85) + focus * 0.18;
        const scale = (slot.userData.baseScale || 1) * (0.9 + focus * 0.12) * (i === 0 ? 1 + intro * 0.06 : 1);
        slot.userData.fade = fade;

        slot.position.set(x, y, z);
        slot.scale.setScalar(scale);
        slot.rotation.y = d * (compact ? -0.28 : -0.42) + (endStill ? 0 : Math.sin(t * 0.35 + i) * 0.04 * focus) + (i === 0 ? showArc * (narrow ? 0.2 : 0.46) : 0);
        if (i === 0) slot.position.y += showArc * 0.1;
        const peelTilt = i === 0 && p < storyStart ? smoothstep(0.02, 0.96, Math.max(layerPhase, showArc)) * 0.1 : 0;
        const boardTilt = 0.08 + peelTilt;
        const cardTilt = -Math.atan2(camera.position.y - slot.position.y, camera.position.z) * 0.92;
        const openTilt = i === 0 || BEATS[i].kind === "pcb" ? boardTilt : cardTilt;
        slot.rotation.x = openTilt + (1 - focus) * 0.08 + (endStill ? 0 : Math.sin(t * 0.4) * 0.02 * focus);
        if (i === 5) slot.position.y += narrow ? 0.18 : 0.38;
        slot.rotation.z = d * 0.04;
      });

      if (layerState.gnd && layerState.traces) {
        const tracesIn = smoothstep(0.0, 0.24, layerPhase);
        const gndIn = smoothstep(0.22, 0.98, layerPhase);
        layerState.traces.visible = tracesIn > 0.02;
        layerState.traces.material.opacity = tracesIn;
        const assemble = p <= layerSpan + showcaseSpan ? 0 : smoothstep(layerSpan + showcaseSpan, storyStart, p);
        const open = 1 - assemble;
        layerState.traces.visible = tracesIn > 0.02 && open > 0.02;
        layerState.traces.material.opacity = tracesIn * open;
        layerState.traces.position.y = -0.12 - tracesIn * 0.06 * open - showArc * 0.08;
        layerState.gnd.visible = gndIn > 0.02 && open > 0.02;
        layerState.gnd.material.opacity = gndIn * open;
        layerState.gnd.position.y = (-0.28 - gndIn * 0.62 - showArc * 0.28) * open - 0.02;
        if (layerState.board) {
          layerState.board.visible = true;
          layerState.board.position.y = 0.06 + (tracesIn * 0.78 + gndIn * 0.55 + showArc * 0.22) * open;
        }
      }

      items.forEach((slot) => {
        if (!slot.visible) return;
        const fade = slot.userData.fade == null ? 1 : slot.userData.fade;
        slot.traverse((obj) => {
          if (!obj.isMesh || !obj.material) return;
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((mat) => {
            if (mat.userData.fadeBase == null) {
              mat.userData.fadeBase = mat.opacity == null ? 1 : mat.opacity;
            }
            const layerAnim = obj === layerState.gnd || obj === layerState.traces;
            const base = layerAnim ? mat.opacity : mat.userData.fadeBase;
            const cutout = (mat.alphaTest || 0) > 0 || base < 0.999;
            if (!layerAnim && !cutout && fade >= 0.995) {
              mat.transparent = false;
              mat.opacity = 1;
              mat.depthWrite = true;
            } else {
              mat.transparent = true;
              mat.opacity = base * fade;
              mat.depthWrite = fade > 0.45;
            }
          });
        });
      });

      fill.intensity = 1.1 + Math.sin(t * 1.1) * 0.14;
      stars.position.y = ((t * 0.12) % 3) - 1.5;
      stars.position.x = Math.sin(t * 0.05) * 0.25;
      const calloutIn = smoothstep(storyStart - 0.038, storyStart - 0.016, p);
      const calloutOut = 1 - smoothstep(storyStart - 0.006, storyStart + 0.018, p);
      const boardFade = items[0].userData.fade == null ? 1 : items[0].userData.fade;
      updateCallouts(layerState.board ? calloutIn * calloutOut * boardFade : 0);
      canvas.style.opacity = "1";
      renderer.render(scene, camera);
      raf = requestAnimationFrame(tick);
    }

    const hero = document.querySelector(".hero");
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.some((en) => en.isIntersecting);
        if (vis && !running) {
          running = true;
          clock.getDelta();
          raf = requestAnimationFrame(tick);
        } else if (!vis && running) {
          running = false;
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { threshold: 0, rootMargin: "80px" }
    );
    io.observe(hero || canvas);

    window.addEventListener(
      "pagehide",
      () => {
        running = false;
        cancelAnimationFrame(raf);
        io.disconnect();
        renderer.dispose();
      },
      { once: true }
    );
  }

  window.initHeroCenterpiece = initHeroCenterpiece;
})();
