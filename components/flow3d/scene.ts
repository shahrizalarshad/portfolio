import {
  AnimationMixer,
  Color,
  DirectionalLight,
  Group,
  LoopOnce,
  type Material,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PointLight,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { FPS, adaptive, breathe, clamp, lerp, loadModel, sharpen, smooth, studio, warm } from "../hero3d/studio";

// Satu canvas untuk semua selepas hero. Objek duduk tepat di tempat gambar pegun masing-masing
// dan bergerak bersama halaman. Kiub kuning yang sama terbang dari satu objek ke objek seterusnya:
// bateri telefon, tengah bunga, pin peta, kiub kecil di bucu, teras blok, akhir sekali separuh atas ikon Shahr Studio

export type FlowTargets = {
  items: { name: string; art: HTMLElement }[];
  footer: HTMLElement;
  block: HTMLElement;
  half: SVGElement;
};

export type FlowScene = {
  render: (time: number) => { landed: boolean };
  resize: () => void;
  point: (x: number, y: number) => void;
  snapshot: (art: HTMLElement) => HTMLCanvasElement;
  dispose: () => void;
};

// Semua animasi dalam work.py tamat di frame 60. Berhenti sedikit awal: AnimationMixer ulang dari
// mula kalau masa kena tepat di hujung klip.
const LAST = 59.9 / FPS;
const FOV = 26;
const DIST = 14.8;
const VIEW = 2 * DIST * Math.tan((FOV / 2) * (Math.PI / 180)); // tinggi bingkai Blender, dalam unit

type Model = {
  group: Group; // kedudukan atas skrin
  sway: Group; // ikut tetikus
  root: Object3D;
  anchor: Object3D;
  mixer: AnimationMixer;
};

type Pose = { p: Vector3; q: Quaternion; s: Vector3 };
const pose = (): Pose => ({ p: new Vector3(), q: new Quaternion(), s: new Vector3(1, 1, 1) });

export async function createFlowScene(
  canvas: HTMLCanvasElement,
  targets: FlowTargets,
  onLost: () => void,
): Promise<FlowScene> {
  const files: Awaited<ReturnType<typeof loadModel>>[] = [];
  for (const name of [...targets.items.map((i) => i.name), "outro"]) {
    files.push(await loadModel(name));
    await breathe();
  }

  const small = window.matchMedia("(max-width: 1024px)").matches;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const adapt = adaptive(renderer, small ? 1.75 : 2);

  const scene = new Scene();
  const bright = studio(renderer, 0.42, 0.42);
  await breathe();
  const dark = studio(renderer, 0.02);
  scene.environment = bright.texture;

  const key = new DirectionalLight(0xffffff, 1.5);
  key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  key.shadow.camera.left = key.shadow.camera.bottom = -4.6;
  key.shadow.camera.right = key.shadow.camera.top = 4.6;
  key.shadow.camera.far = 34;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  scene.add(key, key.target);

  const camera = new PerspectiveCamera(FOV, 1, 0.5, 60);
  camera.position.z = DIST;

  const models: Model[] = files.map((gltf, i) => {
    const group = new Group();
    const sway = new Group();
    group.add(sway);
    sway.add(gltf.scene);
    scene.add(group);
    const outro = i === files.length - 1;
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const m = o.material as MeshStandardMaterial;
      sharpen(m.map);
      o.castShadow = o.receiveShadow = true;
      if (outro) {
        m.envMap = dark.texture;
        m.envMapIntensity = 2.4;
      }
    });
    const anchor = gltf.scene.getObjectByName("core");
    if (!anchor) throw new Error(`Model ${i} tiada nod core`);
    const mixer = new AnimationMixer(gltf.scene);
    gltf.animations.forEach((clip) => {
      const action = mixer.clipAction(clip);
      action.setLoop(LoopOnce, 1);
      action.clampWhenFinished = true;
      action.play();
    });
    return { group, sway, root: gltf.scene, anchor, mixer };
  });
  const works = models.slice(0, -1);
  const outro = models[models.length - 1];

  const coreMaterial = new MeshStandardMaterial({
    color: "#ffe23d",
    emissive: "#ffd21a",
    emissiveIntensity: 0.3,
    roughness: 0.32,
  });
  // Bila mendarat, kiub leper dan dipotong ikut bentuk separuh atas ikon: hujung kiri bulat, kanan petak.
  const cut = { value: 0 };
  coreMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.cut = cut;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFace;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvFace = position.xy;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFace;\nuniform float cut;")
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        if (cut > 0.0) {
          vec2 face = vec2(vFace.x * ${HALF.toFixed(4)}, abs(vFace.y));
          float tall = mix(0.51, ${FLAT.toFixed(4)}, cut);
          float wide = tall * ${HALF.toFixed(4)};
          vec2 bend = vec2(-wide, tall) + vec2(tall, -tall) * cut;
          if (abs(face.x) > wide || face.y > tall) discard;
          if (face.x < bend.x && face.y > bend.y && distance(face, bend) > tall * cut) discard;
        }`,
      );
  };
  const core = new Mesh(new RoundedBoxGeometry(1, 1, 1, 4, ROUND), coreMaterial);
  core.castShadow = true;
  scene.add(core);
  // Cahaya teras yang bocor dari celah blok penutup.
  const glow = new PointLight(0xffd52e, 0, 5, 1.5);
  core.add(glow);

  let width = 1;
  let height = 1;
  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();

  const pointer = { x: 0, y: 0 };
  const lean = { x: 0, y: 0 };
  let before = 0;

  // px atas canvas -> unit dunia pada satah z = 0
  const world = (out: Vector3, x: number, y: number) => {
    const k = VIEW / height;
    return out.set((x - width / 2) * k, (height / 2 - y) * k, 0);
  };

  const place = (m: Model, cx: number, cy: number, size: number, open: number) => {
    world(m.group.position, cx, cy);
    m.group.scale.setScalar(size / height);
    // Lawan herotan perspektif di tepi skrin supaya objek nampak sama macam gambar pegun.
    m.group.rotation.set(
      Math.atan(m.group.position.y / DIST) * 0.6,
      -Math.atan(m.group.position.x / DIST),
      0,
    );
    m.sway.rotation.set(lean.y * 0.1, lean.x * 0.16, 0);
    m.mixer.setTime(clamp(open) * LAST);
    m.group.updateMatrixWorld(true);
  };

  const read = (m: Model, out: Pose) => m.anchor.matrixWorld.decompose(out.p, out.q, out.s);
  const poses = models.map(pose);
  const start = pose();
  const rest = pose();
  const sign = pose();
  const now = pose();
  const turn = new Quaternion();
  const axis = new Vector3(0.4, 1, 0.2).normalize();

  const fly = (to: Pose, t: number, arc = 0) => {
    const u = smooth(t);
    now.p.lerp(to.p, u);
    now.p.z += Math.sin(Math.PI * clamp(t)) * arc;
    now.q.slerp(to.q, u);
    now.s.lerp(to.s, u);
  };

  const render = (time: number) => {
    const dt = Math.min(0.1, Math.max(0, time - before));
    before = time;
    adapt(dt);
    const ease = 1 - Math.exp(-dt * 4);
    lean.x += (pointer.x - lean.x) * ease;
    lean.y += (pointer.y - lean.y) * ease;

    const c = canvas.getBoundingClientRect();
    const rects = targets.items.map(({ art }) => {
      const r = art.getBoundingClientRect();
      return {
        x: r.left - c.left + r.width / 2,
        y: r.top - c.top + r.height / 2,
        size: Math.min(r.width, r.height),
      };
    });

    let nearest = works[0];
    let gap = Infinity;
    works.forEach((m, i) => {
      const { x, y, size } = rects[i];
      place(m, x, y, size, (height * 1.02 - y) / (height * 0.5));
      m.group.visible = y > -size * 0.8 && y < height + size * 0.8;
      read(m, poses[i]);
      const away = Math.abs(y - height / 2);
      if (away < gap) {
        gap = away;
        nearest = m;
      }
    });

    // Penutup: kepingan berkumpul, kemudian mengecut masuk ke dalam teras.
    const f = targets.footer.getBoundingClientRect();
    const travel = Math.max(1, f.height - height);
    const near = (c.top + height - f.top) / height; // 0 bila footer mula nampak, 1 bila penuh
    const q = clamp((c.top - f.top) / travel);
    const b = targets.block.getBoundingClientRect();
    const size = Math.min(b.width, b.height);
    const shrink = smooth((q - 0.5) / 0.22);
    outro.group.visible = near > 0.02 && shrink < 0.995;
    if (near > -1) {
      place(
        outro,
        b.left - c.left + b.width / 2,
        b.top - c.top + b.height / 2,
        size,
        clamp(near - 0.35) * 0.55 + q,
      );
      read(outro, poses[works.length]);
      outro.sway.scale.setScalar(Math.max(0.001, 1 - shrink));
      if (near > 0.4) nearest = outro;
    }

    // Laluan teras. Setiap langkah bermula bila objek lama hampir keluar dari skrin.
    const k = VIEW / height;
    world(start.p, width * 0.5, rects[0].y - height * 0.95);
    start.q.setFromAxisAngle(axis, time * 0.6);
    start.s.setScalar(64 * k);
    now.p.copy(start.p);
    now.q.copy(start.q);
    now.s.copy(start.s);
    fly(poses[0], (height * 1.3 - rects[0].y) / (height * 0.52), 1.2);
    for (let i = 1; i < works.length; i++) {
      const leave = rects[i].y - rects[i - 1].y + height * 0.14; // y objek baru bila yang lama hampir hilang
      fly(poses[i], (leave - rects[i].y) / Math.max(1, leave - height * 0.72), 1.6);
    }
    const lastY = rects[rects.length - 1].y;
    // Rehat di sebelah kiri butang main/jeda (.story-toggle), bukan di belakangnya.
    const pad = Math.min(56, Math.max(20, width * 0.04));
    world(rest.p, width - pad - (width <= 760 ? 80 : 176), 40);
    turn.setFromAxisAngle(axis, time * 0.5);
    rest.q.copy(turn);
    rest.s.setScalar((width < 760 ? 20 : 30) * k);
    fly(rest, (height * 0.16 - lastY) / (height * 0.4), 0.8);
    fly(poses[works.length], (near - 0.25) / 0.7, 1);

    // Selari dengan skrin dan leper, jadi bentuknya sama tepat dengan ikon SVG. Dibesarkan sedikit
    // supaya bucu bulat kiub jatuh di luar potongan.
    const d = targets.half.getBoundingClientRect();
    world(sign.p, d.left - c.left + d.width / 2, d.top - c.top + d.height / 2);
    sign.s.set(d.width, d.height, d.height * 0.02).multiplyScalar((k * 0.5) / FLAT);
    const land = (q - 0.64) / 0.3;
    fly(sign, land, 1.4);
    const landed = land >= 1;

    core.position.copy(now.p);
    core.quaternion.copy(now.q);
    core.scale.copy(now.s);
    core.visible = !landed && near < 3;
    coreMaterial.emissiveIntensity = 0.3 + smooth(near) * 0.5;
    // Warna jadi rata menjelang mendarat supaya pertukaran ke logo SVG tak nampak.
    const flat = smooth((land - 0.45) / 0.5);
    coreMaterial.color.copy(YELLOW).multiplyScalar(1 - flat);
    coreMaterial.emissive.copy(EMBER).lerp(YELLOW, flat);
    coreMaterial.emissiveIntensity = lerp(coreMaterial.emissiveIntensity, 1.35, flat);
    coreMaterial.envMapIntensity = 1 - flat;
    cut.value = smooth((land - 0.7) / 0.28);

    glow.intensity = 26 * smooth((near - 0.3) / 0.5) * (1 - shrink) * (size / height) ** 2;
    key.target.position.copy(nearest.group.position);
    key.position.copy(nearest.group.position).add(LIGHT);

    renderer.render(scene, camera);
    return { landed };
  };

  // Lukis setiap objek sekali di belakang tabir (canvas masih lutsinar), satu demi satu.
  await warm(renderer, scene, camera);
  for (const m of models) {
    models.forEach((other) => (other.group.visible = other === m));
    renderer.render(scene, camera);
    await breathe();
  }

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
    // Salin objek yang sedang nampak ke gambar biasa, supaya peralihan ke case study bermula
    // tepat dari kedudukan terakhirnya.
    snapshot: (art) => {
      render(before);
      const c = canvas.getBoundingClientRect();
      const r = art.getBoundingClientRect();
      const scale = canvas.width / c.width;
      const copy = document.createElement("canvas");
      copy.width = Math.round(r.width * scale);
      copy.height = Math.round(r.height * scale);
      copy.getContext("2d")?.drawImage(canvas, -(r.left - c.left) * scale, -(r.top - c.top) * scale);
      return copy;
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", lost);
      models.forEach((m) => {
        m.mixer.stopAllAction();
        m.root.traverse((o) => {
          if (!(o instanceof Mesh)) return;
          o.geometry.dispose();
          (o.material as MeshStandardMaterial).map?.dispose();
          (o.material as Material).dispose();
        });
      });
      core.geometry.dispose();
      coreMaterial.dispose();
      bright.dispose();
      dark.dispose();
      renderer.dispose();
    },
  };
}

const LIGHT = new Vector3(-6, 11, 9);
const YELLOW = new Color("#ffe23d");
const EMBER = new Color("#ffd21a");
const HALF = 600 / 320; // nisbah separuh atas ikon
const ROUND = 0.055; // jejari bucu kiub
const FLAT = 0.5 - ROUND;
