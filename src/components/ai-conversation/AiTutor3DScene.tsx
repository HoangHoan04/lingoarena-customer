"use client";

import type { AiStatusState } from "@/types/ai-conversation";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type AnimeCharacterId =
  | "yuki-sarah"
  | "kaito-david"
  | "hana-emma"
  | "ren-james";

interface AiTutor3DSceneProps {
  characterId: AnimeCharacterId | string;
  status: AiStatusState;
  className?: string;
  cameraDistance?: number;
  interactivePointer?: boolean;
}

export default function AiTutor3DScene({
  characterId = "yuki-sarah",
  status = "idle",
  className = "",
  cameraDistance = 2.4,
  interactivePointer = true,
}: AiTutor3DSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ status, characterId });
  const mouseRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    stateRef.current = { status, characterId };
  }, [status, characterId]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 400;
    let height = container.clientHeight || 500;

    // 1. Scene & Camera Setup (Video Call Bust Portrait)
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.18, cameraDistance);

    // 2. Renderer with High-End Tone Mapping & Anti-aliasing
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    container.appendChild(renderer.domElement);

    // 3. Cinematic Studio 3-Point Lighting
    const ambientLight = new THREE.AmbientLight(0xf1f5f9, 1.4);
    scene.add(ambientLight);

    // Warm Key Light (Front-Right, illuminating facial features)
    const keyLight = new THREE.DirectionalLight(0xffedd5, 2.6);
    keyLight.position.set(2.2, 3.2, 3.0);
    scene.add(keyLight);

    // Soft Cool Fill Light (Front-Left, softening facial shadows)
    const fillLight = new THREE.DirectionalLight(0xc7d2fe, 1.6);
    fillLight.position.set(-2.5, 1.8, 2.2);
    scene.add(fillLight);

    // Bright Rim / Hair Light (Back-Top, halo outline around head and shoulders)
    const rimLight = new THREE.DirectionalLight(0x60a5fa, 3.2);
    rimLight.position.set(0, 3.5, -2.5);
    scene.add(rimLight);

    // Subtle Under-Chin Bounce Light
    const bounceLight = new THREE.DirectionalLight(0xfff1f2, 0.8);
    bounceLight.position.set(0, -2, 1.5);
    scene.add(bounceLight);

    // 4. Character Master Hierarchy
    const masterRig = new THREE.Group();
    masterRig.position.set(0, -0.38, 0);
    scene.add(masterRig);

    // =========================================================================
    // COLOR & ARCHETYPE THEMES (100% Professional Human Tutors)
    // =========================================================================
    const getThemeConfig = (type: string) => {
      switch (type) {
        case "kaito-david":
          return {
            skin: 0xf5cca0,
            hair: 0x1e293b, // Jet black textured short hair
            eyes: 0x0284c7, // Slate blue eyes
            blush: 0xf43f5e,
            blazer: 0x1e3a8a, // Navy professional blazer
            lapel: 0x172554,
            shirt: 0xffffff,
            tie: 0x38bdf8, // Cyan accent tie
            lips: 0xd9777f,
            hairStyle: "male-short",
            glasses: false,
            necklace: false,
          };
        case "hana-emma":
          return {
            skin: 0xffe4cf,
            hair: 0xd97706, // Honey golden blonde hair
            eyes: 0x059669, // Emerald green eyes
            blush: 0xfb7185,
            blazer: 0xe11d48, // Rose coral knit jacket
            lapel: 0xbe123c,
            shirt: 0xffffff,
            tie: 0xf472b6,
            lips: 0xe11d48,
            hairStyle: "female-ponytail",
            glasses: false,
            necklace: true,
          };
        case "ren-james":
          return {
            skin: 0xf8d7b8,
            hair: 0x475569, // Refined slate grey scholar hair
            eyes: 0x78350f, // Warm amber hazel eyes
            blush: 0xfb7185,
            blazer: 0x334155, // Charcoal tweed blazer
            lapel: 0x1e293b,
            shirt: 0xf1f5f9,
            tie: 0xb45309, // Dark amber tie
            lips: 0xc97a7e,
            hairStyle: "male-sidepart",
            glasses: true,
            necklace: false,
          };
        case "yuki-sarah":
        default:
          return {
            skin: 0xffe2cb,
            hair: 0x3b1d11, // Dark chestnut silky bob
            eyes: 0x4338ca, // Deep royal indigo eyes
            blush: 0xf43f5e,
            blazer: 0x2563eb, // Vibrant royal blue blazer
            lapel: 0x1d4ed8,
            shirt: 0xffffff,
            tie: 0x06b6d4,
            lips: 0xdb2777, // Rosy feminine lips
            hairStyle: "female-bob",
            glasses: false,
            necklace: true,
          };
      }
    };

    const cfg = getThemeConfig(characterId);

    // =========================================================================
    // MATERIALS (PBR Subsurface Simulation)
    // =========================================================================
    const skinMat = new THREE.MeshStandardMaterial({
      color: cfg.skin,
      roughness: 0.62,
      metalness: 0.04,
    });

    const hairMat = new THREE.MeshStandardMaterial({
      color: cfg.hair,
      roughness: 0.55,
      metalness: 0.08,
    });

    const blazerMat = new THREE.MeshStandardMaterial({
      color: cfg.blazer,
      roughness: 0.72,
      metalness: 0.06,
    });

    const lapelMat = new THREE.MeshStandardMaterial({
      color: cfg.lapel,
      roughness: 0.68,
      metalness: 0.08,
    });

    const shirtMat = new THREE.MeshStandardMaterial({
      color: cfg.shirt,
      roughness: 0.5,
      metalness: 0.02,
    });

    const tieMat = new THREE.MeshStandardMaterial({
      color: cfg.tie,
      roughness: 0.45,
      metalness: 0.12,
    });

    const lipMat = new THREE.MeshStandardMaterial({
      color: cfg.lips,
      roughness: 0.38,
      metalness: 0.05,
    });

    const eyeWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.15,
      metalness: 0.05,
    });

    const irisMat = new THREE.MeshStandardMaterial({
      color: cfg.eyes,
      roughness: 0.25,
      metalness: 0.1,
    });

    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const corneaHighlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const teethMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.05,
    });

    const mouthInsideMat = new THREE.MeshBasicMaterial({ color: 0x4c0519 });

    const blushMat = new THREE.MeshBasicMaterial({
      color: cfg.blush,
      transparent: true,
      opacity: 0.28,
    });

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.25,
    });

    // =========================================================================
    // RIG STRUCTURE (Spine -> Torso -> Neck -> Head)
    // =========================================================================
    const spineRig = new THREE.Group();
    masterRig.add(spineRig);

    // 1. TORSO & PROFESSIONAL ATTIRE (Smooth Shoulders & Chest)
    const torsoRig = new THREE.Group();
    torsoRig.position.set(0, 0.08, 0);
    spineRig.add(torsoRig);

    // Main Torso Silhouette (Upper chest & shoulders)
    const torsoGeo = new THREE.CylinderGeometry(0.44, 0.48, 0.52, 32);
    torsoGeo.scale(1.22, 1.0, 0.76);
    const torsoMesh = new THREE.Mesh(torsoGeo, blazerMat);
    torsoMesh.position.set(0, 0, 0);
    torsoRig.add(torsoMesh);

    // Contoured Shoulder Caps (Seamless organic shoulder curve)
    const shoulderGeo = new THREE.SphereGeometry(0.18, 24, 24);
    shoulderGeo.scale(1.15, 0.88, 1.05);

    const leftShoulder = new THREE.Mesh(shoulderGeo, blazerMat);
    leftShoulder.position.set(-0.52, 0.12, 0);
    torsoRig.add(leftShoulder);

    const rightShoulder = new THREE.Mesh(shoulderGeo, blazerMat);
    rightShoulder.position.set(0.52, 0.12, 0);
    torsoRig.add(rightShoulder);

    // Upper Arm Stubs (Framing portrait naturally)
    const armGeo = new THREE.CylinderGeometry(0.15, 0.13, 0.46, 24);
    const leftArm = new THREE.Mesh(armGeo, blazerMat);
    leftArm.position.set(-0.54, -0.12, 0);
    leftArm.rotation.z = 0.12;
    torsoRig.add(leftArm);

    const rightArm = new THREE.Mesh(armGeo, blazerMat);
    rightArm.position.set(0.54, -0.12, 0);
    rightArm.rotation.z = -0.12;
    torsoRig.add(rightArm);

    // Inner Shirt V-Neck / Collar
    const innerShirtGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.38, 24);
    innerShirtGeo.scale(1.0, 1.0, 0.5);
    const innerShirt = new THREE.Mesh(innerShirtGeo, shirtMat);
    innerShirt.position.set(0, 0.14, 0.18);
    torsoRig.add(innerShirt);

    // Blazer Lapels (Ve áo vest uốn lượn tự nhiên)
    const lapelGeo = new THREE.BoxGeometry(0.095, 0.38, 0.04);
    const leftLapel = new THREE.Mesh(lapelGeo, lapelMat);
    leftLapel.position.set(-0.16, 0.08, 0.22);
    leftLapel.rotation.z = -0.22;
    leftLapel.rotation.y = 0.15;
    torsoRig.add(leftLapel);

    const rightLapel = new THREE.Mesh(lapelGeo, lapelMat);
    rightLapel.position.set(0.16, 0.08, 0.22);
    rightLapel.rotation.z = 0.22;
    rightLapel.rotation.y = -0.15;
    torsoRig.add(rightLapel);

    // Formal Tie or Gold Necklace
    if (cfg.necklace) {
      const chainGeo = new THREE.TorusGeometry(0.13, 0.007, 8, 24, Math.PI);
      const chain = new THREE.Mesh(chainGeo, goldMat);
      chain.position.set(0, 0.18, 0.19);
      chain.rotation.x = Math.PI / 2 + 0.3;
      torsoRig.add(chain);

      const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), goldMat);
      pendant.position.set(0, 0.06, 0.22);
      torsoRig.add(pendant);
    } else {
      const tieGeo = new THREE.BoxGeometry(0.065, 0.32, 0.024);
      const tie = new THREE.Mesh(tieGeo, tieMat);
      tie.position.set(0, 0.05, 0.21);
      torsoRig.add(tie);

      const tieKnot = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.06, 16), tieMat);
      tieKnot.position.set(0, 0.21, 0.21);
      tieKnot.rotation.z = Math.PI;
      torsoRig.add(tieKnot);
    }

    // 2. NECK (Smooth Tapered Transition)
    const neckRig = new THREE.Group();
    neckRig.position.set(0, 0.38, 0.02);
    spineRig.add(neckRig);

    const neckGeo = new THREE.CylinderGeometry(0.14, 0.175, 0.24, 28);
    neckGeo.scale(1.0, 1.0, 0.9);
    const neckMesh = new THREE.Mesh(neckGeo, skinMat);
    neckMesh.position.set(0, 0.02, -0.01);
    neckRig.add(neckMesh);

    // 3. HEAD & CRANIUM (Smooth Human Egg-Shaped Cranium)
    const headRig = new THREE.Group();
    headRig.position.set(0, 0.24, 0.02);
    neckRig.add(headRig);

    // Sculpted Head Base
    const headGeo = new THREE.SphereGeometry(0.35, 36, 36);
    headGeo.scale(1.0, 1.22, 1.08);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.position.set(0, 0.15, 0);
    headRig.add(headMesh);

    // Jawline & Rounded Chin (Contoured seamlessly)
    const jawGeo = new THREE.SphereGeometry(0.22, 28, 28);
    jawGeo.scale(1.05, 0.85, 1.12);
    const jawMesh = new THREE.Mesh(jawGeo, skinMat);
    jawMesh.position.set(0, -0.08, 0.14);
    headRig.add(jawMesh);

    const chinGeo = new THREE.SphereGeometry(0.11, 20, 20);
    chinGeo.scale(1.1, 0.82, 1.05);
    const chinMesh = new THREE.Mesh(chinGeo, skinMat);
    chinMesh.position.set(0, -0.19, 0.26);
    headRig.add(chinMesh);

    // Rosy Cheeks (Gentle Subsurface Radiance)
    const cheekGeo = new THREE.SphereGeometry(0.09, 16, 16);
    cheekGeo.scale(1.1, 0.55, 0.35);

    const leftCheek = new THREE.Mesh(cheekGeo, blushMat);
    leftCheek.position.set(-0.21, 0.08, 0.32);
    leftCheek.rotation.y = -0.35;
    headRig.add(leftCheek);

    const rightCheek = new THREE.Mesh(cheekGeo, blushMat);
    rightCheek.position.set(0.21, 0.08, 0.32);
    rightCheek.rotation.y = 0.35;
    headRig.add(rightCheek);

    // 4. EARS (Organic Curved Helix & Lobe)
    const createHumanEar = (isLeft: boolean) => {
      const earGroup = new THREE.Group();
      const earBaseGeo = new THREE.SphereGeometry(0.082, 18, 18);
      earBaseGeo.scale(0.3, 1.15, 0.75);
      const earBase = new THREE.Mesh(earBaseGeo, skinMat);
      earGroup.add(earBase);

      const earHelixGeo = new THREE.TorusGeometry(0.06, 0.014, 12, 24, Math.PI * 1.4);
      const earHelix = new THREE.Mesh(earHelixGeo, skinMat);
      earHelix.rotation.z = isLeft ? -0.8 : 0.8;
      earGroup.add(earHelix);

      earGroup.position.set(isLeft ? -0.345 : 0.345, 0.14, -0.02);
      earGroup.rotation.y = isLeft ? 0.22 : -0.22;
      earGroup.rotation.z = isLeft ? -0.08 : 0.08;
      return earGroup;
    };
    headRig.add(createHumanEar(true));
    headRig.add(createHumanEar(false));

    // 5. HUMAN NOSE (Sleek Bridge, Rounded Apex, Soft Wings)
    const noseRig = new THREE.Group();
    noseRig.position.set(0, 0.09, 0.37);
    headRig.add(noseRig);

    // Bridge
    const bridgeGeo = new THREE.CylinderGeometry(0.022, 0.034, 0.16, 16);
    const bridge = new THREE.Mesh(bridgeGeo, skinMat);
    bridge.position.set(0, 0.03, 0.015);
    bridge.rotation.x = -0.22;
    noseRig.add(bridge);

    // Apex / Tip
    const apexGeo = new THREE.SphereGeometry(0.034, 18, 18);
    apexGeo.scale(1.0, 0.9, 1.05);
    const apex = new THREE.Mesh(apexGeo, skinMat);
    apex.position.set(0, -0.045, 0.045);
    noseRig.add(apex);

    // Wings
    const alarGeo = new THREE.SphereGeometry(0.024, 14, 14);
    alarGeo.scale(0.85, 0.75, 0.85);

    const leftAlar = new THREE.Mesh(alarGeo, skinMat);
    leftAlar.position.set(-0.036, -0.052, 0.03);
    noseRig.add(leftAlar);

    const rightAlar = new THREE.Mesh(alarGeo, skinMat);
    rightAlar.position.set(0.036, -0.052, 0.03);
    noseRig.add(rightAlar);

    // 6. HUMAN EYES (Orbital Cavity, Sclera, Iris, Pupil, Highlights, Eyelids)
    const eyeSpacing = 0.138;
    const eyeY = 0.185;
    const eyeZ = 0.355;

    // Eyeballs Group (allows subtle gaze rotation)
    const gazeRig = new THREE.Group();
    headRig.add(gazeRig);

    const createHumanEye = (isLeft: boolean) => {
      const eyeGroup = new THREE.Group();
      const xPos = isLeft ? -eyeSpacing : eyeSpacing;
      eyeGroup.position.set(xPos, eyeY, eyeZ);

      // Eyeball Sclera
      const scleraGeo = new THREE.SphereGeometry(0.062, 24, 24);
      scleraGeo.scale(1.06, 0.98, 0.85);
      const sclera = new THREE.Mesh(scleraGeo, eyeWhiteMat);
      eyeGroup.add(sclera);

      // Colored Iris
      const irisGeo = new THREE.SphereGeometry(0.034, 20, 20);
      irisGeo.scale(1.0, 1.0, 0.2);
      const iris = new THREE.Mesh(irisGeo, irisMat);
      iris.position.set(0, 0, 0.046);
      eyeGroup.add(iris);

      // Deep Black Pupil
      const pupilGeo = new THREE.SphereGeometry(0.018, 16, 16);
      pupilGeo.scale(1.0, 1.0, 0.15);
      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.position.set(0, 0, 0.052);
      eyeGroup.add(pupil);

      // Double Catchlight Highlights (Gives lifelike soul to the eyes)
      const catchlight1 = new THREE.Mesh(
        new THREE.SphereGeometry(0.0075, 10, 10),
        corneaHighlightMat
      );
      catchlight1.position.set(0.012, 0.012, 0.058);
      eyeGroup.add(catchlight1);

      const catchlight2 = new THREE.Mesh(
        new THREE.SphereGeometry(0.004, 8, 8),
        corneaHighlightMat
      );
      catchlight2.position.set(-0.01, -0.008, 0.058);
      eyeGroup.add(catchlight2);

      return eyeGroup;
    };

    const leftEye = createHumanEye(true);
    const rightEye = createHumanEye(false);
    gazeRig.add(leftEye);
    gazeRig.add(rightEye);

    // Eyelids (Blink Animation Group)
    const eyelidGeo = new THREE.SphereGeometry(0.066, 20, 20, 0, Math.PI * 2, 0, Math.PI * 0.5);
    eyelidGeo.scale(1.1, 1.05, 0.95);

    const leftUpperLid = new THREE.Mesh(eyelidGeo, skinMat);
    leftUpperLid.position.set(-eyeSpacing, eyeY + 0.01, eyeZ + 0.004);
    leftUpperLid.rotation.x = Math.PI * 0.06;
    headRig.add(leftUpperLid);

    const rightUpperLid = new THREE.Mesh(eyelidGeo, skinMat);
    rightUpperLid.position.set(eyeSpacing, eyeY + 0.01, eyeZ + 0.004);
    rightUpperLid.rotation.x = Math.PI * 0.06;
    headRig.add(rightUpperLid);

    // Eyebrows (Arched Natural Contour)
    const browGeo = new THREE.BoxGeometry(0.092, 0.018, 0.022);
    const leftBrow = new THREE.Mesh(browGeo, hairMat);
    leftBrow.position.set(-eyeSpacing, eyeY + 0.078, eyeZ + 0.015);
    leftBrow.rotation.z = 0.12;
    headRig.add(leftBrow);

    const rightBrow = new THREE.Mesh(browGeo, hairMat);
    rightBrow.position.set(eyeSpacing, eyeY + 0.078, eyeZ + 0.015);
    rightBrow.rotation.z = -0.12;
    headRig.add(rightBrow);

    // 7. EXPRESSIVE MOUTH & VISUAL TALKING RIG
    const mouthRig = new THREE.Group();
    mouthRig.position.set(0, -0.072, 0.375);
    headRig.add(mouthRig);

    // Inner Oral Cavity
    const oralCavityGeo = new THREE.SphereGeometry(0.045, 16, 16);
    oralCavityGeo.scale(1.2, 0.35, 0.45);
    const oralCavity = new THREE.Mesh(oralCavityGeo, mouthInsideMat);
    mouthRig.add(oralCavity);

    // Pearly White Upper Teeth Line
    const teethGeo = new THREE.BoxGeometry(0.072, 0.014, 0.018);
    const teeth = new THREE.Mesh(teethGeo, teethMat);
    teeth.position.set(0, 0.012, 0.01);
    mouthRig.add(teeth);

    // Sculpted Upper Lip with Cupid's Bow
    const upperLipGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.088, 16);
    upperLipGeo.rotateZ(Math.PI / 2);
    const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
    upperLip.position.set(0, 0.014, 0.022);
    mouthRig.add(upperLip);

    // Plump Lower Lip
    const lowerLipGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.082, 16);
    lowerLipGeo.rotateZ(Math.PI / 2);
    const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
    lowerLip.position.set(0, -0.016, 0.022);
    mouthRig.add(lowerLip);

    // 8. 3D VOLUMETRIC SCULPTED HAIR (Cohesive, Organic & Layered)
    const hairRig = new THREE.Group();
    headRig.add(hairRig);

    // Base Cranium Cap
    const craniumCapGeo = new THREE.SphereGeometry(0.365, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.58);
    const craniumCap = new THREE.Mesh(craniumCapGeo, hairMat);
    craniumCap.position.set(0, 0.16, -0.01);
    hairRig.add(craniumCap);

    // Full Back & Occipital Hair Volume
    const backHairGeo = new THREE.SphereGeometry(0.375, 28, 28, 0, Math.PI, 0, Math.PI);
    backHairGeo.scale(1.02, 1.1, 1.05);
    const backHair = new THREE.Mesh(backHairGeo, hairMat);
    backHair.position.set(0, 0.12, -0.06);
    hairRig.add(backHair);

    if (cfg.hairStyle === "female-bob") {
      // Sleek modern bob with soft face-framing curls
      const fringeGeo = new THREE.SphereGeometry(0.24, 20, 20, 0, Math.PI, 0, Math.PI * 0.45);
      fringeGeo.scale(1.15, 0.5, 0.5);
      const fringe = new THREE.Mesh(fringeGeo, hairMat);
      fringe.position.set(0, 0.34, 0.24);
      fringe.rotation.x = -0.32;
      hairRig.add(fringe);

      // Left & Right Flared Bob Curtains
      const leftBobGeo = new THREE.CylinderGeometry(0.12, 0.08, 0.44, 20);
      const leftBob = new THREE.Mesh(leftBobGeo, hairMat);
      leftBob.position.set(-0.32, 0.06, 0.06);
      leftBob.rotation.z = -0.16;
      leftBob.rotation.x = 0.08;
      hairRig.add(leftBob);

      const rightBob = new THREE.Mesh(leftBobGeo, hairMat);
      rightBob.position.set(0.32, 0.06, 0.06);
      rightBob.rotation.z = 0.16;
      rightBob.rotation.x = 0.08;
      hairRig.add(rightBob);
    } else if (cfg.hairStyle === "female-ponytail") {
      // Swept back volume into a high animated ponytail
      const crownVolume = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 20, 20),
        hairMat
      );
      crownVolume.position.set(0, 0.28, -0.18);
      hairRig.add(crownVolume);

      // Ponytail Swag
      const tailGeo = new THREE.CylinderGeometry(0.10, 0.04, 0.55, 20);
      const ponytail = new THREE.Mesh(tailGeo, hairMat);
      ponytail.position.set(0, 0.18, -0.38);
      ponytail.rotation.x = -0.78;
      hairRig.add(ponytail);

      const tieBand = new THREE.Mesh(
        new THREE.TorusGeometry(0.085, 0.02, 10, 20),
        goldMat
      );
      tieBand.position.set(0, 0.32, -0.30);
      tieBand.rotation.x = Math.PI / 3;
      hairRig.add(tieBand);

      // Soft wispy bangs
      const fringe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.015, 0.32, 12),
        hairMat
      );
      fringe.position.set(-0.24, 0.16, 0.22);
      fringe.rotation.z = -0.28;
      hairRig.add(fringe);

      const fringeR = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.015, 0.32, 12),
        hairMat
      );
      fringeR.position.set(0.24, 0.16, 0.22);
      fringeR.rotation.z = 0.28;
      hairRig.add(fringeR);
    } else if (cfg.hairStyle === "male-short") {
      // Modern textured taper fade
      const topHairGeo = new THREE.SphereGeometry(0.35, 24, 24);
      topHairGeo.scale(0.92, 0.52, 1.02);
      const topHair = new THREE.Mesh(topHairGeo, hairMat);
      topHair.position.set(0, 0.36, 0.04);
      hairRig.add(topHair);

      const fringeGeo = new THREE.CylinderGeometry(0.08, 0.06, 0.30, 16);
      const fringe = new THREE.Mesh(fringeGeo, hairMat);
      fringe.position.set(0, 0.36, 0.26);
      fringe.rotation.z = Math.PI / 2;
      fringe.rotation.x = 0.2;
      hairRig.add(fringe);
    } else {
      // Male Scholar Side-Part
      const partGeo = new THREE.SphereGeometry(0.36, 24, 24);
      partGeo.scale(0.96, 0.55, 1.0);
      const topHair = new THREE.Mesh(partGeo, hairMat);
      topHair.position.set(0.04, 0.35, 0.02);
      topHair.rotation.z = 0.12;
      hairRig.add(topHair);

      const sideLock = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.03, 0.26, 14),
        hairMat
      );
      sideLock.position.set(-0.30, 0.18, 0.12);
      sideLock.rotation.z = -0.2;
      hairRig.add(sideLock);
    }

    // 9. ACCESSORIES (Glasses for scholar personas)
    if (cfg.glasses) {
      const glassesRig = new THREE.Group();
      glassesRig.position.set(0, eyeY, eyeZ + 0.05);
      headRig.add(glassesRig);

      const frameGeo = new THREE.TorusGeometry(0.058, 0.007, 8, 24);
      const frameMat = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        metalness: 0.9,
        roughness: 0.2,
      });

      const leftFrame = new THREE.Mesh(frameGeo, frameMat);
      leftFrame.position.set(-eyeSpacing, 0, 0);
      glassesRig.add(leftFrame);

      const rightFrame = new THREE.Mesh(frameGeo, frameMat);
      rightFrame.position.set(eyeSpacing, 0, 0);
      glassesRig.add(rightFrame);

      const bridgeMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.006, 0.006, eyeSpacing * 0.9, 8),
        frameMat
      );
      bridgeMesh.rotation.z = Math.PI / 2;
      bridgeMesh.position.set(0, 0.015, 0);
      glassesRig.add(bridgeMesh);
    }

    // =========================================================================
    // INTERACTION & ANIMATION ENGINE
    // =========================================================================
    const handlePointerMove = (e: MouseEvent) => {
      if (!interactivePointer) return;
      const rect = container.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const normY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseRef.current = {
        x: Math.max(-1, Math.min(1, normX)),
        y: Math.max(-1, Math.min(1, normY)),
      };
    };

    window.addEventListener("mousemove", handlePointerMove, { passive: true });

    let animationFrameId: number;
    let clock = new THREE.Clock();
    let nextBlinkTime = 2.0;
    let blinkProgress = 0;
    let isBlinking = false;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      const currentStatus = stateRef.current.status;
      const targetMouse = mouseRef.current;

      // 1. Natural Breathing Cycle (Spine & Chest)
      const breath = Math.sin(elapsedTime * 2.2) * 0.015;
      torsoRig.position.y = 0.08 + breath;
      torsoRig.rotation.x = breath * 0.25;

      // 2. Head Gaze & Micro-movement Tracking (Smooth Slerp)
      const targetHeadRotY = targetMouse.x * 0.22;
      const targetHeadRotX = -targetMouse.y * 0.16 + breath * 0.5;

      headRig.rotation.y = THREE.MathUtils.lerp(headRig.rotation.y, targetHeadRotY, 0.06);
      headRig.rotation.x = THREE.MathUtils.lerp(headRig.rotation.x, targetHeadRotX, 0.06);

      // Eye gaze tracks slightly ahead of head rotation
      gazeRig.rotation.y = THREE.MathUtils.lerp(gazeRig.rotation.y, targetMouse.x * 0.15, 0.1);
      gazeRig.rotation.x = THREE.MathUtils.lerp(gazeRig.rotation.x, -targetMouse.y * 0.12, 0.1);

      // 3. Periodic Natural Blinking (Smooth Eyelid Morph)
      if (elapsedTime > nextBlinkTime && !isBlinking) {
        isBlinking = true;
        blinkProgress = 0;
      }

      if (isBlinking) {
        blinkProgress += 0.18;
        const blinkAmount = Math.sin(blinkProgress * Math.PI);

        leftUpperLid.scale.y = 1.05 + blinkAmount * 1.8;
        rightUpperLid.scale.y = 1.05 + blinkAmount * 1.8;
        leftUpperLid.position.y = eyeY + 0.01 - blinkAmount * 0.024;
        rightUpperLid.position.y = eyeY + 0.01 - blinkAmount * 0.024;

        if (blinkProgress >= 1.0) {
          isBlinking = false;
          leftUpperLid.scale.y = 1.05;
          rightUpperLid.scale.y = 1.05;
          leftUpperLid.position.y = eyeY + 0.01;
          rightUpperLid.position.y = eyeY + 0.01;
          nextBlinkTime = elapsedTime + 3.0 + Math.random() * 3.5;
        }
      }

      // 4. State-Driven Behaviors: Speaking, Listening, Thinking, Idle
      if (currentStatus === "speaking") {
        // Natural speech mouth opening (Lip-Sync viseme simulation)
        const mouthOpen = (Math.sin(elapsedTime * 14) * 0.5 + 0.5) *
          (Math.sin(elapsedTime * 6.5) * 0.4 + 0.6);

        oralCavity.scale.y = 0.35 + mouthOpen * 1.35;
        upperLip.position.y = 0.014 + mouthOpen * 0.015;
        lowerLip.position.y = -0.016 - mouthOpen * 0.028;

        // Expressive head emphasis nod
        headRig.rotation.z = Math.sin(elapsedTime * 3.5) * 0.035;
        leftBrow.position.y = eyeY + 0.078 + Math.sin(elapsedTime * 7) * 0.008;
        rightBrow.position.y = eyeY + 0.078 + Math.sin(elapsedTime * 7) * 0.008;
      } else if (currentStatus === "listening") {
        // Attentive listening: slight head tilt & gentle affirmative nods
        const nod = Math.sin(elapsedTime * 2.8) * 0.045;
        headRig.rotation.x += nod;
        headRig.rotation.z = THREE.MathUtils.lerp(headRig.rotation.z, 0.06, 0.05);

        // Soft friendly closed mouth
        oralCavity.scale.y = 0.25;
        upperLip.position.y = 0.012;
        lowerLip.position.y = -0.014;

        leftBrow.position.y = eyeY + 0.082;
        rightBrow.position.y = eyeY + 0.082;
      } else if (currentStatus === "thinking") {
        // Thinking pose: Head tilted thoughtfully, eyes looking upward-right
        headRig.rotation.z = THREE.MathUtils.lerp(headRig.rotation.z, -0.12, 0.05);
        headRig.rotation.x = THREE.MathUtils.lerp(headRig.rotation.x, -0.08, 0.05);
        gazeRig.rotation.y = THREE.MathUtils.lerp(gazeRig.rotation.y, 0.18, 0.08);
        gazeRig.rotation.x = THREE.MathUtils.lerp(gazeRig.rotation.x, 0.12, 0.08);

        oralCavity.scale.y = 0.2;
        leftBrow.position.y = eyeY + 0.086;
        rightBrow.position.y = eyeY + 0.075;
      } else {
        // Idle: serene relaxed smile, micro-sway
        oralCavity.scale.y = 0.22;
        upperLip.position.y = 0.012;
        lowerLip.position.y = -0.014;
        headRig.rotation.z = THREE.MathUtils.lerp(headRig.rotation.z, 0, 0.05);
        leftBrow.position.y = eyeY + 0.078;
        rightBrow.position.y = eyeY + 0.078;
      }

      renderer.render(scene, camera);
    };

    animate();

    // 5. Responsive Resize Handling
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth || 400;
      height = container.clientHeight || 500;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener("resize", handleResize);

    // 6. Cleanup Memory
    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("mousemove", handlePointerMove);
      window.removeEventListener("resize", handleResize);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [characterId, cameraDistance, interactivePointer]);

  return (
    <div
      ref={mountRef}
      className={`relative flex items-center justify-center overflow-hidden select-none pointer-events-auto ${className}`}
      style={{ touchAction: "none" }}
    />
  );
}
