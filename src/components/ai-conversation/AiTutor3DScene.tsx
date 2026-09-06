"use client";

import type { AiStatusState } from "@/types/ai-conversation";
import { useEffect, useRef } from "react";
import * as THREE from "three";

export type AnimeCharacterId =
  | "yuki-sarah"
  | "kaito-david"
  | "duo-mascot"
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
  cameraDistance = 5.2,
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

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 50);
    // Position camera to capture full body from head to shoes on the studio pedestal
    camera.position.set(0, -0.1, cameraDistance);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.35;
    container.appendChild(renderer.domElement);

    // 3. Studio Lighting (Key, Fill, Rim, Ground Bounce)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.4);
    keyLight.position.set(3, 5, 4);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.4);
    fillLight.position.set(-3, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2);
    rimLight.position.set(0, 4, -3.5);
    scene.add(rimLight);

    // 4. Studio Pedestal Stage & Contact Shadow
    const stageGroup = new THREE.Group();
    stageGroup.position.set(0, -1.85, 0);
    scene.add(stageGroup);

    // Circular pedestal platform
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4,
      metalness: 0.6,
    });
    const pedestalGeo = new THREE.CylinderGeometry(1.6, 1.7, 0.1, 48);
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    stageGroup.add(pedestal);

    // Glow ring on pedestal
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const ringGeo = new THREE.RingGeometry(1.52, 1.57, 48);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.052;
    stageGroup.add(ring);

    // Soft contact shadow circle
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.35,
    });
    const shadowGeo = new THREE.CircleGeometry(0.85, 32);
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.055;
    stageGroup.add(shadow);

    // 5. Character Master Rig
    const masterRig = new THREE.Group();
    masterRig.position.set(0, -0.4, 0);
    scene.add(masterRig);

    // Character Color Configs by Archetype
    const getThemeConfig = (type: string) => {
      switch (type) {
        case "kaito-david":
          return {
            skin: 0xfbdcb0,
            hair: 0x1e293b,
            eyes: 0x0284c7,
            blush: 0xf43f5e,
            outfit: 0x1e3a8a, // Navy suit
            pants: 0x172554,
            shirt: 0xffffff,
            tie: 0x0ea5e9,
            shoes: 0x0f172a,
            hairStyle: "short",
            glasses: false,
            headset: false,
            isMonkey: false,
          };
        case "duo-mascot":
          return {
            skin: 0xfed7aa, // Peach face/muzzle
            fur: 0x2563eb, // Vibrant Royal Blue fur
            hair: 0x1d4ed8,
            eyes: 0xfacc15, // Golden inquisitive eyes
            blush: 0xf43f5e,
            outfit: 0x1d4ed8,
            pants: 0x1e40af,
            shirt: 0x93c5fd,
            tie: 0xf97316,
            shoes: 0x172554,
            hairStyle: "monkey",
            glasses: false,
            headset: true,
            isMonkey: true,
          };
        case "hana-emma":
          return {
            skin: 0xffedd5,
            hair: 0xf59e0b, // Amber blonde ponytail
            eyes: 0x10b981,
            blush: 0xfb7185,
            outfit: 0xf43f5e, // Rose pink sweater/jacket
            pants: 0x334155, // Dark denim pants
            shirt: 0xffffff,
            tie: 0xfbcfe8,
            shoes: 0xffffff, // White sneakers
            hairStyle: "ponytail",
            glasses: false,
            headset: true,
            isMonkey: false,
          };
        case "ren-james":
          return {
            skin: 0xfef08a,
            hair: 0x64748b, // Silver grey scholar hair
            eyes: 0x334155,
            blush: 0xfb7185,
            outfit: 0x475569, // Grey blazer
            pants: 0x1e293b,
            shirt: 0xf8fafc,
            tie: 0xd97706,
            shoes: 0x271c19, // Brown oxford shoes
            hairStyle: "middle",
            glasses: true,
            headset: false,
            isMonkey: false,
          };
        case "yuki-sarah":
        default:
          return {
            skin: 0xffedd5,
            hair: 0x451a03, // Dark brown sleek bob
            eyes: 0x4f46e5,
            blush: 0xf43f5e,
            outfit: 0x2563eb, // Vibrant blue blazer
            pants: 0x1e293b, // Tailored slacks
            shirt: 0xffffff,
            tie: 0x06b6d4,
            shoes: 0x0f172a, // Black heels
            hairStyle: "bob",
            glasses: false,
            headset: true,
            isMonkey: false,
          };
      }
    };

    const cfg = getThemeConfig(characterId);

    // ==========================================
    // MATERIALS
    // ==========================================
    const skinMat = new THREE.MeshStandardMaterial({
      color: cfg.skin,
      roughness: 0.55,
      metalness: 0.05,
    });
    const furMat = new THREE.MeshStandardMaterial({
      color: cfg.fur || 0x2563eb,
      roughness: 0.7,
      metalness: 0.05,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: cfg.hair,
      roughness: 0.6,
      metalness: 0.1,
    });
    const outfitMat = new THREE.MeshStandardMaterial({
      color: cfg.outfit,
      roughness: 0.55,
      metalness: 0.1,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: cfg.pants,
      roughness: 0.65,
      metalness: 0.05,
    });
    const shirtMat = new THREE.MeshStandardMaterial({
      color: cfg.shirt,
      roughness: 0.4,
    });
    const tieMat = new THREE.MeshStandardMaterial({
      color: cfg.tie,
      roughness: 0.4,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: cfg.shoes,
      roughness: 0.35,
      metalness: 0.2,
    });
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.2,
    });
    const eyePupilMat = new THREE.MeshBasicMaterial({ color: cfg.eyes });
    const eyeBlackMat = new THREE.MeshBasicMaterial({ color: 0x09090b });
    const eyeCorneaMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const blushMat = new THREE.MeshBasicMaterial({
      color: cfg.blush,
      transparent: true,
      opacity: 0.55,
    });
    const lipMat = new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.4,
    });
    const mouthInnerMat = new THREE.MeshBasicMaterial({ color: 0x881337 });
    const beltMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.5,
      metalness: 0.8,
    });
    // Shaded material for realistic inner ear depth & anatomy
    const earShadowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cfg.skin).multiplyScalar(0.82),
      roughness: 0.85,
    });
    // Hand knuckle and elbow joint material
    const jointMat = new THREE.MeshStandardMaterial({
      color: cfg.skin,
      roughness: 0.65,
      metalness: 0.05,
    });
    const nostrilMat = new THREE.MeshBasicMaterial({ color: 0x221114 });

    // ==========================================
    // RIG GROUPS
    // ==========================================
    const spineGroup = new THREE.Group();
    masterRig.add(spineGroup);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 0.1, 0);
    spineGroup.add(torsoGroup);

    const headGroup = new THREE.Group();
    // Head positioned to allow a clear 0.22-unit visible neck above clavicle
    headGroup.position.set(0, 1.20, 0);
    spineGroup.add(headGroup);

    // Anatomically placed shoulder arm groups (flush against chest contour)
    const leftArmGroup = new THREE.Group();
    leftArmGroup.position.set(cfg.isMonkey ? -0.42 : -0.335, cfg.isMonkey ? 0.78 : 0.72, 0);
    spineGroup.add(leftArmGroup);

    const rightArmGroup = new THREE.Group();
    rightArmGroup.position.set(cfg.isMonkey ? 0.42 : 0.335, cfg.isMonkey ? 0.78 : 0.72, 0);
    spineGroup.add(rightArmGroup);

    const lowerBodyGroup = new THREE.Group();
    lowerBodyGroup.position.set(0, 0, 0);
    masterRig.add(lowerBodyGroup);

    let monkeyTail: THREE.Mesh | null = null;

    // Helper: Create 3D Articulated Human Hand with Back Knuckle Ridges & Realistic Joints
    const createHand = (isLeft: boolean, mat: THREE.Material) => {
      const hand = new THREE.Group();

      // 1. Wrist transitional bone
      const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.035, 14), mat);
      wrist.position.set(0, 0.03, 0);
      hand.add(wrist);

      // 2. Metacarpus (Palm base wedge with anatomical dorsal curve)
      const palmGeo = new THREE.BoxGeometry(0.082, 0.088, 0.038);
      const palm = new THREE.Mesh(palmGeo, mat);
      palm.position.set(0, -0.02, 0.002);
      hand.add(palm);

      // 3. Back-of-hand Dorsal Knuckle Ridge (Khớp đốt bàn tay sau lưng tay)
      const knuckleRidge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.082, 10),
        jointMat
      );
      knuckleRidge.rotation.z = Math.PI / 2;
      knuckleRidge.position.set(0, -0.058, -0.012); // Protrudes on dorsal back side
      hand.add(knuckleRidge);

      // 4. Opposable articulated Thumb (Base metacarpal + distal phalanx)
      const thumbGroup = new THREE.Group();
      thumbGroup.position.set(isLeft ? 0.046 : -0.046, -0.012, 0.012);
      thumbGroup.rotation.z = isLeft ? -0.52 : 0.52;
      thumbGroup.rotation.y = isLeft ? 0.25 : -0.25;

      const thumbProximal = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, 0.036, 8), mat);
      thumbProximal.position.y = -0.018;
      thumbGroup.add(thumbProximal);

      const thumbJoint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), jointMat);
      thumbJoint.position.y = -0.036;
      thumbGroup.add(thumbJoint);

      const thumbDistal = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.009, 0.032, 8), mat);
      thumbDistal.position.y = -0.052;
      thumbGroup.add(thumbDistal);

      hand.add(thumbGroup);

      // 5. Four Articulated Fingers with Proximal + Intermediate/Distal Segments & Knuckle Nodules
      const fingerLengths = [0.052, 0.062, 0.058, 0.046]; // Index, Middle, Ring, Pinky
      for (let i = 0; i < 4; i++) {
        const fingerCol = new THREE.Group();
        const offsetX = (i - 1.5) * 0.021;
        fingerCol.position.set(offsetX, -0.062, 0);

        // Metacarpophalangeal (MCP) Knuckle joint bead on the back
        const mcpKnuckle = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), jointMat);
        mcpKnuckle.position.set(0, 0, -0.008);
        fingerCol.add(mcpKnuckle);

        // Proximal Phalanx
        const len1 = fingerLengths[i] * 0.58;
        const prox = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.010, len1, 8), mat);
        prox.position.set(0, -len1 * 0.5, 0);
        fingerCol.add(prox);

        // Interphalangeal (IP) Joint nodule
        const ipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.010, 8, 8), jointMat);
        ipJoint.position.set(0, -len1, -0.003);
        fingerCol.add(ipJoint);

        // Distal Phalanx with rounded fingertip
        const len2 = fingerLengths[i] * 0.42;
        const distal = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0075, len2, 8), mat);
        distal.position.set(0, -len1 - len2 * 0.5, 0.002);
        fingerCol.add(distal);

        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 8), mat);
        tip.position.set(0, -len1 - len2, 0.002);
        fingerCol.add(tip);

        hand.add(fingerCol);
      }
      return hand;
    };

    if (cfg.isMonkey) {
      // ==========================================
      // 🐵 DUO MASCOT: BLUE MONKEY RIG
      // ==========================================
      const monkeyBodyGeo = new THREE.SphereGeometry(0.44, 28, 28);
      monkeyBodyGeo.scale(1, 1.25, 0.9);
      const monkeyBody = new THREE.Mesh(monkeyBodyGeo, furMat);
      monkeyBody.position.y = 0.35;
      torsoGroup.add(monkeyBody);

      const bellyGeo = new THREE.SphereGeometry(0.32, 24, 24);
      bellyGeo.scale(0.9, 1.15, 0.35);
      const belly = new THREE.Mesh(bellyGeo, skinMat);
      belly.position.set(0, 0.32, 0.32);
      torsoGroup.add(belly);

      const mHeadGeo = new THREE.SphereGeometry(0.42, 32, 32);
      const mHead = new THREE.Mesh(mHeadGeo, furMat);
      headGroup.add(mHead);

      const muzzleGeo = new THREE.SphereGeometry(0.3, 24, 24);
      muzzleGeo.scale(1.1, 0.95, 0.65);
      const muzzle = new THREE.Mesh(muzzleGeo, skinMat);
      muzzle.position.set(0, -0.06, 0.26);
      headGroup.add(muzzle);

      const noseGeo = new THREE.SphereGeometry(0.04, 12, 12);
      noseGeo.scale(1.3, 0.8, 0.8);
      const nose = new THREE.Mesh(noseGeo, eyeBlackMat);
      nose.position.set(0, -0.02, 0.48);
      headGroup.add(nose);

      // Big Round Monkey Ears with Pink/Peach Inner Ear
      const createMonkeyEar = (isLeft: boolean) => {
        const ear = new THREE.Group();
        const outerEar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 24), furMat);
        outerEar.rotation.x = Math.PI / 2;
        ear.add(outerEar);

        const innerEar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.055, 20), blushMat);
        innerEar.rotation.x = Math.PI / 2;
        innerEar.position.z = 0.005;
        ear.add(innerEar);

        ear.position.set(isLeft ? -0.44 : 0.44, 0.06, 0);
        ear.rotation.y = isLeft ? 0.35 : -0.35;
        return ear;
      };
      headGroup.add(createMonkeyEar(true));
      headGroup.add(createMonkeyEar(false));

      // Monkey Tail (S-curve tube swaying)
      const tailCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.1, -0.32),
        new THREE.Vector3(0.05, 0.2, -0.6),
        new THREE.Vector3(0.15, 0.45, -0.7),
        new THREE.Vector3(0.25, 0.7, -0.55),
        new THREE.Vector3(0.18, 0.85, -0.42),
      ]);
      const tailGeo = new THREE.TubeGeometry(tailCurve, 24, 0.045, 12, false);
      monkeyTail = new THREE.Mesh(tailGeo, furMat);
      torsoGroup.add(monkeyTail);

      // Monkey Long Limbs: Left Arm
      const mArmGeo = new THREE.CylinderGeometry(0.07, 0.06, 0.65, 16);
      const mLeftArm = new THREE.Mesh(mArmGeo, furMat);
      mLeftArm.position.y = -0.32;
      leftArmGroup.add(mLeftArm);
      const mLeftHand = createHand(true, skinMat);
      mLeftHand.position.set(0, -0.68, 0);
      leftArmGroup.add(mLeftHand);

      // Right Arm
      const mRightArm = new THREE.Mesh(mArmGeo, furMat);
      mRightArm.position.y = -0.32;
      rightArmGroup.add(mRightArm);
      const mRightHand = createHand(false, skinMat);
      mRightHand.position.set(0, -0.68, 0);
      rightArmGroup.add(mRightHand);

      // Monkey Legs
      const mLegGeo = new THREE.CylinderGeometry(0.08, 0.07, 0.75, 16);
      const mLeftLeg = new THREE.Mesh(mLegGeo, furMat);
      mLeftLeg.position.set(-0.2, -0.5, 0);
      lowerBodyGroup.add(mLeftLeg);

      const mRightLeg = new THREE.Mesh(mLegGeo, furMat);
      mRightLeg.position.set(0.2, -0.5, 0);
      lowerBodyGroup.add(mRightLeg);

      // Monkey Feet
      const mFootGeo = new THREE.BoxGeometry(0.13, 0.08, 0.22);
      const mLeftFoot = new THREE.Mesh(mFootGeo, skinMat);
      mLeftFoot.position.set(-0.2, -0.92, 0.06);
      lowerBodyGroup.add(mLeftFoot);

      const mRightFoot = new THREE.Mesh(mFootGeo, skinMat);
      mRightFoot.position.set(0.2, -0.92, 0.06);
      lowerBodyGroup.add(mRightFoot);
    } else {
      // =========================================================================
      // 🧍 HUMAN ANATOMY FULL-BODY RIG (Clear Visible Neck & Anatomical Head)
      // =========================================================================
      // Neck: Elevated and lengthened so it stands out distinctly between chin (y=0.94) and clavicle (y=0.72)
      const neckGeo = new THREE.CylinderGeometry(0.115, 0.138, 0.22, 24);
      const neck = new THREE.Mesh(neckGeo, skinMat);
      neck.position.set(0, 0.83, -0.015);
      spineGroup.add(neck);

      // Adam's apple / thyroid cartilage prominence on neck
      const adamsApple = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 10), skinMat);
      adamsApple.scale.set(0.9, 1.2, 1.4);
      adamsApple.position.set(0, 0.85, 0.092);
      spineGroup.add(adamsApple);

      // Clavicle & Shoulders Base (Smooth torso-to-arm shoulder bridge)
      const clavicleGeo = new THREE.CylinderGeometry(0.34, 0.33, 0.14, 24);
      clavicleGeo.scale(1, 1, 0.74);
      const clavicle = new THREE.Mesh(clavicleGeo, outfitMat);
      clavicle.position.set(0, 0.65, 0);
      torsoGroup.add(clavicle);

      // Chest & Upper Torso
      const chestGeo = new THREE.CylinderGeometry(0.33, 0.29, 0.38, 24);
      chestGeo.scale(1, 1, 0.76);
      const chest = new THREE.Mesh(chestGeo, outfitMat);
      chest.position.set(0, 0.46, 0);
      torsoGroup.add(chest);

      // Shirt Collar
      const collar = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.30, 16), shirtMat);
      collar.position.set(0, 0.65, 0.15);
      collar.rotation.x = Math.PI;
      torsoGroup.add(collar);

      // Tie
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, 0.03), tieMat);
      tie.position.set(0, 0.50, 0.22);
      torsoGroup.add(tie);

      // Waist & Belt
      const waistGeo = new THREE.CylinderGeometry(0.28, 0.30, 0.24, 24);
      waistGeo.scale(1, 1, 0.76);
      const waist = new THREE.Mesh(waistGeo, outfitMat);
      waist.position.set(0, 0.24, 0);
      torsoGroup.add(waist);

      const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.30, 0.06, 24), beltMat);
      belt.scale.set(1, 1, 0.78);
      belt.position.set(0, 0.12, 0);
      torsoGroup.add(belt);

      const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.065, 0.04), whiteMat);
      buckle.position.set(0, 0.12, 0.25);
      torsoGroup.add(buckle);

      // Anatomically curved pelvis (no stepped ledges)
      const pelvisGeo = new THREE.CylinderGeometry(0.30, 0.24, 0.24, 24);
      pelvisGeo.scale(1, 1, 0.80);
      const pelvis = new THREE.Mesh(pelvisGeo, pantsMat);
      pelvis.position.set(0, -0.01, 0);
      lowerBodyGroup.add(pelvis);

      // Khớp cầu hông (Hip Ball Joints) connecting pelvis seamlessly to thighs
      const hipJointGeo = new THREE.SphereGeometry(0.138, 18, 18);
      hipJointGeo.scale(1, 1.06, 0.95);
      const leftHip = new THREE.Mesh(hipJointGeo, pantsMat);
      leftHip.position.set(-0.165, -0.11, 0);
      lowerBodyGroup.add(leftHip);

      const rightHip = new THREE.Mesh(hipJointGeo, pantsMat);
      rightHip.position.set(0.165, -0.11, 0);
      lowerBodyGroup.add(rightHip);

      // Cánh tay với khớp cầu vai (Shoulder Ball Joints) nối sát mép ngực
      const shoulderGeo = new THREE.SphereGeometry(0.108, 18, 18);
      shoulderGeo.scale(1.05, 1.12, 1.05);

      const leftShoulder = new THREE.Mesh(shoulderGeo, outfitMat);
      leftArmGroup.add(leftShoulder);

      const rightShoulder = new THREE.Mesh(shoulderGeo, outfitMat);
      rightArmGroup.add(rightShoulder);

      // Upper Arm
      const upperArmGeo = new THREE.CylinderGeometry(0.088, 0.076, 0.36, 18);
      const leftUpperArm = new THREE.Mesh(upperArmGeo, outfitMat);
      leftUpperArm.position.y = -0.19;
      leftArmGroup.add(leftUpperArm);

      // Elbow Joint with Posterior Olecranon Joint Bone Bump (Khớp cùi chỏ sau tay rõ ràng)
      const elbowGeo = new THREE.SphereGeometry(0.072, 16, 16);
      const leftElbow = new THREE.Mesh(elbowGeo, skinMat);
      leftElbow.position.y = -0.38;
      leftArmGroup.add(leftElbow);

      const olecranonGeo = new THREE.SphereGeometry(0.024, 10, 10);
      olecranonGeo.scale(1, 1.2, 0.8);
      const leftOlecranon = new THREE.Mesh(olecranonGeo, jointMat);
      leftOlecranon.position.set(0, -0.38, -0.046); // Visible on posterior back of elbow
      leftArmGroup.add(leftOlecranon);

      // Forearm
      const forearmGeo = new THREE.CylinderGeometry(0.074, 0.062, 0.35, 18);
      const leftForearm = new THREE.Mesh(forearmGeo, skinMat);
      leftForearm.position.y = -0.58;
      leftArmGroup.add(leftForearm);

      const leftHand = createHand(true, skinMat);
      leftHand.position.set(0, -0.77, 0);
      leftArmGroup.add(leftHand);

      const rightUpperArm = new THREE.Mesh(upperArmGeo, outfitMat);
      rightUpperArm.position.y = -0.19;
      rightArmGroup.add(rightUpperArm);

      const rightElbow = new THREE.Mesh(elbowGeo, skinMat);
      rightElbow.position.y = -0.38;
      rightArmGroup.add(rightElbow);

      const rightOlecranon = new THREE.Mesh(olecranonGeo, jointMat);
      rightOlecranon.position.set(0, -0.38, -0.046);
      rightArmGroup.add(rightOlecranon);

      const rightForearm = new THREE.Mesh(forearmGeo, skinMat);
      rightForearm.position.y = -0.58;
      rightArmGroup.add(rightForearm);

      const rightHand = createHand(false, skinMat);
      rightHand.position.set(0, -0.77, 0);
      rightArmGroup.add(rightHand);

      // Thighs starting directly from Hip Ball Joint
      const thighGeo = new THREE.CylinderGeometry(0.136, 0.108, 0.48, 20);
      const leftThigh = new THREE.Mesh(thighGeo, pantsMat);
      leftThigh.position.set(-0.165, -0.32, 0);
      lowerBodyGroup.add(leftThigh);

      const rightThigh = new THREE.Mesh(thighGeo, pantsMat);
      rightThigh.position.set(0.165, -0.32, 0);
      lowerBodyGroup.add(rightThigh);

      // Knee Joints
      const kneeGeo = new THREE.SphereGeometry(0.096, 16, 16);
      kneeGeo.scale(1, 1.05, 1.05);
      const leftKnee = new THREE.Mesh(kneeGeo, pantsMat);
      leftKnee.position.set(-0.165, -0.56, 0.01);
      lowerBodyGroup.add(leftKnee);

      const rightKnee = new THREE.Mesh(kneeGeo, pantsMat);
      rightKnee.position.set(0.165, -0.56, 0.01);
      lowerBodyGroup.add(rightKnee);

      // Calves
      const calfGeo = new THREE.CylinderGeometry(0.104, 0.08, 0.48, 20);
      const leftCalf = new THREE.Mesh(calfGeo, pantsMat);
      leftCalf.position.set(-0.165, -0.80, 0);
      lowerBodyGroup.add(leftCalf);

      const rightCalf = new THREE.Mesh(calfGeo, pantsMat);
      rightCalf.position.set(0.165, -0.80, 0);
      lowerBodyGroup.add(rightCalf);

      // Ankle Joints
      const ankleGeo = new THREE.SphereGeometry(0.075, 14, 14);
      const leftAnkle = new THREE.Mesh(ankleGeo, pantsMat);
      leftAnkle.position.set(-0.165, -1.04, 0);
      lowerBodyGroup.add(leftAnkle);

      const rightAnkle = new THREE.Mesh(ankleGeo, pantsMat);
      rightAnkle.position.set(0.165, -1.04, 0);
      lowerBodyGroup.add(rightAnkle);

      // Shoes
      const createShoe = (isLeft: boolean) => {
        const shoeGroup = new THREE.Group();
        const mainShoe = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.11, 0.32), shoeMat);
        mainShoe.position.set(0, 0.06, 0.05);
        shoeGroup.add(mainShoe);

        const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.105, 16), shoeMat);
        toe.rotation.x = Math.PI / 2;
        toe.position.set(0, 0.05, 0.17);
        shoeGroup.add(toe);

        const sole = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.035, 0.34), whiteMat);
        sole.position.set(0, 0.015, 0.05);
        shoeGroup.add(sole);

        shoeGroup.position.set(isLeft ? -0.165 : 0.165, -1.14, 0);
        return shoeGroup;
      };
      lowerBodyGroup.add(createShoe(true));
      lowerBodyGroup.add(createShoe(false));

      // Head Base (Head sphere radius 0.295 with bottom at y=0.94, leaving clear 0.22 neck above clavicle)
      const headGeo = new THREE.SphereGeometry(0.295, 32, 32);
      headGeo.scale(1, 1.12, 1.04);
      const headMesh = new THREE.Mesh(headGeo, skinMat);
      headGroup.add(headMesh);

      // Chin Definition (Smooth tapered jawline)
      const chinGeo = new THREE.SphereGeometry(0.10, 18, 18);
      chinGeo.scale(1.05, 0.80, 0.85);
      const chin = new THREE.Mesh(chinGeo, skinMat);
      chin.position.set(0, -0.26, 0.18);
      headGroup.add(chin);

      // 3D Sculpted Human Nose (Bridge + Distinct Tip + Nostril Wings + Nostrils)
      const noseGroup = new THREE.Group();
      noseGroup.position.set(0, -0.03, 0.315);
      headGroup.add(noseGroup);

      const bridgeGeo = new THREE.CylinderGeometry(0.018, 0.032, 0.14, 16);
      const bridgeMesh = new THREE.Mesh(bridgeGeo, skinMat);
      bridgeMesh.position.set(0, 0.035, 0.01);
      bridgeMesh.rotation.x = -0.22;
      noseGroup.add(bridgeMesh);

      const noseTipGeo = new THREE.SphereGeometry(0.032, 16, 16);
      const noseTipMesh = new THREE.Mesh(noseTipGeo, skinMat);
      noseTipMesh.position.set(0, -0.03, 0.032);
      noseGroup.add(noseTipMesh);

      const alarGeo = new THREE.SphereGeometry(0.022, 14, 14);
      alarGeo.scale(0.9, 0.8, 0.9);
      const leftAlar = new THREE.Mesh(alarGeo, skinMat);
      leftAlar.position.set(-0.028, -0.035, 0.02);
      noseGroup.add(leftAlar);

      const rightAlar = new THREE.Mesh(alarGeo, skinMat);
      rightAlar.position.set(0.028, -0.035, 0.02);
      noseGroup.add(rightAlar);

      const nostrilGeo = new THREE.SphereGeometry(0.010, 10, 10);
      nostrilGeo.scale(0.7, 0.5, 1.2);
      const leftNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
      leftNostril.position.set(-0.016, -0.044, 0.024);
      noseGroup.add(leftNostril);

      const rightNostril = new THREE.Mesh(nostrilGeo, nostrilMat);
      rightNostril.position.set(0.016, -0.044, 0.024);
      noseGroup.add(rightNostril);

      // Realistic Human Ears (Helix + Concha Cavity + Shaded Antihelix + Lobe, flush against skull)
      const createHumanEar = (isLeft: boolean) => {
        const ear = new THREE.Group();

        const helixGeo = new THREE.TorusGeometry(0.055, 0.015, 12, 24, Math.PI * 1.35);
        const helix = new THREE.Mesh(helixGeo, skinMat);
        helix.rotation.z = isLeft ? -Math.PI * 0.35 : Math.PI * 0.72;
        ear.add(helix);

        const baseGeo = new THREE.SphereGeometry(0.052, 16, 16);
        baseGeo.scale(0.35, 1.2, 0.8);
        const earBase = new THREE.Mesh(baseGeo, skinMat);
        ear.add(earBase);

        const innerGeo = new THREE.SphereGeometry(0.035, 14, 14);
        innerGeo.scale(0.3, 0.85, 0.6);
        const innerEar = new THREE.Mesh(innerGeo, earShadowMat);
        innerEar.position.set(isLeft ? 0.01 : -0.01, 0.01, 0.01);
        ear.add(innerEar);

        const lobeGeo = new THREE.SphereGeometry(0.024, 12, 12);
        lobeGeo.scale(0.85, 1.1, 0.75);
        const lobe = new THREE.Mesh(lobeGeo, skinMat);
        lobe.position.set(0, -0.055, 0);
        ear.add(lobe);

        ear.position.set(isLeft ? -0.285 : 0.285, 0.02, -0.02);
        ear.rotation.y = isLeft ? 0.24 : -0.24;
        ear.rotation.z = isLeft ? -0.08 : 0.08;
        ear.rotation.x = 0.04;
        return ear;
      };
      headGroup.add(createHumanEar(true));
      headGroup.add(createHumanEar(false));
    }

    // =========================================================================
    // FACIAL FEATURES: EYES, EYEBROWS & LIPS
    // =========================================================================
    const eyeSpacing = cfg.isMonkey ? 0.18 : 0.118;
    const eyeY = cfg.isMonkey ? 0.08 : 0.065;
    const eyeZ = cfg.isMonkey ? 0.44 : 0.302;

    // Eyeball Sclera
    const eyeScleraGeo = new THREE.SphereGeometry(cfg.isMonkey ? 0.09 : 0.064, 20, 20);
    eyeScleraGeo.scale(1.08, 1.02, 0.4);

    const leftEyeWhite = new THREE.Mesh(eyeScleraGeo, whiteMat);
    leftEyeWhite.position.set(-eyeSpacing, eyeY, eyeZ);
    headGroup.add(leftEyeWhite);

    const rightEyeWhite = new THREE.Mesh(eyeScleraGeo, whiteMat);
    rightEyeWhite.position.set(eyeSpacing, eyeY, eyeZ);
    headGroup.add(rightEyeWhite);

    // Colored Irises
    const irisGeo = new THREE.SphereGeometry(cfg.isMonkey ? 0.055 : 0.038, 20, 20);
    irisGeo.scale(1, 1, 0.25);

    const leftIris = new THREE.Mesh(irisGeo, eyePupilMat);
    leftIris.position.set(-eyeSpacing, eyeY, eyeZ + 0.016);
    headGroup.add(leftIris);

    const rightIris = new THREE.Mesh(irisGeo, eyePupilMat);
    rightIris.position.set(eyeSpacing, eyeY, eyeZ + 0.016);
    headGroup.add(rightIris);

    // Dark Pupils
    const pupilGeo = new THREE.SphereGeometry(cfg.isMonkey ? 0.032 : 0.021, 16, 16);
    pupilGeo.scale(1, 1, 0.2);

    const leftPupil = new THREE.Mesh(pupilGeo, eyeBlackMat);
    leftPupil.position.set(-eyeSpacing, eyeY, eyeZ + 0.023);
    headGroup.add(leftPupil);

    const rightPupil = new THREE.Mesh(pupilGeo, eyeBlackMat);
    rightPupil.position.set(eyeSpacing, eyeY, eyeZ + 0.023);
    headGroup.add(rightPupil);

    // Dynamic double specular highlights
    const shineGeo = new THREE.SphereGeometry(0.009, 10, 10);
    const leftShine = new THREE.Mesh(shineGeo, eyeCorneaMat);
    leftShine.position.set(-eyeSpacing + 0.014, eyeY + 0.014, eyeZ + 0.030);
    headGroup.add(leftShine);

    const rightShine = new THREE.Mesh(shineGeo, eyeCorneaMat);
    rightShine.position.set(eyeSpacing + 0.014, eyeY + 0.014, eyeZ + 0.030);
    headGroup.add(rightShine);

    const miniShineGeo = new THREE.SphereGeometry(0.0045, 8, 8);
    const leftMiniShine = new THREE.Mesh(miniShineGeo, eyeCorneaMat);
    leftMiniShine.position.set(-eyeSpacing - 0.012, eyeY - 0.010, eyeZ + 0.030);
    headGroup.add(leftMiniShine);

    const rightMiniShine = new THREE.Mesh(miniShineGeo, eyeCorneaMat);
    rightMiniShine.position.set(eyeSpacing - 0.012, eyeY - 0.010, eyeZ + 0.030);
    headGroup.add(rightMiniShine);

    // Eyebrows
    const browGeo = new THREE.BoxGeometry(0.082, 0.016, 0.020);
    const leftBrow = new THREE.Mesh(browGeo, hairMat);
    leftBrow.position.set(-eyeSpacing, eyeY + 0.082, eyeZ + 0.012);
    leftBrow.rotation.z = 0.09;
    headGroup.add(leftBrow);

    const rightBrow = new THREE.Mesh(browGeo, hairMat);
    rightBrow.position.set(eyeSpacing, eyeY + 0.082, eyeZ + 0.012);
    rightBrow.rotation.z = -0.09;
    headGroup.add(rightBrow);

    // Eyelids for Blinking
    const eyelidMat = skinMat;
    const eyelidGeo = new THREE.SphereGeometry(cfg.isMonkey ? 0.094 : 0.066, 18, 18);
    eyelidGeo.scale(1.02, 1.15, 0.45);

    const leftEyelid = new THREE.Mesh(eyelidGeo, eyelidMat);
    leftEyelid.position.set(-eyeSpacing, eyeY + 0.068, eyeZ + 0.008);
    leftEyelid.scale.set(1.02, 0.05, 1.02);
    headGroup.add(leftEyelid);

    const rightEyelid = new THREE.Mesh(eyelidGeo, eyelidMat);
    rightEyelid.position.set(eyeSpacing, eyeY + 0.068, eyeZ + 0.008);
    rightEyelid.scale.set(1.02, 0.05, 1.02);
    headGroup.add(rightEyelid);

    // Rosy Cheeks
    const leftCheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), blushMat);
    leftCheek.scale.set(1, 0.5, 0.25);
    leftCheek.position.set(-eyeSpacing - 0.05, eyeY - 0.06, eyeZ);
    headGroup.add(leftCheek);

    const rightCheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), blushMat);
    rightCheek.scale.set(1, 0.5, 0.25);
    rightCheek.position.set(eyeSpacing + 0.05, eyeY - 0.06, eyeZ);
    headGroup.add(rightCheek);

    // Realistic Expressive Mouth Assembly
    const mouthGroup = new THREE.Group();
    mouthGroup.position.set(0, cfg.isMonkey ? -0.16 : -0.15, cfg.isMonkey ? 0.44 : 0.298);
    headGroup.add(mouthGroup);

    const mouthInner = new THREE.Mesh(new THREE.SphereGeometry(0.038, 14, 14), mouthInnerMat);
    mouthInner.scale.set(1.2, 0.2, 0.4);
    mouthGroup.add(mouthInner);

    const upperLipGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.085, 10);
    upperLipGeo.rotateZ(Math.PI / 2);
    const upperLip = new THREE.Mesh(upperLipGeo, lipMat);
    upperLip.position.set(0, 0.012, 0.01);
    mouthGroup.add(upperLip);

    const lowerLipGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.078, 10);
    lowerLipGeo.rotateZ(Math.PI / 2);
    const lowerLip = new THREE.Mesh(lowerLipGeo, lipMat);
    lowerLip.position.set(0, -0.012, 0.01);
    mouthGroup.add(lowerLip);

    // =========================================================================
    // HAIR GROUP (Hemisphere Dome Cap + Occipital Plate: ZERO Face Mesh Penetration)
    // =========================================================================
    const hairGroup = new THREE.Group();
    headGroup.add(hairGroup);

    // Scalp cap dome strictly covering the top half of the cranium (thetaLength = PI * 0.50)
    // Never penetrates forehead, eyes, cheeks, or temples
    const scalpCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.312, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.50),
      hairMat
    );
    scalpCap.position.set(0, 0.08, -0.01);
    hairGroup.add(scalpCap);

    // Back Occipital Coverage Plate (covers back half skull without entering front face)
    const backHairGeo = new THREE.SphereGeometry(0.315, 24, 24, 0, Math.PI, 0, Math.PI);
    const backHair = new THREE.Mesh(backHairGeo, hairMat);
    backHair.position.set(0, 0.04, -0.15);
    backHair.scale.set(1.03, 1.05, 0.95);
    hairGroup.add(backHair);

    // Nape of neck coverage (behind neck, does not intersect throat)
    const napeGeo = new THREE.CylinderGeometry(0.18, 0.13, 0.24, 20);
    const napeHair = new THREE.Mesh(napeGeo, hairMat);
    napeHair.position.set(0, -0.14, -0.19);
    napeHair.rotation.x = 0.22;
    hairGroup.add(napeHair);

    // Helper: tapered flowing lock (vuốt thon từ to đến nhọn)
    const createTaperedLock = (
      rTop: number,
      rBot: number,
      len: number,
      rotZ: number,
      rotX: number,
      pX: number,
      pY: number,
      pZ: number
    ) => {
      const lock = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 14), hairMat);
      lock.position.set(pX, pY, pZ);
      lock.rotation.z = rotZ;
      lock.rotation.x = rotX;
      return lock;
    };

    if (cfg.hairStyle === "bob") {
      // Forehead bangs floating naturally above the forehead surface
      const bangs = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.10), hairMat);
      bangs.position.set(0, 0.22, 0.25);
      bangs.rotation.x = -0.18;
      hairGroup.add(bangs);

      // Tapered side strands framing jawline cleanly without face penetration
      hairGroup.add(createTaperedLock(0.062, 0.012, 0.44, -0.14, 0.05, -0.28, -0.04, 0.07));
      hairGroup.add(createTaperedLock(0.054, 0.010, 0.40, -0.10, -0.05, -0.26, -0.03, -0.04));
      hairGroup.add(createTaperedLock(0.062, 0.012, 0.44, 0.14, 0.05, 0.28, -0.04, 0.07));
      hairGroup.add(createTaperedLock(0.054, 0.010, 0.40, 0.10, -0.05, 0.26, -0.03, -0.04));
    } else if (cfg.hairStyle === "short") {
      // Natural side-swept fringe above browline
      const sweepHair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.10, 0.12), hairMat);
      sweepHair.position.set(0.03, 0.23, 0.24);
      sweepHair.rotation.z = 0.14;
      sweepHair.rotation.x = -0.14;
      hairGroup.add(sweepHair);

      // Tapered neat sideburns in front of ears
      hairGroup.add(createTaperedLock(0.042, 0.008, 0.24, -0.07, 0.05, -0.30, 0.04, 0.07));
      hairGroup.add(createTaperedLock(0.042, 0.008, 0.24, 0.07, 0.05, 0.30, 0.04, 0.07));
    } else if (cfg.hairStyle === "ponytail") {
      // Brushed-back hair volume
      const tailBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.035, 0.52, 16), hairMat);
      tailBase.position.set(0, 0.10, -0.38);
      tailBase.rotation.x = -0.70;
      hairGroup.add(tailBase);

      const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 8, 20), tieMat);
      hairTie.position.set(0, 0.22, -0.30);
      hairTie.rotation.x = Math.PI / 3;
      hairGroup.add(hairTie);

      // Wispy side strands
      hairGroup.add(createTaperedLock(0.035, 0.006, 0.30, -0.14, 0.08, -0.29, 0.02, 0.08));
      hairGroup.add(createTaperedLock(0.035, 0.006, 0.30, 0.14, 0.08, 0.29, 0.02, 0.08));
    } else if (cfg.hairStyle === "middle") {
      // Symmetrical parted curtains with forehead parting clearance
      const partLeft = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), hairMat);
      partLeft.position.set(-0.085, 0.23, 0.23);
      partLeft.rotation.z = -0.12;
      partLeft.rotation.x = -0.16;
      hairGroup.add(partLeft);

      const partRight = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.10, 0.12), hairMat);
      partRight.position.set(0.085, 0.23, 0.23);
      partRight.rotation.z = 0.12;
      partRight.rotation.x = -0.16;
      hairGroup.add(partRight);

      hairGroup.add(createTaperedLock(0.048, 0.010, 0.34, -0.09, 0.06, -0.29, 0.02, 0.07));
      hairGroup.add(createTaperedLock(0.048, 0.010, 0.34, 0.09, 0.06, 0.29, 0.02, 0.07));
    }

    // =========================================================================
    // ACCESSORIES (Glasses & Headset Arcing OVER THE HEAD Accurately)
    // =========================================================================
    if (cfg.glasses) {
      const glassMat = new THREE.MeshStandardMaterial({
        color: 0x09090b,
        metalness: 0.8,
        roughness: 0.2,
      });
      const frameGeo = new THREE.TorusGeometry(0.058, 0.008, 8, 20);
      const leftFrame = new THREE.Mesh(frameGeo, glassMat);
      leftFrame.position.set(-eyeSpacing, eyeY, eyeZ + 0.035);
      headGroup.add(leftFrame);

      const rightFrame = new THREE.Mesh(frameGeo, glassMat);
      rightFrame.position.set(eyeSpacing, eyeY, eyeZ + 0.035);
      headGroup.add(rightFrame);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(eyeSpacing * 1.1, 0.010, 0.010), glassMat);
      bridge.position.set(0, eyeY + 0.01, eyeZ + 0.035);
      headGroup.add(bridge);
    }

    if (cfg.headset) {
      const headsetMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        metalness: 0.7,
        roughness: 0.3,
      });

      // Headband Arcing Over the Crown from Right Ear to Left Ear (XY Plane, No horizontal rotation!)
      const bandRadius = 0.335;
      const bandGeo = new THREE.TorusGeometry(bandRadius, 0.016, 8, 32, Math.PI);
      const band = new THREE.Mesh(bandGeo, headsetMat);
      // Slight ergonomic backward tilt along head curvature
      band.position.set(0, 0.02, -0.02);
      band.rotation.set(-0.06, 0, 0);
      headGroup.add(band);

      // Left & Right Cushioned Earpads pressed directly against ears
      const earpadGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.045, 16);
      const leftEarpad = new THREE.Mesh(earpadGeo, headsetMat);
      leftEarpad.position.set(-0.315, 0.02, -0.02);
      leftEarpad.rotation.z = Math.PI / 2;
      headGroup.add(leftEarpad);

      const rightEarpad = new THREE.Mesh(earpadGeo, headsetMat);
      rightEarpad.position.set(0.315, 0.02, -0.02);
      rightEarpad.rotation.z = Math.PI / 2;
      headGroup.add(rightEarpad);

      // Mic Boom from right earpad forward around jaw to mouth
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), headsetMat);
      boom.position.set(0.26, -0.07, 0.16);
      boom.rotation.x = 0.55;
      boom.rotation.z = -0.38;
      headGroup.add(boom);

      const micTip = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), whiteMat);
      micTip.position.set(0.18, -0.14, 0.28);
      headGroup.add(micTip);
    }

    // ==========================================
    // POINTER TRACKING
    // ==========================================
    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      mouseRef.current = { x, y };
    };

    if (interactivePointer) {
      window.addEventListener("mousemove", handleMouseMove);
    }

    // ==========================================
    // ANIMATION RENDER LOOP
    // ==========================================
    let animationFrameId: number;
    let clock = new THREE.Clock();

    // Natural Blink Timer
    let nextBlinkTime = 2.5;
    let isBlinking = false;
    let blinkProgress = 0;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const time = clock.getElapsedTime();
      const { status: curStatus } = stateRef.current;

      // 1. Natural Blinking
      if (time > nextBlinkTime && !isBlinking) {
        isBlinking = true;
        blinkProgress = 0;
        nextBlinkTime = time + 2.5 + Math.random() * 3.5;
      }
      if (isBlinking) {
        blinkProgress += delta * 12;
        const blinkAmount = Math.sin(Math.min(blinkProgress, Math.PI));
        leftEyelid.scale.y = 0.05 + blinkAmount * 0.95;
        rightEyelid.scale.y = 0.05 + blinkAmount * 0.95;
        if (blinkProgress >= Math.PI) {
          isBlinking = false;
          leftEyelid.scale.y = 0.05;
          rightEyelid.scale.y = 0.05;
        }
      }

      // 2. Head & Eye Tracking
      const targetHeadX = -mouseRef.current.y * 0.2;
      const targetHeadY = mouseRef.current.x * 0.28;
      headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, targetHeadX, 0.06);
      headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, targetHeadY, 0.06);

      // 3. Full-Body Breathing (Spine & Torso Expansion)
      const breath = Math.sin(time * 2.2);
      spineGroup.position.y = breath * 0.015;
      torsoGroup.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.012);

      // 4. Monkey Tail Animation (Playful Sway)
      if (monkeyTail) {
        monkeyTail.rotation.y = Math.sin(time * 3.2) * 0.35;
        monkeyTail.rotation.z = Math.cos(time * 2.5) * 0.2;
      }

      // 5. State-Driven Body Gestures & Lip-Sync
      if (curStatus === "speaking") {
        // Multi-frequency natural audio-driven lip movements
        const speechPhoneme = (Math.sin(time * 16) + Math.cos(time * 26) + 1.8) * 0.5;
        mouthInner.scale.y = 0.2 + speechPhoneme * 1.5;
        mouthInner.scale.x = 1.0 + Math.sin(time * 12) * 0.3;
        upperLip.position.y = 0.015 + speechPhoneme * 0.02;
        lowerLip.position.y = -0.015 - speechPhoneme * 0.04;

        // Expressive Head Nods
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, Math.sin(time * 6) * 0.04, 0.1);
        headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, Math.sin(time * 3.5) * 0.03, 0.1);

        // Expressive Arm Gestures (Speaking gesticulation with right hand, left arm straight)
        rightArmGroup.rotation.x = THREE.MathUtils.lerp(rightArmGroup.rotation.x, -0.65 + Math.sin(time * 4) * 0.2, 0.1);
        rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 0.35 + Math.cos(time * 3) * 0.15, 0.1);
        leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.04 + Math.sin(time * 2) * 0.03, 0.1);
      } else if (curStatus === "listening") {
        // Subtle attentive nod & tilt
        mouthInner.scale.y = THREE.MathUtils.lerp(mouthInner.scale.y, 0.15, 0.1);
        upperLip.position.y = THREE.MathUtils.lerp(upperLip.position.y, 0.015, 0.1);
        lowerLip.position.y = THREE.MathUtils.lerp(lowerLip.position.y, -0.015, 0.1);

        headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, 0.12, 0.05);
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, Math.sin(time * 2) * 0.02, 0.08);

        // Relaxed arms straight at sides with natural clearance (no inward co vào trong)
        rightArmGroup.rotation.x = THREE.MathUtils.lerp(rightArmGroup.rotation.x, 0.06, 0.08);
        rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 0.04, 0.08);
        leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.04, 0.08);
      } else if (curStatus === "thinking") {
        // Pondering: Chin touch gesture
        mouthInner.scale.y = THREE.MathUtils.lerp(mouthInner.scale.y, 0.1, 0.1);
        upperLip.position.y = THREE.MathUtils.lerp(upperLip.position.y, 0.015, 0.1);
        lowerLip.position.y = THREE.MathUtils.lerp(lowerLip.position.y, -0.015, 0.1);

        // Fixed thinking tilt angle with gentle breathing wave (NO infinite += spin)
        headGroup.rotation.y = THREE.MathUtils.lerp(headGroup.rotation.y, 0.22 + Math.sin(time * 1.8) * 0.06, 0.06);
        headGroup.rotation.x = THREE.MathUtils.lerp(headGroup.rotation.x, -0.12, 0.06);
        headGroup.rotation.z = THREE.MathUtils.lerp(headGroup.rotation.z, 0.06, 0.06);

        // Right hand lifts towards chin in thoughtful pose
        rightArmGroup.rotation.x = THREE.MathUtils.lerp(rightArmGroup.rotation.x, -1.2, 0.08);
        rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 0.45, 0.08);
        rightArmGroup.rotation.y = THREE.MathUtils.lerp(rightArmGroup.rotation.y, 0.4, 0.08);
        leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.04, 0.08);
      } else {
        // Idle: Balanced posture & subtle swaying with arms hanging straight
        mouthInner.scale.y = THREE.MathUtils.lerp(mouthInner.scale.y, 0.15, 0.08);
        upperLip.position.y = THREE.MathUtils.lerp(upperLip.position.y, 0.015, 0.08);
        lowerLip.position.y = THREE.MathUtils.lerp(lowerLip.position.y, -0.015, 0.08);

        rightArmGroup.rotation.x = THREE.MathUtils.lerp(rightArmGroup.rotation.x, Math.sin(time * 1.8) * 0.04, 0.05);
        rightArmGroup.rotation.z = THREE.MathUtils.lerp(rightArmGroup.rotation.z, 0.04, 0.05);
        rightArmGroup.rotation.y = THREE.MathUtils.lerp(rightArmGroup.rotation.y, 0, 0.05);

        leftArmGroup.rotation.x = THREE.MathUtils.lerp(leftArmGroup.rotation.x, -Math.sin(time * 1.8) * 0.04, 0.05);
        leftArmGroup.rotation.z = THREE.MathUtils.lerp(leftArmGroup.rotation.z, -0.04, 0.05);
      }

      // Anatomical human neck rotation safety clamp (prevents any spin past biological range)
      headGroup.rotation.x = THREE.MathUtils.clamp(headGroup.rotation.x, -0.38, 0.38);
      headGroup.rotation.y = THREE.MathUtils.clamp(headGroup.rotation.y, -0.65, 0.65);
      headGroup.rotation.z = THREE.MathUtils.clamp(headGroup.rotation.z, -0.28, 0.28);

      renderer.render(scene, camera);
    };

    animate();

    // 6. Responsive Resize Handling
    const handleResize = () => {
      if (!container) return;
      width = container.clientWidth;
      height = container.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (interactivePointer) {
        window.removeEventListener("mousemove", handleMouseMove);
      }
      window.removeEventListener("resize", handleResize);
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [characterId, cameraDistance, interactivePointer]);

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full min-h-[480px] flex items-center justify-center overflow-hidden select-none ${className}`}
    />
  );
}
