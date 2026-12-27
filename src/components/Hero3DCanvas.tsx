"use client";

import React, { Component, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Float, Lightformer, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { getFabricTexture } from "@/lib/fabricTextures";
import {
  useDocumentVisible,
  useInViewport,
  type PerfProfile,
} from "@/lib/perf";

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

/**
 * Centerpiece Tailored Tuxedo Blazer with woven wool texture, satin peak lapels & gold hardware.
 */
function TailoredBlazer({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const woolTex = useMemo(() => getFabricTexture("wool"), []);
  const satinTex = useMemo(() => getFabricTexture("satin"), []);
  const goldTex = useMemo(() => getFabricTexture("gold"), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = Math.sin(t * 0.42) * 0.28 + t * 0.12;
    ref.current.position.y = position[1] + Math.sin(t * 1.05) * 0.065;
  });

  return (
    <group ref={ref} position={position}>
      {/* Sculpted blazer torso */}
      <mesh position={[0, 0.08, 0]}>
        <cylinderGeometry args={[0.64, 0.45, 1.48, 32]} />
        <meshStandardMaterial
          color="#131317"
          roughness={0.62}
          metalness={0.18}
          bumpMap={woolTex ?? undefined}
          bumpScale={0.018}
        />
      </mesh>
      {/* Lower tailored skirt flare */}
      <mesh position={[0, -0.76, 0]}>
        <cylinderGeometry args={[0.45, 0.56, 0.42, 32]} />
        <meshStandardMaterial
          color="#101014"
          roughness={0.66}
          metalness={0.16}
          bumpMap={woolTex ?? undefined}
          bumpScale={0.016}
        />
      </mesh>
      {/* Architectural padded shoulders */}
      <mesh position={[0, 0.75, 0]} scale={[1.3, 0.52, 0.62]}>
        <sphereGeometry args={[0.68, 32, 24]} />
        <meshStandardMaterial
          color="#16161b"
          roughness={0.58}
          metalness={0.22}
          bumpMap={woolTex ?? undefined}
          bumpScale={0.015}
        />
      </mesh>
      {/* Sleeves */}
      <mesh position={[-0.79, 0.05, 0.02]} rotation={[0.05, 0, -0.14]}>
        <cylinderGeometry args={[0.175, 0.125, 1.32, 22]} />
        <meshStandardMaterial
          color="#121216"
          roughness={0.62}
          metalness={0.18}
          bumpMap={woolTex ?? undefined}
          bumpScale={0.015}
        />
      </mesh>
      <mesh position={[0.79, 0.05, 0.02]} rotation={[0.05, 0, 0.14]}>
        <cylinderGeometry args={[0.175, 0.125, 1.32, 22]} />
        <meshStandardMaterial
          color="#121216"
          roughness={0.62}
          metalness={0.18}
          bumpMap={woolTex ?? undefined}
          bumpScale={0.015}
        />
      </mesh>

      {/* Gold cufflinks */}
      {[-0.86, 0.86].map((x, idx) => (
        <mesh key={idx} position={[x, -0.49, 0.11]}>
          <sphereGeometry args={[0.026, 12, 12]} />
          <meshStandardMaterial
            color="#f3da8e"
            metalness={1}
            roughness={0.16}
            bumpMap={goldTex ?? undefined}
            bumpScale={0.008}
          />
        </mesh>
      ))}

      {/* Champagne inner silk V-front */}
      <mesh position={[0, 0.48, 0.44]} rotation={[-0.14, 0, 0]}>
        <coneGeometry args={[0.25, 0.72, 4]} />
        <meshStandardMaterial
          color="#ead7a6"
          metalness={0.38}
          roughness={0.3}
          bumpMap={satinTex ?? undefined}
          bumpScale={0.01}
        />
      </mesh>

      {/* Silk-satin peak lapels */}
      <mesh position={[-0.22, 0.39, 0.48]} rotation={[0.08, -0.22, -0.28]}>
        <boxGeometry args={[0.2, 0.94, 0.06]} />
        <meshStandardMaterial
          color="#23232c"
          metalness={0.68}
          roughness={0.2}
          bumpMap={satinTex ?? undefined}
          bumpScale={0.01}
        />
      </mesh>
      <mesh position={[0.22, 0.39, 0.48]} rotation={[0.08, 0.22, 0.28]}>
        <boxGeometry args={[0.2, 0.94, 0.06]} />
        <meshStandardMaterial
          color="#23232c"
          metalness={0.68}
          roughness={0.2}
          bumpMap={satinTex ?? undefined}
          bumpScale={0.01}
        />
      </mesh>

      {/* Gold lapel pin */}
      <mesh position={[0.28, 0.59, 0.52]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.042, 0.012, 12, 24]} />
        <meshStandardMaterial
          color="#f7e2a0"
          metalness={1}
          roughness={0.12}
          emissive="#c99c22"
          emissiveIntensity={0.65}
        />
      </mesh>

      {/* Signature metallic buttons */}
      {[-0.06, -0.3].map((y, idx) => (
        <mesh key={idx} position={[0.04, y, 0.49]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.036, 0.036, 0.02, 20]} />
          <meshStandardMaterial
            color="#e9c868"
            metalness={1}
            roughness={0.14}
            bumpMap={goldTex ?? undefined}
            bumpScale={0.008}
          />
        </mesh>
      ))}

      {/* Collar & gold finial */}
      <mesh position={[0, 1.07, 0]}>
        <cylinderGeometry args={[0.15, 0.2, 0.22, 22]} />
        <meshStandardMaterial color="#0e0e11" metalness={0.45} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <sphereGeometry args={[0.088, 22, 22]} />
        <meshStandardMaterial
          color="#d4af37"
          metalness={1}
          roughness={0.16}
          emissive="#8a6814"
          emissiveIntensity={0.32}
        />
      </mesh>
    </group>
  );
}

/**
 * Floating Champagne Satin Dress Shirt (left midground on Desktop & Laptop).
 */
function FloatingDressShirt({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const satinTex = useMemo(() => getFabricTexture("satin"), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = t * 0.26 + 0.6;
    ref.current.position.y = position[1] + Math.sin(t * 1.25 + 1.1) * 0.1;
  });

  return (
    <group ref={ref} position={position} scale={0.62}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.52, 0.44, 1.26, 26]} />
        <meshStandardMaterial
          color="#dfd0a8"
          roughness={0.32}
          metalness={0.32}
          bumpMap={satinTex ?? undefined}
          bumpScale={0.015}
        />
      </mesh>
      <mesh position={[0, 0.62, 0]} scale={[1.25, 0.46, 0.56]}>
        <sphereGeometry args={[0.56, 24, 18]} />
        <meshStandardMaterial
          color="#e8dbb8"
          roughness={0.28}
          metalness={0.35}
          bumpMap={satinTex ?? undefined}
          bumpScale={0.012}
        />
      </mesh>
      <mesh position={[-0.64, 0.04, 0]} rotation={[0, 0, -0.2]}>
        <cylinderGeometry args={[0.145, 0.11, 1.1, 18]} />
        <meshStandardMaterial color="#dacaa0" roughness={0.32} metalness={0.3} />
      </mesh>
      <mesh position={[0.64, 0.04, 0]} rotation={[0, 0, 0.2]}>
        <cylinderGeometry args={[0.145, 0.11, 1.1, 18]} />
        <meshStandardMaterial color="#dacaa0" roughness={0.32} metalness={0.3} />
      </mesh>
      {/* Spread collar ring */}
      <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.21, 0.032, 10, 26]} />
        <meshStandardMaterial color="#efe3c5" roughness={0.25} metalness={0.3} />
      </mesh>
      {/* Gold button placket */}
      {[0.48, 0.22, -0.04, -0.3].map((y, idx) => (
        <mesh key={idx} position={[0, y, 0.49]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
          <meshStandardMaterial color="#d4af37" metalness={1} roughness={0.18} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Floating Selvedge Indigo-Black Denim Jeans (right midground on Desktop & Laptop).
 */
function FloatingSelvedgeJeans({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const denimTex = useMemo(() => getFabricTexture("denim"), []);

  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = -t * 0.22 - 0.5;
    ref.current.position.y = position[1] + Math.sin(t * 1.15 + 2.4) * 0.095;
  });

  return (
    <group ref={ref} position={position} scale={0.62}>
      {/* Waistband */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.45, 0.46, 0.48, 24]} />
        <meshStandardMaterial
          color="#171d29"
          roughness={0.78}
          metalness={0.1}
          bumpMap={denimTex ?? undefined}
          bumpScale={0.028}
        />
      </mesh>
      {/* Left leg */}
      <mesh position={[-0.22, -0.32, 0]}>
        <cylinderGeometry args={[0.21, 0.165, 1.44, 22]} />
        <meshStandardMaterial
          color="#151b26"
          roughness={0.8}
          metalness={0.08}
          bumpMap={denimTex ?? undefined}
          bumpScale={0.028}
        />
      </mesh>
      {/* Right leg */}
      <mesh position={[0.22, -0.32, 0]}>
        <cylinderGeometry args={[0.21, 0.165, 1.44, 22]} />
        <meshStandardMaterial
          color="#151b26"
          roughness={0.8}
          metalness={0.08}
          bumpMap={denimTex ?? undefined}
          bumpScale={0.028}
        />
      </mesh>
      {/* Gold belt ring & buckle */}
      <mesh position={[0, 0.78, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.455, 0.018, 10, 32]} />
        <meshStandardMaterial color="#d4af37" metalness={0.95} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.78, 0.46]}>
        <boxGeometry args={[0.15, 0.1, 0.035]} />
        <meshStandardMaterial color="#f1d78a" metalness={1} roughness={0.14} />
      </mesh>
      {/* Subtle gold selvedge rivets */}
      {[-0.3, 0.3].map((x, idx) => (
        <mesh key={idx} position={[x, 0.56, 0.36]}>
          <sphereGeometry args={[0.026, 10, 10]} />
          <meshStandardMaterial color="#e8c868" metalness={1} roughness={0.16} />
        </mesh>
      ))}
    </group>
  );
}

function HeroShowcaseScene({
  profile,
  dragOffset,
}: {
  profile: PerfProfile;
  dragOffset: React.MutableRefObject<{ x: number; y: number }>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringARef = useRef<THREE.Mesh>(null);
  const ringBRef = useRef<THREE.Mesh>(null);
  const { pointer, camera } = useThree();

  const ribbonCurve = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.cos(t) * 2.15,
          Math.sin(t * 2) * 0.42 + 0.12,
          Math.sin(t) * 1.4
        )
      );
    }
    return new THREE.CatmullRomCurve3(pts, true);
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const targetX = profile.isTouch ? dragOffset.current.x : pointer.x;
    const targetY = profile.isTouch ? dragOffset.current.y : pointer.y;

    if (groupRef.current) {
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetX * 0.44 + Math.sin(t * 0.22) * 0.08,
        delta * 2.4
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -targetY * 0.14,
        delta * 2.2
      );
    }

    // Subtle cinematic camera breathing on desktop/laptop
    if (!profile.isTouch) {
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX * 0.28, delta * 1.5);
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        0.34 + Math.sin(t * 0.35) * 0.08 + targetY * 0.12,
        delta * 1.5
      );
      camera.lookAt(0.85, -0.05, 0);
    } else {
      camera.lookAt(0, -0.05, 0);
    }

    if (ringARef.current) {
      ringARef.current.rotation.z = t * 0.2;
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.z = -t * 0.16;
      ringBRef.current.rotation.x = Math.PI * 0.42 + Math.sin(t * 0.32) * 0.07;
    }
  });

  const basePos: [number, number, number] = profile.enableFullTrio
    ? [1.28, -0.22, 0]
    : [0, -0.26, -0.4];

  return (
    <group ref={groupRef} position={basePos}>
      {/* Illuminated obsidian & gold plinth */}
      <mesh position={[0, -1.78, 0]}>
        <cylinderGeometry args={[1.65, 1.88, 0.22, 48]} />
        <meshStandardMaterial color="#111115" metalness={0.82} roughness={0.26} />
      </mesh>
      <mesh position={[0, -1.66, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.66, 0.026, 12, 72]} />
        <meshStandardMaterial
          color="#f1d78a"
          metalness={1}
          roughness={0.16}
          emissive="#a87f1e"
          emissiveIntensity={0.5}
        />
      </mesh>

      {/* Brass mannequin stand */}
      <mesh position={[0, -1.16, 0]}>
        <cylinderGeometry args={[0.044, 0.058, 1.15, 20]} />
        <meshStandardMaterial color="#d4af37" metalness={0.96} roughness={0.2} />
      </mesh>
      <mesh position={[0, -1.55, 0]}>
        <cylinderGeometry args={[0.38, 0.44, 0.08, 28]} />
        <meshStandardMaterial color="#c9a230" metalness={0.94} roughness={0.22} />
      </mesh>

      {/* Centerpiece Blazer */}
      <TailoredBlazer position={[0, 0.12, 0]} />

      {/* Trio Garments on Laptops & Desktops */}
      {profile.enableFullTrio && (
        <>
          <FloatingDressShirt position={[-1.95, 0.38, -0.85]} />
          <FloatingSelvedgeJeans position={[1.9, -0.05, -0.9]} />
        </>
      )}

      {/* Orbiting Metallic Gold Architectural Halo Rings */}
      <mesh ref={ringARef} position={[0, 0.15, 0]} rotation={[Math.PI * 0.36, 0.28, 0]}>
        <torusGeometry args={[1.96, 0.013, 12, 96]} />
        <meshStandardMaterial
          color="#f1d78a"
          metalness={1}
          roughness={0.14}
          emissive="#a87f1e"
          emissiveIntensity={0.44}
        />
      </mesh>
      <mesh ref={ringBRef} position={[0, 0.25, 0]} rotation={[Math.PI * 0.42, -0.45, 0]}>
        <torusGeometry args={[2.38, 0.008, 10, 96]} />
        <meshStandardMaterial
          color="#d4af37"
          metalness={1}
          roughness={0.22}
          transparent
          opacity={0.72}
        />
      </mesh>

      {/* Flowing Golden Silk Ribbon Path (Desktop/Laptop only) */}
      {profile.enableFullTrio && (
        <mesh>
          <tubeGeometry args={[ribbonCurve, 84, 0.011, 8, true]} />
          <meshStandardMaterial
            color="#f6e09a"
            metalness={0.95}
            roughness={0.18}
            emissive="#c49422"
            emissiveIntensity={0.48}
          />
        </mesh>
      )}

      {/* Floating minimalist gold diamond accents */}
      <Float speed={2} rotationIntensity={0.45} floatIntensity={0.55}>
        <mesh position={[-1.65, 1.15, 0.55]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color="#f1d78a" metalness={1} roughness={0.14} />
        </mesh>
      </Float>
      {profile.enableFullTrio && (
        <Float speed={1.7} rotationIntensity={0.55} floatIntensity={0.65}>
          <mesh position={[1.82, 0.92, -0.35]}>
            <octahedronGeometry args={[0.085, 0]} />
            <meshStandardMaterial color="#d4af37" metalness={1} roughness={0.18} />
          </mesh>
        </Float>
      )}

      {/* Soft grounding shadow baked once on capable Desktop PCs */}
      {profile.enableShadows && (
        <ContactShadows
          frames={1}
          resolution={256}
          position={[0, -1.89, 0]}
          opacity={0.45}
          scale={7}
          blur={2.4}
          far={4}
          color="#000000"
        />
      )}
    </group>
  );
}

function StaticHeroFallback() {
  return (
    <div className="relative h-full w-full overflow-hidden">
      <img
        src="/images/lookbook-banner.jpg"
        alt="Vishnu Sai Readymades Luxury Collection Showcase"
        fetchPriority="high"
        className="h-full w-full object-cover object-center opacity-55 scale-105"
      />
      <div className="pointer-events-none absolute right-[12%] top-[22%] h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(212,175,55,0.2),transparent_70%)] blur-3xl animate-drift-gold" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#070707] via-[#070707]/65 to-[#070707]/35" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070707] via-transparent to-[#070707]/60" />
    </div>
  );
}

export function Hero3DCanvas({
  lowPower,
  perfProfile,
}: {
  lowPower?: boolean;
  perfProfile?: PerfProfile;
}) {
  const [mounted, setMounted] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const touchAnchor = useRef<{ x: number; y: number } | null>(null);

  const tabVisible = useDocumentVisible();
  const inViewport = useInViewport(containerRef, "120px");

  useEffect(() => {
    setMounted(true);
  }, []);

  const effectiveProfile: PerfProfile = perfProfile ?? {
    quality: lowPower ? "reduced" : "balanced",
    tier: lowPower ? "low" : "high",
    enable3D: !lowPower,
    isTouch: false,
    particleCount: lowPower ? 0 : 46,
    maxDpr: 1.4,
    enableShadows: false,
    enableFullTrio: !lowPower,
    enableTilt: !lowPower,
    reducedMotion: Boolean(lowPower),
  };

  if (!mounted || !effectiveProfile.enable3D) {
    return <StaticHeroFallback />;
  }

  const activeRendering = tabVisible && inViewport;

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      touchAnchor.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (!touchAnchor.current || e.touches.length !== 1) return;
    const dx = (e.touches[0].clientX - touchAnchor.current.x) / Math.max(window.innerWidth, 320);
    const dy = (e.touches[0].clientY - touchAnchor.current.y) / Math.max(window.innerHeight, 560);
    dragOffset.current = {
      x: THREE.MathUtils.clamp(dx * 2.2, -1, 1),
      y: THREE.MathUtils.clamp(dy * 1.4, -0.8, 0.8),
    };
  };
  const onTouchEnd = () => {
    touchAnchor.current = null;
  };

  return (
    <WebGLErrorBoundary fallback={<StaticHeroFallback />}>
      <div
        ref={containerRef}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        style={{ touchAction: "pan-y" }}
        className="relative h-full w-full"
      >
        {/* Subtle editorial backdrop behind WebGL scene */}
        <img
          src="/images/lookbook-banner.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-22 mix-blend-luminosity pointer-events-none"
        />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_68%_48%,rgba(212,175,55,0.24),transparent_68%)]" />
        <Canvas
          frameloop={activeRendering ? "always" : "demand"}
          dpr={[1, effectiveProfile.maxDpr]}
          camera={{
            position: [0, 0.34, effectiveProfile.enableFullTrio ? 6.4 : 6.0],
            fov: 38,
          }}
          gl={{
            antialias: effectiveProfile.quality !== "mobile",
            alpha: true,
            powerPreference: "high-performance",
          }}
          className="h-full w-full"
        >
          <ambientLight intensity={0.48} color="#fff6e2" />
          <directionalLight position={[5, 6, 5]} intensity={2.25} color="#ffebc2" />
          <pointLight position={[-4, 2, -2]} intensity={1.9} color="#d4af37" />
          <pointLight position={[3, -2, 3]} intensity={1.25} color="#f5e2ad" />
          <Suspense fallback={null}>
            <Environment resolution={128} frames={1}>
              <Lightformer
                form="rect"
                intensity={2.4}
                color="#fff3d6"
                position={[0, 5, 4]}
                scale={[10, 4, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={3.2}
                color="#f1d78a"
                position={[-6, 2, -2]}
                scale={[4, 8, 1]}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="ring"
                intensity={2.0}
                color="#d4af37"
                position={[5, 1, 3]}
                scale={4}
                target={[0, 0, 0]}
              />
              <Lightformer
                form="rect"
                intensity={1.1}
                color="#b8c4d8"
                position={[0, -4, 2]}
                scale={[12, 6, 1]}
                target={[0, 0, 0]}
              />
            </Environment>
            <HeroShowcaseScene profile={effectiveProfile} dragOffset={dragOffset} />
            {effectiveProfile.particleCount > 0 && (
              <Sparkles
                count={effectiveProfile.particleCount}
                scale={[11, 6, 5]}
                size={effectiveProfile.quality === "mobile" ? 1.8 : 2.25}
                speed={0.3}
                opacity={0.72}
                color="#f1d78a"
              />
            )}
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
