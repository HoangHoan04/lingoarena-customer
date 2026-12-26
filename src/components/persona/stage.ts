import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { visemesOf, type Mouth, type Viseme } from "./visemes";

export type PersonState = "idle" | "listening" | "thinking" | "speaking";
export type Expression = "neutral" | "smile" | "happy" | "curious" | "serious";
export type Framing = "face" | "bust" | "full";
export type Backdrop = "studio" | "warm" | "class" | "none";

type Shapes = Record<string, number>;

const EXPRESSIONS: Record<Expression, Shapes> = {
  neutral: { LipCornerPuller: 0.12 },
  smile: { LipCornerPuller: 0.7, CheekRaiser: 0.35 },
  happy: { LipCornerPuller: 1, CheekRaiser: 0.7, LipsPart: 0.3, MouthSmile: 0.25 },
  curious: { LipCornerPuller: 0.3, BrowOuterUpLeft: 0.45, BrowOuterUpRight: 0.25, EyeWideLeft: 0.12, EyeWideRight: 0.12 },
  serious: { BrowDownLeft: 0.25, BrowDownRight: 0.25, MouthPressLeft: 0.2, MouthPressRight: 0.2 },
};
/** Nét mặt cộng thêm theo việc đang làm. */
const STATE_SHAPES: Record<PersonState, Shapes> = {
  idle: {},
  listening: { BrowInnerUp: 0.18, BrowOuterUpLeft: 0.12, BrowOuterUpRight: 0.12 },
  thinking: { BrowDownLeft: 0.2, BrowInnerUp: 0.15, MouthPressLeft: 0.2, MouthPressRight: 0.12, EyeSquintLeft: 0.1, EyeSquintRight: 0.1 },
  speaking: { BrowInnerUp: 0.06 },
};
const CLIP: Record<PersonState, string> = { idle: "idle_breathe", listening: "listen", thinking: "idle", speaking: "talk" };

const BACKDROPS: Record<Exclude<Backdrop, "none">, [string, string]> = {
  studio: ["#e9edf5", "#aab6cf"],
  warm: ["#f6ead9", "#cfa980"],
  class: ["#dcebe4", "#7fa596"],
};

/** Phần riêng của mỗi bộ xương, dùng chung cho mọi nhân vật cùng giới. */
const clipCache = new Map<string, Promise<THREE.AnimationClip[]>>();

const newLoader = () => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const load = (url: string) => new Promise<GLTF>((ok, fail) => newLoader().load(url, ok, undefined, fail));

const damp = THREE.MathUtils.damp;

/** Da người để ánh sáng ngấm qua, nên vùng chuyển sáng tối ngả đỏ thay vì xám. */
function softenSkin(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    const chunk = THREE.ShaderChunk.lights_physical_pars_fragment.replace(
      "reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );",
      `float rawNL = dot( geometryNormal, directLight.direction );
       vec3 wrap = vec3( 0.30, 0.15, 0.11 );
       vec3 soft = clamp( ( vec3( rawNL ) + wrap ) / ( 1.0 + wrap ), 0.0, 1.0 );
       reflectedLight.directDiffuse += soft * directLight.color * BRDF_Lambert( material.diffuseContribution );`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_physical_pars_fragment>", chunk)
      // Chân tóc và lông mày vẽ ngay trên da: bỏ độ bóng của da ở chỗ màu tối.
      .replace(
        "vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;",
        "vec3 totalSpecular = ( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) * smoothstep( 0.02, 0.16, luminance( diffuseColor.rgb ) );",
      );
  };
  material.customProgramCacheKey = () => "la-skin";
}

/** Tóc là các tấm phẳng, để nguyên phản chiếu thì hiện rõ từng tấm. Chỉ giữ một phần độ bóng. */
function flattenHair(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;",
      "vec3 totalSpecular = ( reflectedLight.directSpecular + reflectedLight.indirectSpecular ) * 0.3 * smoothstep( 0.0, 0.35, luminance( diffuseColor.rgb ) + 0.1 );",
    ).replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.replace("normal *= faceDirection;", ""),
    );
  };
  material.customProgramCacheKey = () => "la-hair";
}

/** Hướng pháp tuyến của tóc tỏa ra từ tâm đầu, để cả mái tóc bắt sáng như một khối tròn. */
function roundHair(mesh: THREE.Mesh, center: THREE.Vector3) {
  const { position } = mesh.geometry.attributes;
  const old = mesh.geometry.attributes.normal;
  const normals = new Float32Array(position.count * 3);
  const p = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).sub(center);
    if (p.y < -0.3) p.fromBufferAttribute(old, i);
    p.normalize().toArray(normals, i * 3);
  }
  mesh.geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
}

const gradient = (inner: string, outer: string) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const g = canvas.getContext("2d")!;
  const fill = g.createRadialGradient(128, 108, 10, 128, 128, 190);
  fill.addColorStop(0, inner);
  fill.addColorStop(1, outer);
  g.fillStyle = fill;
  g.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
};

export type StageOptions = {
  /** Thư mục chứa các tệp mô hình. */
  base?: string;
  framing?: Framing;
  backdrop?: Backdrop;
  /** Giảm độ nét khi máy yếu. */
  pixelRatio?: number;
};

/** Một nhân vật 3D: tải mô hình, chuyển động, nét mặt, khẩu hình. Không phụ thuộc React. */
export class PersonStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(24, 1, 0.05, 30);
  private readonly timer = new THREE.Timer();
  private readonly resize: ResizeObserver;
  private readonly base: string;
  private readonly still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private env: THREE.Texture;
  private model: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private clips: THREE.AnimationClip[] = [];
  private action: THREE.AnimationAction | null = null;
  private faces: THREE.Mesh[] = [];
  private bones: { head?: THREE.Object3D; neck?: THREE.Object3D; leftEye?: THREE.Object3D; rightEye?: THREE.Object3D } = {};
  private wear = { glasses: false, headset: false };
  private wearing: THREE.Object3D[] = [];
  private token = 0;
  private state: PersonState = "idle";
  private expression: Expression = "smile";
  private framing: Framing;
  private shapes: Shapes = {};
  private blinkAt = 2;
  private blink = 0;
  private gaze = new THREE.Vector2();
  private gazeAt = 1;
  private pointer = new THREE.Vector2();
  private turn = new THREE.Vector2();
  private speech: { mouths: Mouth[]; starts: number[]; total: number; from: number; perUnit: number } | null = null;
  private level: (() => number) | null = null;
  private eyeHeight = 1.6;
  private disposed = false;
  private look = new THREE.Vector3(0, 1.5, 0);

  private readonly host: HTMLElement;

  constructor(
    host: HTMLElement,
    { base = "/characters", framing = "bust", backdrop = "studio", pixelRatio = 2 }: StageOptions = {},
  ) {
    this.host = host;
    this.base = base;
    this.framing = framing;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatio));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 0.95;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    host.appendChild(this.renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.42;
    this.addLights();
    this.setBackdrop(backdrop);

    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    this.timer.connect(document);
    this.renderer.setAnimationLoop(this.frame);
  }

  private addLights() {
    const key = new THREE.DirectionalLight("#fff5ea", 2.7);
    key.position.set(1.9, 2.75, 2);
    key.target.position.set(0, 1.45, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -0.9, right: 0.9, top: 0.9, bottom: -1.7, near: 0.5, far: 7 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.012;
    key.shadow.radius = 5;
    const fill = new THREE.DirectionalLight("#dfe8ff", 0.5);
    fill.position.set(-2.2, 1.7, 1.8);
    const rim = new THREE.DirectionalLight("#ffffff", 1.4);
    rim.position.set(-1.4, 2.6, -2.2);
    this.scene.add(key, key.target, fill, rim);
  }

  setBackdrop(backdrop: Backdrop) {
    if (this.scene.background instanceof THREE.Texture) this.scene.background.dispose();
    this.scene.background = backdrop === "none" ? null : gradient(...BACKDROPS[backdrop]);
  }
  setFraming(framing: Framing) {
    this.framing = framing;
    this.aim(false);
  }
  setExpression(expression: Expression) {
    this.expression = expression;
  }
  setState(state: PersonState) {
    if (this.state === state) return;
    this.state = state;
    if (state !== "speaking") this.hush();
    this.play(CLIP[state]);
  }
  /** Vị trí con trỏ trong khung, từ -1 đến 1. Mắt và đầu nhìn theo nhẹ. */
  lookToward(x: number, y: number) {
    this.pointer.set(THREE.MathUtils.clamp(x, -1, 1), THREE.MathUtils.clamp(y, -1, 1));
  }

  async load(id: string): Promise<void> {
    const token = ++this.token;
    const rig = /female/i.test(id) ? "female" : "male";
    if (!clipCache.has(rig)) {
      const pending = load(`${this.base}/anims-${rig}.glb`).then((g) => g.animations);
      pending.catch(() => clipCache.delete(rig));
      clipCache.set(rig, pending);
    }
    const [gltf, clips] = await Promise.all([load(`${this.base}/${id}.glb`), clipCache.get(rig)!]);
    if (token !== this.token || this.disposed) {
      disposeTree(gltf.scene);
      return;
    }
    this.clear();
    this.clips = clips;
    this.model = gltf.scene;
    this.prepare(gltf.scene);
    this.scene.add(gltf.scene);
    this.mixer = new THREE.AnimationMixer(gltf.scene);
    this.play(CLIP[this.state], 0);
    this.mixer.update(0.01);
    gltf.scene.updateMatrixWorld(true);
    this.dress();
    this.wetEyes();
    this.eyeHeight = this.eyes().y;
    this.aim(true);
  }

  private prepare(root: THREE.Object3D) {
    const hair: THREE.Mesh[] = [];
    root.updateMatrixWorld(true);
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    const extra: [THREE.Object3D, THREE.Mesh][] = [];
    root.traverse((node) => {
      const name = node.name.replace(/[\s_]+/g, "");
      if (name.endsWith("Bip01Head")) this.bones.head = node;
      if (name.endsWith("Bip01Neck")) this.bones.neck = node;
      if (name.endsWith("Bip01LEye")) this.bones.leftEye = node;
      if (name.endsWith("Bip01REye")) this.bones.rightEye = node;
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = false;
      mesh.castShadow = mesh.receiveShadow = true;
      if (mesh.morphTargetDictionary) this.faces.push(mesh);
      const material = mesh.material as THREE.MeshStandardMaterial;
      for (const map of [material.map, material.normalMap, material.roughnessMap]) if (map) map.anisotropy = anisotropy;
      if (/head/i.test(material.name)) {
        softenSkin(material);
        material.normalScale.setScalar(0.9);
        material.envMapIntensity = 0.9;
      } else if (/opacity/i.test(material.name)) {
        // Tóc: lõi sợi vẽ đặc để che đúng thứ tự, phần rìa vẽ trong suốt sau.
        material.roughness = 0.85;
        material.envMapIntensity = 0.3;
        flattenHair(material);
        // Tấm tóc đổ bóng lên nhau thành mảng cứng, nên tóc không nhận và không đổ bóng.
        mesh.castShadow = mesh.receiveShadow = false;
        material.transparent = false;
        material.alphaTest = 0.55;
        hair.push(mesh);
        const edge = mesh.clone() as THREE.Mesh;
        const soft = material.clone();
        soft.transparent = true;
        soft.alphaTest = 0.02;
        soft.depthWrite = false;
        flattenHair(soft);
        edge.material = soft;
        edge.renderOrder = 2;
        extra.push([mesh.parent!, edge]);
      } else material.envMapIntensity = 0.8;
    });
    const center = this.eyes().add(new THREE.Vector3(0, 0.02, -0.08));
    for (const mesh of hair) roundHair(mesh, center);
    for (const [parent, edge] of extra) {
      parent.add(edge);
      if (edge.morphTargetDictionary) this.faces.push(edge);
    }
  }

  /** Lớp ướt trên mắt: chỉ cộng ánh phản chiếu, nhờ vậy mắt có hồn. */
  private wetEyes() {
    const ray = new THREE.Raycaster();
    for (const bone of [this.bones.leftEye, this.bones.rightEye]) {
      if (!bone) continue;
      const center = bone.getWorldPosition(new THREE.Vector3());
      ray.set(new THREE.Vector3(center.x, center.y, center.z + 0.3), new THREE.Vector3(0, 0, -1));
      const hit = ray.intersectObjects(this.faces, false)[0];
      const radius = hit ? hit.point.distanceTo(center) : 0;
      if (radius < 0.006 || radius > 0.02) continue;
      const cornea = new THREE.Mesh(
        new THREE.SphereGeometry(radius + 0.0002, 32, 24),
        new THREE.MeshPhysicalMaterial({
          color: "#000000", roughness: 0.06, ior: 1.376, envMapIntensity: 1.6,
          transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        }),
      );
      cornea.renderOrder = 1;
      cornea.position.copy(center);
      this.scene.add(cornea);
      bone.attach(cornea);
    }
  }

  private play(name: string, fade = 0.45) {
    const clip = this.clips.find((c) => c.name === name);
    if (!clip || !this.mixer) return;
    const next = this.mixer.clipAction(clip);
    if (next === this.action) return;
    next.reset().setEffectiveWeight(1).play();
    if (this.action && fade) next.crossFadeFrom(this.action, fade, false);
    else this.action?.stop();
    this.action = next;
  }

  private eyes() {
    const at = new THREE.Vector3(0, 1.6, 0);
    const { leftEye, rightEye } = this.bones;
    if (leftEye && rightEye) at.copy(leftEye.getWorldPosition(new THREE.Vector3())).add(rightEye.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5);
    return at;
  }

  private aim(jump: boolean) {
    const eye = this.eyeHeight;
    const goal = this.goal(eye);
    if (!jump) return;
    this.look.set(0, goal.y, 0);
    this.camera.position.set(0, goal.y, goal.z);
    this.camera.lookAt(this.look);
  }
  /** Khung hẹp (điện thoại dọc) thì lùi ra để không cắt vai. */
  private goal(eye: number) {
    const narrow = Math.max(1, 0.8 / this.camera.aspect);
    if (this.framing === "face") return { y: eye - 0.03, z: 0.92 * narrow };
    if (this.framing === "bust") return { y: eye - 0.16, z: 1.62 * narrow };
    return { y: eye * 0.55, z: 4.7 * Math.max(1, 0.45 / this.camera.aspect) };
  }

  setWear(wear: { glasses?: boolean; headset?: boolean }) {
    this.wear = { ...this.wear, ...wear };
    this.dress();
  }
  /** Kính và tai nghe dựng theo khoảng cách hai mắt nên vừa với từng người. */
  private dress() {
    for (const item of this.wearing) {
      item.removeFromParent();
      disposeTree(item);
    }
    this.wearing = [];
    const { head, leftEye, rightEye } = this.bones;
    if (!head || !leftEye || !rightEye || !this.model) return;
    if (this.wear.glasses) this.wearing.push(this.glasses());
    if (this.wear.headset) this.wearing.push(this.headset());
    // Đặt theo toạ độ thế giới ở tư thế hiện tại rồi gắn vào xương đầu để đi theo.
    for (const item of this.wearing) {
      this.scene.add(item);
      item.traverse((x) => {
        x.castShadow = true;
      });
      head.attach(item);
    }
  }
  private headFrame() {
    const l = this.bones.leftEye!.getWorldPosition(new THREE.Vector3());
    const r = this.bones.rightEye!.getWorldPosition(new THREE.Vector3());
    const mid = l.clone().add(r).multiplyScalar(0.5);
    const right = l.clone().sub(r).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const front = new THREE.Vector3().crossVectors(right, up).normalize();
    up.crossVectors(front, right).normalize();
    const group = new THREE.Group();
    group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, front));
    group.position.copy(mid);
    return { group, half: l.distanceTo(r) / 2 };
  }
  private glasses() {
    const { group, half } = this.headFrame();
    const frame = new THREE.MeshPhysicalMaterial({ color: "#1c1a19", roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const lens = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.09, depthWrite: false });
    const w = half * 0.78;
    const h = half * 0.62;
    const z = 0.03;
    const outline = new THREE.CatmullRomCurve3(
      Array.from({ length: 28 }, (_, i) => {
        const a = (i / 28) * Math.PI * 2;
        const p = 2 / 2.9;
        return new THREE.Vector3(Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** p * w, Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** p * h, 0);
      }),
      true,
    );
    const rim = new THREE.TubeGeometry(outline, 72, 0.0013, 8, true);
    const glass = new THREE.ShapeGeometry(new THREE.Shape(outline.getPoints(60).map((p) => new THREE.Vector2(p.x, p.y))));
    for (const side of [-1, 1]) {
      const one = new THREE.Group();
      one.position.set(side * half * 1.04, -0.004, z);
      one.rotation.y = side * 0.1;
      const g = new THREE.Mesh(glass, lens);
      g.renderOrder = 3;
      one.add(new THREE.Mesh(rim, frame), g);
      const arm = new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * (half * 1.04 + w), 0.006, z - 0.003),
          new THREE.Vector3(side * (half + w + 0.012), 0.006, z - 0.03),
          new THREE.Vector3(side * (half + w + 0.014), 0.002, z - 0.09),
          new THREE.Vector3(side * (half + w + 0.01), -0.014, z - 0.125),
        ]),
        24, 0.0014, 6,
      );
      group.add(one, new THREE.Mesh(arm, frame));
    }
    const bridge = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(-(half * 1.04 - w), 0.004, z + 0.001),
        new THREE.Vector3(0, 0.0075, z + 0.004),
        new THREE.Vector3(half * 1.04 - w, 0.004, z + 0.001),
      ]),
      12, 0.0013, 8,
    );
    group.add(new THREE.Mesh(bridge, frame));
    return group;
  }
  private headset() {
    const { group, half } = this.headFrame();
    const shell = new THREE.MeshPhysicalMaterial({ color: "#23262d", roughness: 0.45, clearcoat: 0.35 });
    const pad = new THREE.MeshStandardMaterial({ color: "#101114", roughness: 0.95 });
    const side = half + 0.05;
    const center = new THREE.Vector3(0, -0.012, -0.07);
    const band = new THREE.CatmullRomCurve3(
      Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * Math.PI;
        return new THREE.Vector3(Math.cos(a) * side, Math.sin(a) * 0.145, 0).add(center);
      }),
    );
    const strip = new THREE.Mesh(new THREE.TubeGeometry(band, 48, 0.0052, 10), shell);
    group.add(strip);
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CapsuleGeometry(0.021, 0.014, 8, 24), shell);
      cup.scale.set(0.62, 1.25, 1.1);
      cup.position.set(s * (side + 0.004), center.y - 0.004, center.z);
      const soft = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0085, 12, 32), pad);
      soft.rotation.y = Math.PI / 2;
      soft.scale.set(1, 1.2, 1);
      soft.position.set(s * (side - 0.008), center.y - 0.004, center.z);
      group.add(cup, soft);
    }
    return group;
  }

  /**
   * Cử động miệng theo câu. `seconds` là độ dài thật của âm thanh nếu biết,
   * không thì ước theo tốc độ đọc rồi chỉnh lại bằng `syncTo`.
   */
  speak(text: string, { seconds, rate = 1 }: { seconds?: number; rate?: number } = {}) {
    const mouths = visemesOf(text);
    const starts: number[] = [];
    let total = 0;
    for (const m of mouths) {
      starts.push(total);
      total += m.span;
    }
    this.speech = { mouths, starts, total, from: performance.now(), perUnit: seconds && total ? seconds / total : 0.078 / rate };
    this.setState("speaking");
  }
  /** Giọng đọc vừa tới chữ thứ `at`: dời khẩu hình cho khớp. */
  syncTo(at: number) {
    const s = this.speech;
    if (!s) return;
    const i = s.mouths.findIndex((m) => m.at >= at);
    if (i >= 0) s.from = performance.now() - s.starts[i] * s.perUnit * 1000;
  }
  /** Độ to của âm thanh (0 đến 1), để miệng khép khi ngắt giọng. */
  setLevel(level: (() => number) | null) {
    this.level = level;
  }
  hush() {
    this.speech = null;
    this.level = null;
  }

  private mouthNow(): Shapes {
    const s = this.speech;
    if (!s || !s.mouths.length) return {};
    const t = (performance.now() - s.from) / 1000 / s.perUnit;
    if (t >= s.total) return {};
    let i = 0;
    while (i + 1 < s.starts.length && s.starts[i + 1] <= t) i++;
    const out: Shapes = {};
    const open = this.level ? THREE.MathUtils.clamp(this.level() * 1.6, 0, 1) : 1;
    const put = (v: Viseme, weight: number) => {
      if (v !== "Sil") out[v] = Math.max(out[v] || 0, weight * open);
    };
    // Âm sau lấn vào âm trước, giống cách miệng chuẩn bị cho âm kế tiếp.
    const part = (t - s.starts[i]) / s.mouths[i].span;
    put(s.mouths[i].viseme, 0.74 * (1 - Math.max(0, part - 0.55)));
    if (s.mouths[i + 1]) put(s.mouths[i + 1].viseme, 0.64 * Math.max(0, part - 0.45));
    return out;
  }

  private readonly frame = (now?: number) => {
    this.timer.update(now);
    const dt = Math.min(this.timer.getDelta(), 0.1);
    const time = this.timer.getElapsed();
    this.mixer?.update(this.still ? 0 : dt);
    this.animateFace(dt, time);
    this.turnHead(dt);
    const goal = this.goal(this.eyeHeight);
    this.look.y = damp(this.look.y, goal.y, 5, dt);
    this.camera.position.y = this.look.y;
    this.camera.position.z = damp(this.camera.position.z, goal.z, 5, dt);
    this.camera.lookAt(this.look);
    this.renderer.render(this.scene, this.camera);
  };

  private animateFace(dt: number, time: number) {
    if (!this.faces.length) return;
    if (time > this.blinkAt) {
      this.blink = 1;
      // Thỉnh thoảng chớp đôi, như người thật.
      this.blinkAt = time + (Math.random() < 0.15 ? 0.28 : 2 + Math.random() * 3.5);
    }
    this.blink = Math.max(0, this.blink - dt * 6.5);
    const lid = Math.sin(Math.min(1, this.blink) * Math.PI) ** 0.7 || 0;
    if (time > this.gazeAt) {
      this.gazeAt = time + 0.6 + Math.random() * 2.2;
      const wander = this.state === "thinking" ? 1 : 0.16;
      this.gaze.set((Math.random() - 0.5) * wander, (Math.random() - 0.35) * wander);
    }
    const goal: Shapes = {};
    const add = (shapes: Shapes, scale = 1) => {
      for (const [k, v] of Object.entries(shapes)) goal[k] = (goal[k] || 0) + v * scale;
    };
    const mouth = this.mouthNow();
    const talking = Object.keys(mouth).length > 0;
    add(EXPRESSIONS[this.expression], talking ? 0.55 : 1);
    add(STATE_SHAPES[this.state]);
    if (talking) goal.BrowInnerUp = (goal.BrowInnerUp || 0) + 0.12 * Math.max(0, Math.sin(time * 1.7) * Math.sin(time * 0.63));
    const x = this.gaze.x + this.pointer.x * 0.35;
    const y = this.gaze.y + this.pointer.y * 0.25;
    add({
      EyeLookOutLeft: Math.max(0, x), EyeLookInRight: Math.max(0, x),
      EyeLookInLeft: Math.max(0, -x), EyeLookOutRight: Math.max(0, -x),
      EyeLookUpLeft: Math.max(0, y), EyeLookUpRight: Math.max(0, y),
      EyeLookDownLeft: Math.max(0, -y), EyeLookDownRight: Math.max(0, -y),
    });
    add(mouth);
    for (const key of new Set([...Object.keys(this.shapes), ...Object.keys(goal)])) {
      const speed = key in mouth || key.length <= 3 ? 22 : key.startsWith("EyeLook") ? 26 : 6;
      this.shapes[key] = damp(this.shapes[key] || 0, goal[key] || 0, speed, dt);
    }
    for (const face of this.faces) {
      const dictionary = face.morphTargetDictionary!;
      const values = face.morphTargetInfluences!;
      for (const [name, index] of Object.entries(dictionary)) {
        const key = name.replace(/^(AA_VI|AK|AU|HB)_\d+_/, "");
        values[index] = key === "EyeBlinkLeft" || key === "EyeBlinkRight" ? Math.max(lid, this.shapes[key] || 0) : this.shapes[key] || 0;
      }
    }
  }

  private turnHead(dt: number) {
    const { head } = this.bones;
    if (!head || !this.model) return;
    const thinking = this.state === "thinking" ? 0.12 : 0;
    this.turn.x = damp(this.turn.x, this.pointer.x * 0.2 + thinking, 3, dt);
    this.turn.y = damp(this.turn.y, this.pointer.y * -0.1 - thinking * 0.5, 3, dt);
    // Xoay quanh trục thế giới rồi đổi về trục của xương cổ, vì xương Biped không theo trục đứng.
    const parent = head.parent!.getWorldQuaternion(new THREE.Quaternion());
    const world = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.turn.y, this.turn.x, 0));
    head.quaternion.premultiply(parent.clone().invert().multiply(world).multiply(parent));
  }

  /** Ảnh vuông chân dung theo khung mặt hiện tại. */
  async snapshot(size = 512): Promise<Blob> {
    const canvas = this.renderer.domElement;
    const ratio = this.renderer.getPixelRatio();
    const camera = this.camera.clone();
    camera.aspect = 1;
    camera.position.set(0, this.eyeHeight - 0.05, 1.02);
    camera.lookAt(0, this.eyeHeight - 0.05, 0);
    camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size, size, false);
    this.renderer.render(this.scene, camera);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/webp", 0.92));
    this.renderer.setPixelRatio(ratio);
    this.fit();
    if (!blob) throw new Error("Không chụp được ảnh.");
    return blob;
  }

  private fit() {
    const { clientWidth: w, clientHeight: h } = this.host;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private clear() {
    this.mixer?.stopAllAction();
    this.mixer = null;
    this.action = null;
    this.faces = [];
    this.bones = {};
    this.wearing = [];
    this.shapes = {};
    if (!this.model) return;
    this.scene.remove(this.model);
    disposeTree(this.model);
    this.model = null;
  }
  dispose() {
    this.disposed = true;
    this.token++;
    this.renderer.setAnimationLoop(null);
    this.resize.disconnect();
    this.timer.dispose();
    this.clear();
    this.setBackdrop("none");
    this.env.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}

function disposeTree(root: THREE.Object3D) {
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of [mesh.material].flat() as THREE.MeshStandardMaterial[]) {
      for (const map of [material.map, material.normalMap, material.roughnessMap, material.metalnessMap]) map?.dispose();
      material.dispose();
    }
  });
}
