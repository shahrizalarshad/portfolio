import {
  AnimationMixer,
  Color,
  DirectionalLight,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// Semua bentuk, gerakan dan kamera datang dari blender/hero.py. Fail ni cuma gerakkan
// masa animasi ikut scroll, tukar kertas jadi hitam satin, dan tambah cahaya.

export type HeroScene = {
  render: (progress: number, time: number) => void;
  resize: () => void;
  point: (x: number, y: number) => void;
  dispose: () => void;
};

const FPS = 25;
// Pasangan [progress scroll, frame Blender]. Frame 78: kepingan terakhir masih di luar.
const TIMELINE = [
  [0, 0],
  [0.6, 77],
  [0.74, 80],
  [0.93, 98],
  [1, 98],
] as const;

function frameAt(p: number) {
  for (let i = 1; i < TIMELINE.length; i++) {
    const [p1, f1] = TIMELINE[i];
    const [p0, f0] = TIMELINE[i - 1];
    if (p <= p1) return f0 + ((p - p0) / (p1 - p0)) * (f1 - f0);
  }
  return TIMELINE[TIMELINE.length - 1][1];
}

const smooth = (v: number) => {
  const t = Math.min(1, Math.max(0, v));
  return t * t * (3 - 2 * t);
};

// Lampu studio yang sama dengan render Blender, dijadikan pantulan.
function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.background = new Color(0.02, 0.02, 0.02);
  const plane = new PlaneGeometry(1, 1);
  const box = (x: number, y: number, z: number, w: number, h: number, power: number) => {
    const light = new Mesh(plane, new MeshBasicMaterial({ color: new Color(power, power, power) }));
    light.position.set(x, y, z);
    light.scale.set(w, h, 1);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  box(-7, 11, 9, 8, 8, 7);
  box(11, 5, -3, 2.5, 11, 12);
  box(-11, -1, -5, 2.5, 11, 8);
  box(5, -5, 14, 10, 6, 1.6);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(room, 0.02);
  pmrem.dispose();
  room.traverse((o) => {
    if (o instanceof Mesh) (o.material as MeshBasicMaterial).dispose();
  });
  plane.dispose();
  return target;
}

type Piece = {
  mesh: Mesh;
  holder: Group;
  material: MeshStandardMaterial;
  rough: number;
  block: { value: number };
  seed: number;
};

export async function createHeroScene(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  artA: HTMLElement,
  artB: HTMLElement,
  onLost: () => void,
): Promise<HeroScene> {
  const gltf = await new GLTFLoader().loadAsync("/3d/hero.glb");

  const small = window.matchMedia("(max-width: 1024px)").matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = !small;
  renderer.shadowMap.type = PCFShadowMap;
  let ratio = Math.min(window.devicePixelRatio, small ? 1.75 : 2);
  renderer.setPixelRatio(ratio);

  const scene = new Scene();
  const env = studio(renderer);
  scene.environment = env.texture;

  const tilt = new Group();
  tilt.add(gltf.scene);
  scene.add(tilt);

  const key = new DirectionalLight(0xffffff, 1.5);
  key.position.set(-7, 11, 9);
  key.castShadow = !small;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -7;
  key.shadow.camera.right = key.shadow.camera.top = 7;
  key.shadow.camera.far = 32;
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  scene.add(key);

  // Cahaya teras. Muka luar kiub membelakangi teras, jadi ia cuma kena celah dan lubang.
  const glow = new PointLight(0xffd52e, 0, 5.5, 1.5);
  scene.add(glow);

  const camera = gltf.cameras[0] as PerspectiveCamera;
  camera.aspect = 1;

  // Mesh duduk di bawah nod animasi, jadi cari ikut nama bahan.
  const meshes: Mesh[] = [];
  let coreMesh: Mesh | undefined;
  gltf.scene.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    if ((o.material as MeshStandardMaterial).name === "core") coreMesh = o;
    else meshes.push(o);
  });
  const core = gltf.scene.getObjectByName("core");
  if (!core || !coreMesh) throw new Error("hero.glb tiada teras");
  const coreMaterial = coreMesh.material as MeshStandardMaterial;
  coreMaterial.color.set("#ffe23d");
  coreMaterial.emissive.set("#ffdc2e");

  const pieces: Piece[] = meshes.map((mesh, i) => {
    const material = (mesh.material as MeshStandardMaterial).clone();
    const block = { value: 0 };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBlock = block;
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform float uBlock;")
        .replace(
          "#include <map_fragment>",
          "#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.011), uBlock);",
        );
    };
    material.customProgramCacheKey = () => "hero-piece";
    if (material.map) material.map.anisotropy = 4;
    mesh.material = material;
    mesh.castShadow = mesh.receiveShadow = !small;
    // Morph ubah saiz dengan banyak, jadi jangan buang kepingan ikut kotak asal.
    mesh.frustumCulled = false;
    const holder = new Group();
    mesh.parent?.add(holder);
    holder.add(mesh);
    return { mesh, holder, material, rough: material.roughness, block, seed: i * 1.7 };
  });

  const mixer = new AnimationMixer(gltf.scene);
  gltf.animations.forEach((clip) => {
    const action = mixer.clipAction(clip);
    action.setLoop(LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
  });

  type Box = { x: number; y: number; size: number };
  let boxA: Box = { x: 0, y: 0, size: 1 };
  let boxB = boxA;
  let width = 1;
  let height = 1;

  // Bingkai kamera Blender diletak tepat atas gambar pegun, tapi canvas penuh satu skrin
  // supaya kepingan boleh melepasi tepi bingkai.
  const measure = (el: HTMLElement): Box => {
    const s = stage.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const size = Math.min(r.width, r.height);
    return { x: r.left - s.left + (r.width - size) / 2, y: r.top - s.top + (r.height - size) / 2, size };
  };

  const resize = () => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    boxA = measure(artA);
    boxB = measure(artB);
    renderer.setSize(width, height, false);
  };
  resize();

  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let before = 0;
  let slow = 0;

  const render = (progress: number, time: number) => {
    const dt = Math.min(0.1, Math.max(0, time - before));
    before = time;
    // Peranti perlahan: turunkan resolusi, bukan kelancaran.
    if (dt > 0.03 && dt < 0.1) slow++;
    else slow = Math.max(0, slow - 2);
    if (slow > 45 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
      slow = 0;
    }

    mixer.setTime(frameAt(progress) / FPS);

    let formed = 0;
    for (const p of pieces) {
      const m = p.mesh.morphTargetInfluences?.[0] ?? 0;
      formed += m;
      const ink = smooth((m - 0.15) / 0.6);
      p.block.value = ink;
      p.material.roughness = p.rough + (0.34 - p.rough) * ink;
      p.material.envMapIntensity = 1 + ink * 1.5;
      const float = 1 - m;
      p.holder.position.set(
        Math.sin(time * 0.5 + p.seed) * 0.07 * float,
        Math.sin(time * 0.7 + p.seed * 2.1) * 0.12 * float,
        Math.cos(time * 0.45 + p.seed) * 0.12 * float,
      );
    }
    formed /= pieces.length;

    const lock = smooth((progress - 0.8) / 0.12);
    glow.position.copy(core.position);
    glow.intensity = 1.5 + formed * 22 + lock * 22;
    coreMaterial.emissiveIntensity = 0.3 + formed * 1.1;

    const ease = 1 - Math.exp(-dt * 4);
    lean.x += (pointer.x - lean.x) * ease;
    lean.y += (pointer.y - lean.y) * ease;
    const amount = 0.16 - formed * 0.05;
    tilt.rotation.set(lean.y * amount * 0.7, lean.x * amount + Math.sin(time * 0.3) * 0.03, 0);

    const t = smooth((progress - 0.12) / 0.42);
    const x = boxA.x + (boxB.x - boxA.x) * t;
    const y = boxA.y + (boxB.y - boxA.y) * t;
    const size = boxA.size + (boxB.size - boxA.size) * t;
    camera.setViewOffset(size, size, -x, -y, width, height);
    renderer.render(scene, camera);
  };

  const lost = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  canvas.addEventListener("webglcontextlost", lost);

  return {
    render,
    resize,
    point: (x, y) => {
      pointer.x = x;
      pointer.y = y;
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", lost);
      mixer.stopAllAction();
      gltf.scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        const m = o.material as MeshStandardMaterial;
        m.map?.dispose();
        m.dispose();
      });
      env.dispose();
      renderer.dispose();
    },
  };
}
