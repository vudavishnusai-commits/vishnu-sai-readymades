"use client";

import React, { Component, Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { Product } from "@/lib/types";
import { getFabricTexture } from "@/lib/fabricTextures";
import { useDocumentVisible, useInViewport } from "@/lib/perf";

class CanvasBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function GarmentTurntable({
  preset,
  colorHex,
}: {
  preset: Product["model_preset"];
  colorHex: string;
}) {
  const ref = useRef<THREE.Group>(null);
  const bump = useMemo(() => {
    if (preset === "denim") return getFabricTexture("denim");
    if (preset === "kurta") return getFabricTexture("silk");
    if (preset === "blazer") return getFabricTexture("wool");
    return getFabricTexture("satin");
  }, [preset]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.34;
      ref.current.position.y = Math.sin(state.clock.elapsedTime * 1.35) * 0.04;
    }
  });

  const mainColor = colorHex || "#18181d";
  const isBottom = preset === "denim" || preset === "trousers";

  return (
    <group ref={ref} position={[0, -0.1, 0]}>
      <mesh position={[0, -1.35, 0]}>
        <cylinderGeometry args={[1.05, 1.18, 0.14, 48]} />
        <meshStandardMaterial color="#121216" metalness={0.85} roughness={0.25} />
      </mesh>
      <mesh position={[0, -1.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.06, 0.018, 12, 64]} />
        <meshStandardMaterial color="#f1d78a" metalness={1} roughness={0.16} />
      </mesh>

      {isBottom ? (
        <group position={[0, -0.15, 0]}>
          <mesh position={[0, 0.55, 0]}>
            <cylinderGeometry args={[0.42, 0.44, 0.46, 28]} />
            <meshStandardMaterial
              color={mainColor}
              roughness={0.74}
              metalness={0.08}
              bumpMap={bump ?? undefined}
              bumpScale={0.024}
            />
          </mesh>
          <mesh position={[-0.22, -0.35, 0]}>
            <cylinderGeometry args={[0.2, 0.16, 1.4, 24]} />
            <meshStandardMaterial
              color={mainColor}
              roughness={0.74}
              metalness={0.08}
              bumpMap={bump ?? undefined}
              bumpScale={0.024}
            />
          </mesh>
          <mesh position={[0.22, -0.35, 0]}>
            <cylinderGeometry args={[0.2, 0.16, 1.4, 24]} />
            <meshStandardMaterial
              color={mainColor}
              roughness={0.74}
              metalness={0.08}
              bumpMap={bump ?? undefined}
              bumpScale={0.024}
            />
          </mesh>
          <mesh position={[0, 0.72, 0.44]}>
            <boxGeometry args={[0.16, 0.11, 0.04]} />
            <meshStandardMaterial color="#e8c868" metalness={1} roughness={0.14} />
          </mesh>
        </group>
      ) : (
        <group position={[0, 0.12, 0]}>
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry
              args={[
                preset === "hoodie" ? 0.58 : 0.54,
                preset === "kurta" ? 0.62 : 0.44,
                preset === "kurta" ? 1.55 : 1.18,
                32,
              ]}
            />
            <meshStandardMaterial
              color={mainColor}
              roughness={preset === "kurta" ? 0.36 : 0.56}
              metalness={preset === "kurta" ? 0.28 : 0.18}
              bumpMap={bump ?? undefined}
              bumpScale={0.018}
            />
          </mesh>
          <mesh position={[0, 0.56, 0]} scale={[1.25, 0.5, 0.6]}>
            <sphereGeometry args={[0.58, 28, 20]} />
            <meshStandardMaterial
              color={mainColor}
              roughness={0.52}
              metalness={0.2}
              bumpMap={bump ?? undefined}
              bumpScale={0.015}
            />
          </mesh>
          <mesh position={[-0.66, 0.02, 0]} rotation={[0, 0, -0.14]}>
            <cylinderGeometry args={[0.15, 0.11, 1.05, 20]} />
            <meshStandardMaterial color={mainColor} roughness={0.56} metalness={0.18} />
          </mesh>
          <mesh position={[0.66, 0.02, 0]} rotation={[0, 0, 0.14]}>
            <cylinderGeometry args={[0.15, 0.11, 1.05, 20]} />
            <meshStandardMaterial color={mainColor} roughness={0.56} metalness={0.18} />
          </mesh>
          {[0.35, 0.12, -0.11, -0.34].map((y, idx) => (
            <mesh key={idx} position={[0, y, 0.49]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.028, 0.028, 0.02, 16]} />
              <meshStandardMaterial color="#f1d78a" metalness={1} roughness={0.14} />
            </mesh>
          ))}
          <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.21, 0.018, 12, 32]} />
            <meshStandardMaterial color="#e5c15d" metalness={1} roughness={0.18} />
          </mesh>
        </group>
      )}
    </group>
  );
}

export function Product3DShowcase({
  preset,
  colorHex,
  fallbackImage,
}: {
  preset: Product["model_preset"];
  colorHex: string;
  fallbackImage: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tabVisible = useDocumentVisible();
  const inView = useInViewport(containerRef, "80px");

  return (
    <CanvasBoundary
      fallback={
        <img
          src={fallbackImage}
          alt="Product preview"
          className="h-full w-full object-cover"
        />
      }
    >
      <div
        ref={containerRef}
        className="relative h-full w-full bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.16),#09090b_70%)]"
      >
        <Canvas
          frameloop={tabVisible && inView ? "always" : "demand"}
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.2, 4.1], fov: 40 }}
        >
          <ambientLight intensity={0.62} color="#fff7e6" />
          <directionalLight position={[4, 5, 4]} intensity={2.2} color="#ffefd2" />
          <pointLight position={[-3, 1, -2]} intensity={1.5} color="#d4af37" />
          <Suspense fallback={null}>
            <Environment resolution={128} frames={1}>
              <Lightformer
                form="rect"
                intensity={2.4}
                color="#fff3d6"
                position={[0, 5, 4]}
                scale={[8, 4, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={3.0}
                color="#f1d78a"
                position={[-5, 2, -2]}
                scale={[4, 6, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={1.8}
                color="#d4af37"
                position={[5, 1, 3]}
                scale={3.5}
                target={[0, 0, 0]}
              />
            </Environment>
            <GarmentTurntable preset={preset} colorHex={colorHex} />
            <ContactShadows frames={1} resolution={256} position={[0, -1.5, 0]} opacity={0.38} scale={4.2} blur={2} />
            <Sparkles count={30} scale={[4, 3, 4]} size={1.7} speed={0.28} color="#f1d78a" />
          </Suspense>
          <OrbitControls enableZoom={true} enablePan={false} minDistance={2.8} maxDistance={6} />
        </Canvas>
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-[#d4af37]/35 bg-black/70 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-[#f1d78a] backdrop-blur-md">
          Drag to rotate 360° • Scroll to zoom
        </div>
      </div>
    </CanvasBoundary>
  );
}
