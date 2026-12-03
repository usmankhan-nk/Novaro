'use client';

import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { DEFAULT_HERO_CONFIG } from '@/config/hero';
import type { HeroConfig } from '@/types/hero';

interface DragState {
  active: boolean;
  x: number;
  y: number;
  rotY: number;
  rotX: number;
}

interface PointerState {
  x: number;
  y: number;
}

function Lighting({ preset }: { preset: HeroConfig['lightingPreset'] }) {
  if (preset === 'cool') {
    return (
      <>
        <ambientLight intensity={0.9} color="#eef4ff" />
        <directionalLight position={[5, 7, 5]} intensity={2.2} color="#ffffff" />
        <directionalLight position={[-4, 2, -3]} intensity={1.1} color="#9ec5ff" />
        <spotLight position={[0, 6, 3]} intensity={2.2} angle={0.55} penumbra={0.8} color="#dbeafe" />
      </>
    );
  }

  if (preset === 'warm') {
    return (
      <>
        <ambientLight intensity={0.85} color="#fff4e8" />
        <directionalLight position={[5, 7, 5]} intensity={2.3} color="#fff7ed" />
        <directionalLight position={[-4, 2, -3]} intensity={1.0} color="#f5cba7" />
        <spotLight position={[0, 6, 3]} intensity={2.1} angle={0.55} penumbra={0.8} color="#ffe2c2" />
      </>
    );
  }

  return (
    <>
      <ambientLight intensity={0.8} />
      <directionalLight position={[5, 8, 5]} intensity={2.5} color="#FFFFFF" />
      <directionalLight position={[-5, -2, -3]} intensity={1.2} color="#C0C0C0" />
      <spotLight position={[0, 5, 2]} intensity={3} angle={0.6} penumbra={0.8} color="#E5E5E5" />
    </>
  );
}

function PlaceholderModel() {
  const leather = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f5f5f5', roughness: 0.34, metalness: 0.08, clearcoat: 0.35, clearcoatRoughness: 0.4 }), []);
  const sole = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d9d9d9', roughness: 0.55, metalness: 0.1 }), []);
  const accent = useMemo(() => new THREE.MeshStandardMaterial({ color: '#bfc3c7', roughness: 0.25, metalness: 0.45 }), []);
  const lace = useMemo(() => new THREE.MeshStandardMaterial({ color: '#efefef', roughness: 0.7, metalness: 0.02 }), []);

  useEffect(() => {
    return () => {
      leather.dispose();
      sole.dispose();
      accent.dispose();
      lace.dispose();
    };
  }, [leather, sole, accent, lace]);

  return (
    <group position={[0, -0.15, 0]} rotation={[0.08, -0.55, 0.08]} scale={1.05}>
      <mesh position={[0, -0.62, 0]} material={sole}>
        <boxGeometry args={[3.1, 0.28, 1.22]} />
      </mesh>
      <mesh position={[0.05, -0.44, 0]} material={accent}>
        <boxGeometry args={[2.95, 0.1, 1.15]} />
      </mesh>
      <mesh position={[-0.15, -0.08, 0]} material={leather}>
        <boxGeometry args={[2.45, 0.62, 1.02]} />
      </mesh>
      <mesh position={[1.02, -0.24, 0]} rotation={[0, 0, -0.22]} material={leather}>
        <boxGeometry args={[0.95, 0.5, 1.0]} />
      </mesh>
      <mesh position={[-1.05, 0.28, 0]} rotation={[0, 0, 0.22]} material={leather}>
        <cylinderGeometry args={[0.48, 0.56, 0.72, 24]} />
      </mesh>
      <mesh position={[-1.1, 0.63, 0]} material={leather}>
        <torusGeometry args={[0.4, 0.07, 12, 28, Math.PI]} />
      </mesh>
      <mesh position={[0.34, 0.18, 0]} rotation={[0, 0, -0.18]} material={leather}>
        <boxGeometry args={[1.18, 0.18, 0.92]} />
      </mesh>
      {[-0.02, 0.16, 0.34, 0.52].map((x, index) => (
        <mesh key={x} position={[x, 0.24 - index * 0.01, 0]} rotation={[Math.PI / 2, 0, 0.12]} material={lace}>
          <torusGeometry args={[0.14, 0.018, 8, 20]} />
        </mesh>
      ))}
      {[-0.48, -0.2, 0.08, 0.36].map((x) => (
        <group key={`stitch-${x}`}>
          <mesh position={[x, -0.08, 0.515]} material={accent}>
            <boxGeometry args={[0.16, 0.012, 0.005]} />
          </mesh>
          <mesh position={[x, -0.08, -0.515]} material={accent}>
            <boxGeometry args={[0.16, 0.012, 0.005]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0.1, 0.02, 0.53]} material={accent}>
        <boxGeometry args={[1.3, 0.06, 0.02]} />
      </mesh>
      <mesh position={[0.1, 0.02, -0.53]} material={accent}>
        <boxGeometry args={[1.3, 0.06, 0.02]} />
      </mesh>
    </group>
  );
}

function LoadedModel({ url }: { url: string }) {
  const gltf = useGLTF(url);
  const scene = useMemo(() => {
    const cloned = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
    const scale = 2.7 / maxDim;
    cloned.position.sub(center);
    cloned.scale.setScalar(scale);
    cloned.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = false;
        mesh.receiveShadow = false;
      }
    });
    return cloned;
  }, [gltf.scene]);

  return <primitive object={scene} />;
}

function RotatingContent({
  config,
  isMobile,
  dragRef,
  pointerRef,
}: {
  config: HeroConfig;
  isMobile: boolean;
  dragRef: React.RefObject<DragState>;
  pointerRef: React.RefObject<PointerState>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;
    const speed = Math.max(0.05, config.rotationSpeed || DEFAULT_HERO_CONFIG.rotationSpeed);
    const t = state.clock.elapsedTime;

    if (config.rotationBehavior === 'continuous') {
      dragRef.current.rotY += delta * speed;
    } else if (config.rotationBehavior === 'alternate') {
      dragRef.current.rotY = Math.sin(t * speed) * 0.65;
    }

    const pointerTargetX = config.mouseInteraction ? pointerRef.current.y * 0.18 : 0;
    const pointerTargetY = config.mouseInteraction ? pointerRef.current.x * 0.22 : 0;

    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, dragRef.current.rotX + pointerTargetX + 0.12, 0.08);
    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, dragRef.current.rotY + pointerTargetY, 0.08);
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, config.mouseInteraction ? -pointerRef.current.x * 0.06 : 0, 0.08);
    group.position.y = Math.sin(t * 1.2) * (isMobile ? 0.03 : 0.05);
  });

  return (
    <>
      <Lighting preset={config.lightingPreset} />
      <Suspense fallback={null}>
        <group ref={groupRef}>
          {config.modelUrl ? <LoadedModel url={config.modelUrl} /> : <PlaceholderModel />}
        </group>
        {!(isMobile && config.mobileOptimized) && (
          <ContactShadows position={[0, -1.15, 0]} opacity={0.35} scale={8} blur={2.2} far={3.2} />
        )}
      </Suspense>
    </>
  );
}

export function AnimatedModel({ config, isMobile }: { config: HeroConfig; isMobile: boolean }) {
  const dragRef = useRef<DragState>({ active: false, x: 0, y: 0, rotY: 0, rotX: 0 });
  const pointerRef = useRef<PointerState>({ x: 0, y: 0 });

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!config.mouseInteraction) return;
    dragRef.current.active = true;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect) {
      pointerRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      pointerRef.current.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    }
    if (!dragRef.current.active || !config.mouseInteraction) return;
    const dx = event.clientX - dragRef.current.x;
    const dy = event.clientY - dragRef.current.y;
    dragRef.current.x = event.clientX;
    dragRef.current.y = event.clientY;
    dragRef.current.rotY += dx * 0.008;
    dragRef.current.rotX += dy * 0.004;
    dragRef.current.rotX = THREE.MathUtils.clamp(dragRef.current.rotX, -0.55, 0.55);
  };

  return (
    <div
      className="w-full h-full"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerLeave={onPointerUp}
      onPointerMove={onPointerMove}
    >
      <Canvas
        camera={{ position: [0, 0.9, 5.2], fov: 42 }}
        dpr={isMobile && config.mobileOptimized ? [1, 1.25] : [1, 2]}
        gl={{ antialias: !(isMobile && config.mobileOptimized), alpha: true, powerPreference: 'high-performance' }}
      >
        <RotatingContent config={config} isMobile={isMobile} dragRef={dragRef} pointerRef={pointerRef} />
      </Canvas>
    </div>
  );
}
