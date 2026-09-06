"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface HangmanBalloonSceneProps {
  remainingLives: number;
  maxWrong: number;
  isWon: boolean;
  isLost: boolean;
}

const BALLOON_HEX_COLORS = [
  0xef4444, // Red
  0xf97316, // Orange
  0xf59e0b, // Amber
  0x10b981, // Emerald
  0x06b6d4, // Cyan
  0x3b82f6, // Blue
  0x8b5cf6, // Purple
];

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  life: number;
  maxLife: number;
}

export default function HangmanBalloonScene({
  remainingLives,
  maxWrong,
  isWon,
  isLost,
}: HangmanBalloonSceneProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const prevRemainingRef = useRef<number>(remainingLives);

  // References to communicate state into the render loop
  const stateRef = useRef({
    remainingLives,
    maxWrong,
    isWon,
    isLost,
  });

  useEffect(() => {
    stateRef.current = { remainingLives, maxWrong, isWon, isLost };
  }, [remainingLives, maxWrong, isWon, isLost]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let width = container.clientWidth || 320;
    let height = container.clientHeight || 280;

    // 1. Scene & Camera
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 5.2);

    // 2. Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.8);
    dirLight.position.set(3, 5, 4);
    scene.add(dirLight);

    const backLight = new THREE.DirectionalLight(0xbae6fd, 0.8);
    backLight.position.set(-3, -2, -3);
    scene.add(backLight);

    // 4. Procedural Clouds (Mây bay thật ngang màn hình)
    const clouds: { group: THREE.Group; speed: number; startX: number; endX: number }[] = [];
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.1,
      transparent: true,
      opacity: 0.85,
    });

    const createCloudGroup = (scale: number, y: number, z: number, speed: number) => {
      const group = new THREE.Group();
      const puffGeo = new THREE.SphereGeometry(1, 12, 12);

      // 5-6 overlapping puffs
      const puffs = [
        { x: 0, y: 0, z: 0, r: 0.6 },
        { x: 0.5, y: -0.1, z: 0.1, r: 0.5 },
        { x: -0.5, y: -0.1, z: -0.1, r: 0.5 },
        { x: 0.25, y: 0.25, z: 0, r: 0.45 },
        { x: -0.25, y: 0.2, z: 0.1, r: 0.4 },
      ];

      puffs.forEach((p) => {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(p.x, p.y, p.z);
        puff.scale.set(p.r, p.r * 0.75, p.r);
        group.add(puff);
      });

      group.scale.set(scale, scale, scale);
      group.position.set((Math.random() - 0.5) * 8, y, z);
      scene.add(group);

      clouds.push({
        group,
        speed,
        startX: 5,
        endX: -5,
      });
    };

    createCloudGroup(1.1, 1.6, -2.5, 0.003);
    createCloudGroup(0.8, 0.4, -1.8, 0.005);
    createCloudGroup(1.3, -1.0, -3.0, 0.002);
    createCloudGroup(0.7, 2.0, -2.0, 0.004);

    // 5. Main Character + Balloons Root Rig
    const rootRig = new THREE.Group();
    scene.add(rootRig);

    // Character Group (Cute stylized voyager character)
    const charGroup = new THREE.Group();
    charGroup.position.set(0, -0.65, 0);
    rootRig.add(charGroup);

    // Head
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a, // Soft warm skin/fur
      roughness: 0.5,
    });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 20), headMat);
    head.position.y = 0.4;
    charGroup.add(head);

    // Eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
    leftEye.position.set(-0.1, 0.42, 0.3);
    charGroup.add(leftEye);

    const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), eyeMat);
    rightEye.position.set(0.1, 0.42, 0.3);
    charGroup.add(rightEye);

    // Cheeks
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const leftBlush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), blushMat);
    leftBlush.scale.set(1, 0.5, 0.5);
    leftBlush.position.set(-0.16, 0.35, 0.28);
    charGroup.add(leftBlush);

    const rightBlush = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), blushMat);
    rightBlush.scale.set(1, 0.5, 0.5);
    rightBlush.position.set(0.16, 0.35, 0.28);
    charGroup.add(rightBlush);

    // Body (Jacket)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6, // Blue adventure coat
      roughness: 0.6,
    });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 16), bodyMat);
    body.position.y = 0.05;
    charGroup.add(body);

    // Scarf
    const scarfMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b, // Amber scarf
      roughness: 0.4,
    });
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.06, 12, 20), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 0.23;
    charGroup.add(scarf);

    // Scarf tail that blows in the wind
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.03), scarfMat);
    scarfTail.position.set(-0.18, 0.1, -0.05);
    scarfTail.rotation.z = 0.4;
    charGroup.add(scarfTail);

    // Arms reaching up to hold strings
    const armMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 });
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 10), armMat);
    leftArm.position.set(-0.25, 0.22, 0);
    leftArm.rotation.z = 0.7;
    charGroup.add(leftArm);

    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.38, 10), armMat);
    rightArm.position.set(0.25, 0.22, 0);
    rightArm.rotation.z = -0.7;
    charGroup.add(rightArm);

    // Hands
    const handMat = new THREE.MeshStandardMaterial({ color: 0xfde68a });
    const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), handMat);
    leftHand.position.set(-0.36, 0.34, 0);
    charGroup.add(leftHand);

    const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), handMat);
    rightHand.position.set(0.36, 0.34, 0);
    charGroup.add(rightHand);

    // Legs dangling
    const legMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), legMat);
    leftLeg.position.set(-0.12, -0.3, 0);
    charGroup.add(leftLeg);

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 10), legMat);
    rightLeg.position.set(0.12, -0.3, 0);
    charGroup.add(rightLeg);

    // 6. Balloons Cluster Rig
    interface BalloonObject {
      id: number;
      group: THREE.Group;
      mesh: THREE.Mesh;
      stringLine: THREE.Line;
      basePos: THREE.Vector3;
      phase: number;
      popped: boolean;
    }

    const balloons: BalloonObject[] = [];
    const balloonGeo = new THREE.SphereGeometry(0.36, 24, 24);
    // Stretch to balloon egg shape
    balloonGeo.scale(1, 1.25, 1);

    const knotGeo = new THREE.ConeGeometry(0.06, 0.08, 8);
    knotGeo.rotateX(Math.PI);

    // Center where character's hands hold the strings
    const handAttachPos = new THREE.Vector3(0, -0.32, 0);

    const totalBalloons = maxWrong;
    for (let i = 0; i < totalBalloons; i++) {
      const bGroup = new THREE.Group();
      const colorHex = BALLOON_HEX_COLORS[i % BALLOON_HEX_COLORS.length];

      const bMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.25,
        metalness: 0.1,
      });

      const bMesh = new THREE.Mesh(balloonGeo, bMat);
      bGroup.add(bMesh);

      // Knot at bottom of balloon
      const knotMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.5 });
      const knot = new THREE.Mesh(knotGeo, knotMat);
      knot.position.y = -0.45;
      bGroup.add(knot);

      // Calculate spread position in cluster
      const angle = ((i - (totalBalloons - 1) / 2) / totalBalloons) * 1.5;
      const radius = 0.95 + (i % 2 === 0 ? 0.25 : 0);
      const bx = Math.sin(angle) * radius;
      const by = 1.0 + Math.cos(angle) * 0.45 + (i % 3 === 0 ? 0.2 : 0);
      const bz = (i % 2 === 0 ? 0.2 : -0.2);

      const basePos = new THREE.Vector3(bx, by, bz);
      bGroup.position.copy(basePos);
      rootRig.add(bGroup);

      // String line from balloon knot to hand attach point
      const stringPoints = [new THREE.Vector3(0, -0.45, 0), handAttachPos.clone().sub(basePos)];
      const stringGeo = new THREE.BufferGeometry().setFromPoints(stringPoints);
      const stringMat = new THREE.LineBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.65,
      });
      const stringLine = new THREE.Line(stringGeo, stringMat);
      bGroup.add(stringLine);

      balloons.push({
        id: i,
        group: bGroup,
        mesh: bMesh,
        stringLine,
        basePos,
        phase: Math.random() * Math.PI * 2,
        popped: false,
      });
    }

    // 7. Confetti Particle System for Balloon Pops
    const particles: Particle[] = [];
    const confettiGeo = new THREE.PlaneGeometry(0.06, 0.06);

    const spawnPopParticles = (origin: THREE.Vector3, colorHex: number) => {
      const count = 32;
      for (let p = 0; p < count; p++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(confettiGeo, mat);
        mesh.position.copy(origin);
        scene.add(mesh);

        const angle = Math.random() * Math.PI * 2;
        const elevation = (Math.random() - 0.3) * Math.PI;
        const speed = 0.05 + Math.random() * 0.08;

        particles.push({
          mesh,
          vx: Math.cos(elevation) * Math.cos(angle) * speed,
          vy: Math.sin(elevation) * speed + 0.04,
          vz: Math.cos(elevation) * Math.sin(angle) * speed,
          rotX: (Math.random() - 0.5) * 0.3,
          rotY: (Math.random() - 0.5) * 0.3,
          life: 0,
          maxLife: 45 + Math.random() * 25,
        });
      }
    };

    // 8. Animation & Physics State
    let animId: number;
    let clock = new THREE.Clock();
    let fallVelocity = 0;
    let rootY = 0;
    let rootRotZ = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();
      const { remainingLives: curRemaining, isWon: curWon, isLost: curLost } = stateRef.current;

      // Check if a balloon popped
      if (curRemaining < prevRemainingRef.current) {
        // Find newly popped balloons
        for (let i = curRemaining; i < prevRemainingRef.current; i++) {
          if (balloons[i] && !balloons[i].popped) {
            balloons[i].popped = true;
            balloons[i].group.visible = false;
            // Spawn explosion at balloon world position
            const worldPos = new THREE.Vector3();
            balloons[i].group.getWorldPosition(worldPos);
            const color = BALLOON_HEX_COLORS[i % BALLOON_HEX_COLORS.length];
            spawnPopParticles(worldPos, color);
          }
        }
      } else if (curRemaining > prevRemainingRef.current) {
        // Reset or restored
        balloons.forEach((b, idx) => {
          b.popped = idx >= curRemaining;
          b.group.visible = !b.popped;
        });
      }
      prevRemainingRef.current = curRemaining;

      // Update Clouds (Mây bay qua màn hình)
      clouds.forEach((cloud) => {
        cloud.group.position.x -= cloud.speed;
        if (cloud.group.position.x < cloud.endX) {
          cloud.group.position.x = cloud.startX;
        }
      });

      // Update Confetti Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life++;
        p.mesh.position.x += p.vx;
        p.mesh.position.y += p.vy;
        p.mesh.position.z += p.vz;
        p.vy -= 0.0025; // gravity
        p.mesh.rotation.x += p.rotX;
        p.mesh.rotation.y += p.rotY;

        const progress = p.life / p.maxLife;
        (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - progress);

        if (p.life >= p.maxLife) {
          scene.remove(p.mesh);
          p.mesh.geometry.dispose();
          (p.mesh.material as THREE.Material).dispose();
          particles.splice(i, 1);
        }
      }

      // Update Root & Character Motion based on state
      if (curLost) {
        // Falling down rapidly (hết bóng bay -> rơi xuống!)
        fallVelocity += 0.006;
        rootY -= fallVelocity;
        rootRotZ += 0.04;
        rootRig.position.y = Math.max(-4.5, rootY);
        rootRig.rotation.z = rootRotZ;
        charGroup.rotation.x = 0.6; // panic tilt
      } else if (curWon) {
        // Flying up happily into the clouds!
        rootY += 0.018;
        rootRig.position.y = rootY;
        rootRig.position.x = Math.sin(elapsedTime * 3) * 0.15;
        charGroup.rotation.y = Math.sin(elapsedTime * 4) * 0.2; // happy wiggle
      } else {
        // Normal gentle floating & bobbing in the wind
        rootY = Math.sin(elapsedTime * 1.8) * 0.12;
        rootRig.position.y = rootY;
        rootRig.position.x = Math.cos(elapsedTime * 1.2) * 0.06;
        rootRig.rotation.z = Math.sin(elapsedTime * 1.2) * 0.04;

        // Scarf flapping
        scarfTail.rotation.z = 0.4 + Math.sin(elapsedTime * 8) * 0.2;
        leftLeg.rotation.x = Math.sin(elapsedTime * 2.5) * 0.1;
        rightLeg.rotation.x = -Math.sin(elapsedTime * 2.5) * 0.1;
      }

      // Balloon sway physics
      balloons.forEach((b) => {
        if (b.popped) return;
        const swayY = Math.sin(elapsedTime * 2.2 + b.phase) * 0.05;
        const swayX = Math.cos(elapsedTime * 1.6 + b.phase) * 0.05;
        b.group.position.set(b.basePos.x + swayX, b.basePos.y + swayY, b.basePos.z);
        b.group.rotation.z = Math.sin(elapsedTime * 2 + b.phase) * 0.08;
      });

      renderer.render(scene, camera);
    };

    animate();

    // 9. Resize handler
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth || 320;
      const newHeight = container.clientHeight || 280;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // 10. Cleanup
    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [maxWrong]);

  return (
    <div className="relative w-full h-[260px] sm:h-[300px] flex items-center justify-center overflow-hidden select-none">
      {/* Dynamic Sky Backdrop with soft animated gradient */}
      <div className="absolute inset-0 bg-gradient-to-b from-sky-100/80 via-sky-50/50 to-white/90 dark:from-sky-950/40 dark:via-slate-900/60 dark:to-slate-900 pointer-events-none" />

      {/* 3D Three.js Container */}
      <div ref={mountRef} className="w-full h-full relative z-10" />

      {/* Status Pill in corner */}
      <div className="absolute bottom-2 inset-x-0 z-20 flex justify-center pointer-events-none">
        <span
          className={`text-[11px] font-black px-3 py-1 rounded-full shadow-xs backdrop-blur-md transition-all ${
            isWon
              ? "bg-emerald-500/90 text-white animate-bounce"
              : isLost
                ? "bg-rose-500/90 text-white"
                : remainingLives <= 2
                  ? "bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 animate-pulse"
                  : "bg-white/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700/60"
          }`}
        >
          {isWon
            ? "🎉 Chúc mừng! Bay vút lên trời xanh!"
            : isLost
              ? "💥 Hết bóng! Rơi tự do rồi!"
              : remainingLives === 1
                ? "⚠️ Nguy cấp! Chỉ còn 1 quả bóng duy nhất!"
                : `🎈 Còn ${remainingLives}/${maxWrong} quả bóng`}
        </span>
      </div>
    </div>
  );
}
