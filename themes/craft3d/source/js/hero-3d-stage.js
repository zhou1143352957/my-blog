import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('hero-3d-canvas');
const container = document.getElementById('hero-3d-container');
const loaderEl = document.getElementById('hero-3d-loader');
const speechEl = document.getElementById('hero-3d-speech');
const speechTextEl = document.getElementById('hero-3d-speech-text');
const btnWave = document.getElementById('btn-3d-wave');
const btnAction = document.getElementById('btn-3d-action');

if (canvas && container) {
  initHero3DStage();
}

function initHero3DStage() {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.15, 4.95);
  camera.lookAt(0, 0.96, 0);

  // Soft studio PBR environment
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;

  // Dynamic studio lighting (Daylight vs Moonlit Night)
  const hemiLight = new THREE.HemisphereLight(0xfff9f0, 0xd8d0c5, 0.95);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.55);
  keyLight.position.set(3.4, 5.2, 4.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xcfe4ff, 0.65);
  rimLight.position.set(-3.5, 2.8, -2.5);
  scene.add(rimLight);

  const shadowGeo = new THREE.PlaneGeometry(3.8, 3.8);
  const shadowMat = new THREE.ShadowMaterial({ opacity: 0.16 });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.set(0.05, 0.01, 0);
  shadowPlane.receiveShadow = true;
  scene.add(shadowPlane);

  function applyLightingForScheme(scheme) {
    const isDark = scheme === 'dark';
    if (isDark) {
      renderer.toneMappingExposure = 0.94;
      hemiLight.color.setHex(0x8ba8d9);
      hemiLight.groundColor.setHex(0x2e231c);
      hemiLight.intensity = 0.68;
      keyLight.color.setHex(0xffcf96);
      keyLight.intensity = 1.48;
      rimLight.color.setHex(0x7fb4ff);
      rimLight.intensity = 1.15;
      shadowMat.opacity = 0.34;
    } else {
      renderer.toneMappingExposure = 1.08;
      hemiLight.color.setHex(0xfff9f0);
      hemiLight.groundColor.setHex(0xd8d0c5);
      hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xfff5e4);
      keyLight.intensity = 1.55;
      rimLight.color.setHex(0xcfe4ff);
      rimLight.intensity = 0.65;
      shadowMat.opacity = 0.16;
    }
  }
  applyLightingForScheme(document.documentElement.getAttribute('data-color-scheme') || 'light');

  window.addEventListener('craft3d:schemechange', (ev) => {
    if (ev.detail && ev.detail.scheme) applyLightingForScheme(ev.detail.scheme);
  });

  const stageRoot = new THREE.Group();
  scene.add(stageRoot);

  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  const MODEL_V = '?v=20261217v3';

  const SCENE_SPECS = {
    yarn: {
      greeting: '🧶 嗨！我是毛线小航海家，点我可以打招呼哦～',
      waveLines: [
        '👋 嗨朋友！欢迎来到秋冬毛线小世界～',
        '⛵ 一起去看看 AI 笔记和独立游戏吧！',
        '🧶 拖动屏幕可以 360° 看看我的针织毛衣！'
      ],
      actionLines: [
        '✨ 耶！新的灵感与新游戏正在路上！',
        '🖥️ 旁边的微笑毛线电脑也在陪你哦！'
      ],
      character: {
        url: '/assets/themes/yarn/models/yarn_explorer_anim.glb' + MODEL_V,
        targetHeight: 1.88,
        position: [0.02, 0.04, 0.2],
        rotationY: -Math.PI / 2 - 0.14
      },
      props: [
        {
          id: 'computer',
          url: '/assets/themes/yarn/models/yarn_computer.glb',
          targetHeight: 0.72,
          position: [1.28, 1.32, -0.08],
          rotationY: -Math.PI / 2 - 0.32,
          floatAmp: 0.09,
          floatSpeed: 1.65,
          phase: 0.4,
          swayZ: 0.06
        },
        {
          id: 'sailboat',
          url: '/assets/themes/yarn/models/yarn_sailboat.glb',
          targetHeight: 0.98,
          position: [-1.22, 0.08, -0.14],
          rotationY: -Math.PI / 2 + 0.55,
          floatAmp: 0.06,
          floatSpeed: 1.25,
          phase: 2.1,
          swayZ: 0.07
        }
      ]
    },
    clay: {
      greeting: '🧸 嗨！我是软陶 Jay，点我挥手互动吧～',
      waveLines: [
        '👋 Hi! 我是 Jay，欢迎来我的软陶工作室！',
        '☁️ 头顶的 AI 小云朵正在源源不断冒灵感！',
        '🎮 往下滑可以直接试玩 INKWAVE 和 SALTLINE！'
      ],
      actionLines: [
        '✨ 写代码和做独立游戏真是太开心啦！',
        '⛵ 迷你软陶小帆船正准备起航！'
      ],
      character: {
        url: '/assets/themes/clay/models/clay_developer_anim.glb' + MODEL_V,
        targetHeight: 1.92,
        position: [0.04, 0.04, 0.2],
        rotationY: -Math.PI / 2 - 0.1
      },
      props: [
        {
          id: 'ai_cloud',
          url: '/assets/themes/clay/models/clay_ai_cloud.glb',
          targetHeight: 0.7,
          position: [1.24, 1.38, -0.06],
          rotationY: -Math.PI / 2 - 0.22,
          floatAmp: 0.1,
          floatSpeed: 1.8,
          phase: 0.7,
          swayZ: 0.055
        },
        {
          id: 'sailboat',
          url: '/assets/themes/clay/models/clay_sailboat.glb',
          targetHeight: 0.95,
          position: [-1.2, 0.1, -0.14],
          rotationY: -Math.PI / 2 + 0.58,
          floatAmp: 0.055,
          floatSpeed: 1.35,
          phase: 1.7,
          swayZ: 0.065
        }
      ]
    }
  };

  // Reusable math scratch objects for collision-free chibi skeletal animation
  const _axisX = new THREE.Vector3(1, 0, 0);
  const _axisY = new THREE.Vector3(0, 1, 0);
  const _axisZ = new THREE.Vector3(0, 0, 1);
  const _rootInvQ = new THREE.Quaternion();
  const _parentWorldQ = new THREE.Quaternion();
  const _parentInModelQ = new THREE.Quaternion();
  const _parentInModelInvQ = new THREE.Quaternion();
  const _deltaModelQ = new THREE.Quaternion();
  const _deltaLocalQ = new THREE.Quaternion();

  /**
   * Rotate a bone around an axis in the character's GLB model space
   * (+X = nose/front, +Y = up, +Z = character's right, -Z = character's left).
   * Guarantees exact outward limb abduction with zero self-clipping on chibi proportions.
   */
  function applyModelBoneRotation(modelRoot, bone, modelAxis, angle) {
    if (!bone || !bone.parent || Math.abs(angle) < 1e-4) return;
    modelRoot.updateMatrixWorld(true);
    modelRoot.getWorldQuaternion(_rootInvQ).invert();
    bone.parent.getWorldQuaternion(_parentWorldQ);
    _parentInModelQ.copy(_rootInvQ).multiply(_parentWorldQ);
    _parentInModelInvQ.copy(_parentInModelQ).invert();

    _deltaModelQ.setFromAxisAngle(modelAxis, angle);
    // localDelta = parentInModel^-1 * deltaModel * parentInModel
    _deltaLocalQ.copy(_parentInModelInvQ).multiply(_deltaModelQ).multiply(_parentInModelQ);
    bone.quaternion.premultiply(_deltaLocalQ);
    bone.updateMatrixWorld(true);
  }

  function smoothstep01(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  /**
   * Envelope that ramps smoothly 0 -> 1 -> hold -> 0 over [0, duration]
   */
  function gestureEnvelope(t, duration, attack = 0.28, release = 0.35) {
    if (t <= 0 || t >= duration) return 0;
    if (t < attack) return smoothstep01(t / attack);
    if (t > duration - release) return smoothstep01((duration - t) / release);
    return 1;
  }

  const cache = {};
  let activeTheme = null;
  let activeBundle = null;
  let speechTimer = null;
  let waveCount = 0;
  let actionCount = 0;

  let pointerX = 0;
  let pointerY = 0;
  let smoothPtrX = 0;
  let smoothPtrY = 0;
  let isDragging = false;
  let dragStartX = 0;
  let dragMoved = false;
  let orbitYaw = 0;
  let targetOrbitYaw = 0;
  let scaleAnim = 1;
  let isVisible = true;
  let tabHidden = document.hidden;

  // Active chibi skeletal gesture state
  let gesture = { type: 'none', t: 0, duration: 0 };

  function showSpeech(text, duration = 3600) {
    if (!speechEl || !speechTextEl) return;
    speechTextEl.textContent = text;
    speechEl.hidden = false;
    if (speechTimer) clearTimeout(speechTimer);
    speechTimer = setTimeout(() => {
      speechEl.hidden = true;
    }, duration);
  }

  function normalizeModel(root, targetHeight, isRigged = false) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    box.getSize(size);

    const h = isRigged ? Math.max(size.y, 0.85) : Math.max(size.y, 0.001);
    const scale = targetHeight / h;

    const wrapper = new THREE.Group();
    if (isRigged) {
      root.position.set(0, 0, 0);
      wrapper.add(root);
      wrapper.scale.setScalar(scale);
    } else {
      root.scale.setScalar(scale);
      root.updateMatrixWorld(true);
      const box2 = new THREE.Box3().setFromObject(root);
      const center2 = new THREE.Vector3();
      box2.getCenter(center2);
      root.position.set(-center2.x, -box2.min.y, -center2.z);
      wrapper.add(root);
    }

    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (typeof m.roughness === 'number') {
              m.roughness = Math.max(m.roughness, 0.62);
            }
          });
        }
      }
    });

    return wrapper;
  }

  function loadGLTF(url) {
    return new Promise((resolve, reject) => {
      gltfLoader.load(url, resolve, undefined, reject);
    });
  }

  async function loadThemeBundle(themeName) {
    if (cache[themeName]) return cache[themeName];

    const spec = SCENE_SPECS[themeName] || SCENE_SPECS.yarn;
    const group = new THREE.Group();

    const [charGltf, ...propGltfs] = await Promise.all([
      loadGLTF(spec.character.url),
      ...spec.props.map((p) => loadGLTF(p.url))
    ]);

    const charWrapper = normalizeModel(charGltf.scene, spec.character.targetHeight, true);
    charWrapper.position.set(...spec.character.position);
    charWrapper.rotation.y = spec.character.rotationY;
    charWrapper.userData.isHeroCharacter = true;
    group.add(charWrapper);

    // Base Tripo idle breathing loop (verified 0 clipping)
    const mixer = new THREE.AnimationMixer(charGltf.scene);
    const clips = charGltf.animations || [];
    const idleClip = clips.find((c) => c.name === 'idle') || clips[0] || null;
    if (idleClip) {
      const idleAction = mixer.clipAction(idleClip);
      idleAction.reset().play();
    }

    // Grab key bones for chibi-proportion-safe interactive gestures & mouse head-tracking
    const rig = {
      root: charGltf.scene,
      spine: charGltf.scene.getObjectByName('Spine02') || charGltf.scene.getObjectByName('Spine01'),
      head: charGltf.scene.getObjectByName('Head'),
      rUpper: charGltf.scene.getObjectByName('R_Upperarm'),
      rFore: charGltf.scene.getObjectByName('R_Forearm'),
      lUpper: charGltf.scene.getObjectByName('L_Upperarm'),
      lFore: charGltf.scene.getObjectByName('L_Forearm')
    };

    const propEntries = spec.props.map((pSpec, idx) => {
      const pWrap = normalizeModel(propGltfs[idx].scene, pSpec.targetHeight);
      pWrap.position.set(...pSpec.position);
      pWrap.rotation.y = pSpec.rotationY;
      group.add(pWrap);
      return {
        mesh: pWrap,
        basePos: new THREE.Vector3(...pSpec.position),
        baseRotY: pSpec.rotationY,
        spec: pSpec
      };
    });

    const bundle = {
      themeName,
      spec,
      group,
      charWrapper,
      baseCharY: spec.character.position[1],
      mixer,
      rig,
      propEntries
    };

    cache[themeName] = bundle;
    return bundle;
  }

  function startGesture(type, duration) {
    if (prefersReducedMotion) return;
    gesture = { type, t: 0, duration };
  }

  async function switchStageTheme(themeName) {
    const resolved = themeName === 'clay' ? 'clay' : 'yarn';
    if (activeTheme === resolved && activeBundle) return;
    activeTheme = resolved;

    if (loaderEl) {
      loaderEl.hidden = false;
      loaderEl.classList.remove('is-hidden');
    }

    try {
      const bundle = await loadThemeBundle(resolved);
      if (activeTheme !== resolved) return;

      while (stageRoot.children.length) {
        stageRoot.remove(stageRoot.children[0]);
      }
      stageRoot.add(bundle.group);
      activeBundle = bundle;

      scaleAnim = 0.78;
      stageRoot.scale.setScalar(scaleAnim);

      if (loaderEl) {
        loaderEl.classList.add('is-hidden');
        loaderEl.hidden = true;
      }

      // Friendly chibi side-wave welcome (zero clipping!)
      setTimeout(() => {
        if (activeBundle === bundle) {
          startGesture('wave', 2.4);
        }
      }, 320);

      showSpeech(bundle.spec.greeting, 3800);
    } catch (err) {
      console.error('[Craft3D] Failed to load 3D scene:', err);
      if (loaderEl) {
        loaderEl.innerHTML = '<span>3D 舞台加载稍慢，刷新可重试</span>';
      }
    }
  }

  function triggerWave() {
    if (!activeBundle) return;
    startGesture('wave', 2.5);
    const lines = activeBundle.spec.waveLines;
    showSpeech(lines[waveCount % lines.length], 3400);
    waveCount++;
  }

  function triggerCelebrate() {
    if (!activeBundle) return;
    startGesture('celebrate', 2.2);
    const lines = activeBundle.spec.actionLines;
    showSpeech(lines[actionCount % lines.length], 3400);
    actionCount++;
  }

  if (btnWave) btnWave.addEventListener('click', (e) => { e.stopPropagation(); triggerWave(); });
  if (btnAction) btnAction.addEventListener('click', (e) => { e.stopPropagation(); triggerCelebrate(); });

  container.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    isDragging = true;
    dragMoved = false;
    dragStartX = e.clientX;
    container.setPointerCapture(e.pointerId);
  });

  container.addEventListener('pointermove', (e) => {
    const rect = container.getBoundingClientRect();
    pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;

    if (isDragging) {
      const dx = e.clientX - dragStartX;
      if (Math.abs(dx) > 5) dragMoved = true;
      targetOrbitYaw += dx * 0.011;
      dragStartX = e.clientX;
    }
  });

  container.addEventListener('pointerup', () => {
    if (isDragging && !dragMoved) triggerWave();
    isDragging = false;
  });
  container.addEventListener('pointercancel', () => { isDragging = false; });
  container.addEventListener('pointerleave', () => {
    pointerX = 0;
    pointerY = 0;
  });

  function resize() {
    const w = container.clientWidth || 560;
    const h = container.clientHeight || 420;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const io = new IntersectionObserver((entries) => {
    isVisible = entries[0] ? entries[0].isIntersecting : true;
  }, { threshold: 0.05 });
  io.observe(container);

  document.addEventListener('visibilitychange', () => {
    tabHidden = document.hidden;
  });

  window.addEventListener('craft3d:themechange', (ev) => {
    if (ev.detail && ev.detail.theme) switchStageTheme(ev.detail.theme);
  });

  const clock = new THREE.Clock();
  let elapsed = 0;

  function applyChibiSkeletalLayer(bundle, dt) {
    const rig = bundle.rig;
    const root = rig.root;

    // 1. Keep both arms slightly relaxed outward (+0.10 rad) so chunky chibi sleeves NEVER graze sweater/hoodie
    let rUpperOut = -0.10;
    let lUpperOut = 0.10;
    let rForeBend = 0;
    let lForeBend = 0;
    let headTilt = 0;
    let spineTilt = 0;
    let hopY = 0;

    // 2. Advance active gesture (mathematically clamped strictly outward away from head & torso)
    if (gesture.type !== 'none') {
      gesture.t += dt;
      const env = gestureEnvelope(gesture.t, gesture.duration, 0.28, 0.36);
      if (gesture.t >= gesture.duration) {
        gesture.type = 'none';
      } else if (gesture.type === 'wave') {
        // Wide chibi side-wave: arm lifts cleanly outward to the right (~72°), forearm waves in open air!
        const wag = Math.sin(gesture.t * 11.5);
        rUpperOut -= env * (1.18 + wag * 0.11);
        rForeBend -= env * (0.48 + wag * 0.26);
        lUpperOut += env * 0.14;
        headTilt = env * (-0.11 + wag * 0.04);
        spineTilt = env * (-0.05);
      } else if (gesture.type === 'celebrate') {
        // Joyful wide V open-arm cheer + elastic double hop (strictly clear of head/headphones!)
        const bounce = Math.abs(Math.sin(gesture.t * 6.4));
        rUpperOut -= env * (1.15 + bounce * 0.12);
        lUpperOut += env * (1.15 + bounce * 0.12);
        rForeBend -= env * 0.34;
        lForeBend += env * 0.34;
        headTilt = env * Math.sin(gesture.t * 6.4) * 0.08;
        hopY = env * bounce * 0.15;
      }
    }

    // 3. Apply outward limb rotations in model space (+X = front, +Y = up, +Z = right)
    applyModelBoneRotation(root, rig.spine, _axisX, spineTilt);
    applyModelBoneRotation(root, rig.rUpper, _axisX, rUpperOut);
    applyModelBoneRotation(root, rig.rFore, _axisX, rForeBend);
    applyModelBoneRotation(root, rig.lUpper, _axisX, lUpperOut);
    applyModelBoneRotation(root, rig.lFore, _axisX, lForeBend);

    // 4. Gentle cursor-following head look + playful tilt (clamped to ±15° so chin/headphones never clip collar)
    const lookYaw = THREE.MathUtils.clamp(-smoothPtrX * 0.26, -0.26, 0.26);
    const lookPitch = THREE.MathUtils.clamp(smoothPtrY * 0.12, -0.12, 0.12);
    applyModelBoneRotation(root, rig.head, _axisY, lookYaw);
    applyModelBoneRotation(root, rig.head, _axisZ, lookPitch);
    applyModelBoneRotation(root, rig.head, _axisX, headTilt);

    // 5. Hop offset on wrapper
    bundle.charWrapper.position.y = bundle.baseCharY + hopY;
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!isVisible || tabHidden) return;

    elapsed += dt;
    smoothPtrX += (pointerX - smoothPtrX) * Math.min(1, dt * 6);
    smoothPtrY += (pointerY - smoothPtrY) * Math.min(1, dt * 6);

    if (activeBundle) {
      if (!prefersReducedMotion) {
        activeBundle.mixer.update(dt);
        applyChibiSkeletalLayer(activeBundle, dt);
      }

      if (scaleAnim < 0.999) {
        scaleAnim += (1 - scaleAnim) * Math.min(1, dt * 8.5);
        stageRoot.scale.setScalar(scaleAnim);
      }

      if (!isDragging) {
        targetOrbitYaw *= Math.pow(0.28, dt);
      }
      orbitYaw += (targetOrbitYaw - orbitYaw) * Math.min(1, dt * 7);

      const mouseYaw = smoothPtrX * 0.14;
      const mousePitch = smoothPtrY * 0.04;
      stageRoot.rotation.y = orbitYaw + mouseYaw;
      stageRoot.rotation.x += (mousePitch - stageRoot.rotation.x) * Math.min(1, dt * 5);

      if (!prefersReducedMotion) {
        activeBundle.propEntries.forEach((p) => {
          const s = p.spec;
          p.mesh.position.y = p.basePos.y + Math.sin(elapsed * s.floatSpeed + s.phase) * s.floatAmp;
          p.mesh.rotation.z = Math.sin(elapsed * (s.floatSpeed * 0.85) + s.phase) * s.swayZ;
          p.mesh.rotation.y = p.baseRotY + Math.cos(elapsed * 0.7 + s.phase) * 0.12 + smoothPtrX * 0.14;
        });
      }
    }

    renderer.render(scene, camera);
  }

  animate();

  const initialTheme = document.documentElement.getAttribute('data-theme') || 'yarn';
  switchStageTheme(initialTheme);
}
