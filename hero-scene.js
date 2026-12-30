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
      tech: "IMU · barometer · GPS · telemetry",
    },
    {
      kind: "photo",
      src: "./images/ai-desk-robot-hero-cutout.png",
      kicker: "AI Desk Robot",
      title: "4-DOF Focus Arm",
      tech: "YOLO · OpenCV · phone detection",
    },
    {
      kind: "photo",
      src: "./images/battery-pack-hero-cutout.png",
      kicker: "Power Systems",
      title: "2s2p 18650 Pack",
      tech: "BMS · protected Li-ion · DC-DC",
    },
    {
      kind: "photo",
      src: "./images/jetech-jetbox-hero-cutout.png",
      kicker: "JETech Labs",
      title: "Robotics for Kids & Teens",
      tech: "Arduino kits · STEAM curriculum",
    },
    {
      kind: "photo",
      src: "./images/gestura-hero-cutout.png",
      kicker: "Gestura",
      title: "Air Gesture Control",
      tech: "OpenCV hands · <100 ms latency",
    },
    {
      kind: "pcb",
      src: "./models/personal-flight-computer.glb",
      kicker: "Designed by Tej",
      title: "Personal Flight Computer",
      tech: "Full board · sensors · power · control",
    },
    {
      kind: "photo",
      src: "./images/arm-6dof-hero-cutout.png",
      kicker: "6-DOF Arm",
      title: "Vision-Guided Manipulator",
      tech: "OpenCV tracking · 3D-printed joints",
    },
    {
      kind: "end",
      kicker: "More builds",
      title: "Too Young To Learn All",
      tech: "Arduino · LoRa · radar · PCB guides",
      href: "https://www.youtube.com/@tooyoungtolearnall",
    },
  ];

  function isNarrow() {
    return window.innerWidth < 920;
  }

  function clamp(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }

  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function makeEndCard() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#07110d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(16,185,129,0.55)";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, canvas.width - 56, canvas.height - 56);
    ctx.fillStyle = "#00ff88";
    ctx.font = "600 28px JetBrains Mono, monospace";
    ctx.fillText("YOUTUBE CHANNEL", 72, 150);
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 64px Inter, sans-serif";
    ctx.fillText("Too Young", 72, 250);
    ctx.fillText("To Learn All", 72, 330);
    ctx.fillStyle = "rgba(220,232,226,0.8)";
    ctx.font = "500 28px JetBrains Mono, monospace";
    ctx.fillText("More projects, builds, and demos", 72, 430);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function orientBoard(object, targetSize) {
    const box = new THREE.Box3().setFromObject(object);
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

  function makeLayer(texture) {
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
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.PI / 2;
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
    camera.position.set(0, 0.35, 8.4);

    scene.add(new THREE.HemisphereLight(0xe7f6ec, 0x102018, 1.15));
    const key = new THREE.DirectionalLight(0xffffff, 2.15);
    key.position.set(2.4, 7.2, 6.4);
    scene.add(key);
    const fill = new THREE.PointLight(0x10b981, 1.2, 26, 1.5);
    fill.position.set(-3.2, 1.4, 4.2);
    scene.add(fill);
    const rim = new THREE.PointLight(0x38bdf8, 0.7, 22, 1.7);
    rim.position.set(4.2, -1.2, 3.2);
    scene.add(rim);

    const stage = new THREE.Group();
    scene.add(stage);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.38,
    });
    const ringMatB = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.24,
    });
    const rings = [];
    [
      { r: 2.55, tube: 0.018, mat: ringMat, rx: Math.PI / 2.35, ry: 0.12 },
      { r: 2.95, tube: 0.013, mat: ringMatB, rx: Math.PI / 2.05, ry: -0.28 },
      { r: 3.32, tube: 0.011, mat: ringMat, rx: Math.PI / 2.55, ry: 0.48 },
    ].forEach((spec) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(spec.r, spec.tube, 8, 72), spec.mat);
      ring.rotation.x = spec.rx;
      ring.rotation.y = spec.ry;
      stage.add(ring);
      rings.push(ring);
    });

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
    let activeBeat = -1;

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

    function loadGlb(url) {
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
              if (prim.attributes.NORMAL != null) {
                const nrm = readAccessor(json, bin, prim.attributes.NORMAL);
                geometry.setAttribute("normal", new THREE.BufferAttribute(nrm.slice(), 3));
              } else {
                geometry.computeVertexNormals();
              }
              if (prim.indices != null) {
                const idx = readAccessor(json, bin, prim.indices);
                geometry.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
              }
              const matDef = (json.materials && json.materials[prim.material]) || {};
              const pbr = matDef.pbrMetallicRoughness || {};
              const color = pbr.baseColorFactor || [0.6, 0.6, 0.6, 1];
              const isSoldermask =
                color[0] < 0.05 && color[1] > 0.12 && color[1] < 0.28 && color[2] < 0.08;
              const material = new THREE.MeshStandardMaterial({
                color: new THREE.Color().setRGB(
                  isSoldermask ? 0.08 : color[0],
                  isSoldermask ? 0.42 : color[1],
                  isSoldermask ? 0.16 : color[2],
                  THREE.SRGBColorSpace
                ),
                metalness: isSoldermask ? 0.08 : pbr.metallicFactor == null ? 0.18 : pbr.metallicFactor,
                roughness: isSoldermask ? 0.3 : pbr.roughnessFactor == null ? 0.48 : pbr.roughnessFactor,
              });
              root.add(new THREE.Mesh(geometry, material));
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
      const gnd = makeLayer(gndTex);
      const traces = makeLayer(traceTex);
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
        loadGlb(beat.src)
          .then((gltf) => {
            const board = orientBoard(gltf.scene, isNarrow() ? 3.05 : 3.85);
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
            slot.add(makePhotoCard(tex, isNarrow() ? 3.0 : 4.2, isNarrow() ? 3.3 : 4.05));
            slot.userData.ready = true;
          })
          .catch(() => {
            slot.userData.ready = false;
          });
      } else {
        slot.add(makePhotoCard(makeEndCard(), isNarrow() ? 2.8 : 3.8, isNarrow() ? 2.1 : 2.5));
        slot.userData.ready = true;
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
      camera.position.z = isNarrow() ? 9.1 : 8.7;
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
      const targetP = clamp(heroScroll.p || 0, 0, 1);
      pSmooth += (targetP - pSmooth) * 0.34;
      const p = pSmooth;
      const layerSpan = 0.12;
      const layerPhase = clamp(p / layerSpan, 0, 1);
      const storyP = p <= layerSpan ? 0 : (p - layerSpan) / (1 - layerSpan);
      const introHold = narrow ? 0.035 : layerSpan;
      const intro = p < introHold ? 1 : 1 - smoothstep(introHold, introHold + (narrow ? 0.05 : 0.05), p);
      const exit = smoothstep(0.985, 1, p);
      const beat = storyP * (BEATS.length - 1);
      const nearest = Math.round(beat);

      pointerSmooth.x += (pointer.x - pointerSmooth.x) * 0.06;
      pointerSmooth.y += (pointer.y - pointerSmooth.y) * 0.06;

      if (p < layerSpan) {
        const layerCaption =
          layerPhase < 0.22
            ? { kicker: "Arbalest Rocketry", title: "Team Flight Computer", tech: "IMU · barometer · GPS · telemetry" }
            : layerPhase < 0.52
              ? { kicker: "Arbalest Rocketry", title: "Signal Layers", tech: "Top and bottom traces · pads · silkscreen" }
              : { kicker: "Arbalest Rocketry", title: "Ground Plane", tech: "Inner GND · copper pour · stitching vias" };
        if (kickerEl) kickerEl.textContent = layerCaption.kicker;
        if (titleEl) titleEl.textContent = layerCaption.title;
        if (techEl) techEl.textContent = layerCaption.tech;
        if (linkEl) linkEl.hidden = true;
        activeBeat = 0;
      } else if (nearest !== activeBeat) {
        activeBeat = nearest;
        setCaption(activeBeat);
      }
      if (caption) caption.classList.toggle("is-on", exit < 0.85);

      if (heroContent) {
        heroContent.style.opacity = String(intro);
        heroContent.style.pointerEvents = intro > 0.35 ? "auto" : "none";
        heroContent.style.transform = `translateY(${(1 - intro) * -18}px)`;
      }
      if (portrait) {
        const onEnd = beat > BEATS.length - 1.45 && exit < 0.9;
        portrait.style.opacity = onEnd ? "1" : "0";
        portrait.classList.toggle("is-end", onEnd);
      }
      if (depth) depth.style.opacity = String(0.35 + intro * 0.65);

      const mouseAmt = narrow ? 0.1 : 0.22;
      stage.rotation.y = pointerSmooth.x * mouseAmt;
      stage.rotation.x = -pointerSmooth.y * mouseAmt * 0.7;
      const layerLift = p < layerSpan ? smoothstep(0.0, 0.7, layerPhase) : 1 - smoothstep(layerSpan, layerSpan + 0.05, p);
      stage.position.y = (narrow ? -0.55 : 0.42) + layerLift * (narrow ? 0.34 : 0.28);
      camera.position.y = 0.35 + layerLift * (narrow ? 0.58 : 0.62);

      items.forEach((slot, i) => {
        const d = beat - i;
        const ad = Math.abs(d);
        const show = ad < 1.25 && slot.userData.ready;
        slot.visible = show;
        if (!show) return;

        const focus = 1 - clamp(ad, 0, 1);
        const side = d < 0 ? 1 : -1;
        const introShift = i === 0 ? intro * (narrow ? 0.05 : 1.28) : 0;
        const x = introShift + d * (narrow ? 0.35 : 2.35) + side * (1 - focus) * 0.4;
        const y = (narrow ? -0.05 : 0.28) + Math.sin(t * 0.8 + i) * 0.05 * focus - d * 0.18;
        const z = -ad * (narrow ? 1.6 : 2.5) + focus * 0.35;
        const scale = (slot.userData.baseScale || 1) * (0.62 + focus * 0.5) * (i === 0 ? 1 + intro * 0.08 : 1);

        slot.position.set(x, y, z);
        slot.scale.setScalar(scale);
        slot.rotation.y = d * -0.55 + Math.sin(t * 0.35 + i) * 0.04 * focus;
        const peelTilt = i === 0 && p < layerSpan ? smoothstep(0.02, 0.7, layerPhase) * 0.18 : 0;
        const openTilt = i === 0 ? 0.34 + peelTilt : 0.42;
        slot.rotation.x = openTilt + (1 - focus) * 0.18 + Math.sin(t * 0.4) * 0.03 * focus;
        slot.rotation.z = d * 0.08;
      });

      if (layerState.gnd && layerState.traces) {
        const tracesIn = smoothstep(0.0, 0.18, layerPhase);
        const gndIn = smoothstep(0.28, 0.64, layerPhase);
        layerState.traces.visible = tracesIn > 0.02;
        layerState.traces.material.opacity = tracesIn;
        layerState.traces.position.y = -0.12 - tracesIn * 0.06;
        layerState.gnd.visible = gndIn > 0.02;
        layerState.gnd.material.opacity = gndIn;
        layerState.gnd.position.y = -0.28 - gndIn * 0.62;
        if (layerState.board) {
          layerState.board.visible = true;
          layerState.board.position.y = 0.06 + tracesIn * 0.78 + gndIn * 0.55;
        }
      }

      rings.forEach((ring, i) => {
        ring.rotation.z = t * (0.1 + i * 0.04) * (i % 2 ? -1 : 1);
        ring.scale.setScalar(narrow ? 0.78 : 1.08);
      });
      fill.intensity = 1.1 + Math.sin(t * 1.1) * 0.14;
      canvas.style.opacity = String(1 - exit * 0.85);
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
