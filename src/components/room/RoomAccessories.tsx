import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface RoomAccessoriesProps {
  isDay: boolean;
  reducedMotion: boolean;
  castShadows: boolean;
  receiveShadows: boolean;
}

function drawClockCanvas(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#070B16';
  ctx.fillRect(0, 0, w, h);

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const sep = now.getSeconds() % 2 === 0 ? ':' : ' ';

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillStyle = '#20C8E5';
  ctx.fillText(`${hh}${sep}${mm}`, w / 2, h / 2 + 2);
}

/**
 * Rich grounded room accessories bringing the developer bedroom/studio to life:
 * RGB PC tower with spinning fans, studio speakers, headphones on stand, boom mic,
 * charging phone, live digital desk clock, curtains, window-sill plants, acoustic
 * hex panels, floor RGB corner lamp, tall plant, trophy/cube shelf, guitar, skateboard.
 */
export function RoomAccessories({
  isDay,
  reducedMotion,
  castShadows,
  receiveShadows,
}: RoomAccessoriesProps) {
  const fanRefs = useRef<(THREE.Group | null)[]>([]);
  const lastClockTickRef = useRef(0);

  const clockCanvas = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 80;
    return c;
  }, []);

  const clockTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(clockCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, [clockCanvas]);

  useEffect(() => {
    const ctx = clockCanvas.getContext('2d');
    if (ctx) {
      drawClockCanvas(ctx, clockCanvas.width, clockCanvas.height);
      clockTex.needsUpdate = true;
    }
    return () => {
      clockTex.dispose();
    };
  }, [clockCanvas, clockTex]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = clock.getElapsedTime();

    if (!reducedMotion) {
      fanRefs.current.forEach((fan, idx) => {
        if (fan) fan.rotation.y += (idx % 2 === 0 ? 5.5 : -5.0) * dt;
      });
    }

    if (elapsed - lastClockTickRef.current >= 1) {
      lastClockTickRef.current = elapsed;
      const ctx = clockCanvas.getContext('2d');
      if (ctx) {
        drawClockCanvas(ctx, clockCanvas.width, clockCanvas.height);
        clockTex.needsUpdate = true;
      }
    }
  });

  const neonGlow = isDay ? 0.35 : 1.75;

  return (
    <group name="room-accessories">
      {/* 1. RGB Gaming PC Tower on dedicated metal riser beside desk (right side) */}
      <group name="pc-tower" position={[1.82, 0, -1.78]}>
        {/* Low wooden/metal stand */}
        <mesh position={[0, 0.05, 0]} castShadow={castShadows} receiveShadow={receiveShadows}>
          <boxGeometry args={[0.42, 0.1, 0.62]} />
          <meshStandardMaterial color="#181F33" roughness={0.5} metalness={0.35} />
        </mesh>
        {/* Main ATX Case */}
        <mesh position={[0, 0.36, 0]} castShadow={castShadows}>
          <boxGeometry args={[0.25, 0.52, 0.52]} />
          <meshStandardMaterial color="#0E1322" roughness={0.38} metalness={0.62} />
        </mesh>
        {/* Tempered glass side panel */}
        <mesh position={[-0.128, 0.36, 0]}>
          <boxGeometry args={[0.012, 0.44, 0.44]} />
          <meshStandardMaterial
            color="#0B192E"
            transparent
            opacity={0.42}
            roughness={0.08}
            metalness={0.85}
          />
        </mesh>
        {/* Interior motherboard & GPU glow */}
        <mesh position={[-0.08, 0.31, -0.02]}>
          <boxGeometry args={[0.08, 0.045, 0.32]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[-0.118, 0.31, -0.02]}>
          <boxGeometry args={[0.01, 0.012, 0.3]} />
          <meshStandardMaterial
            color="#20C8E5"
            emissive="#20C8E5"
            emissiveIntensity={neonGlow}
            toneMapped={false}
          />
        </mesh>
        {/* 3 spinning RGB intake fans behind front mesh */}
        {[0.22, 0.36, 0.5].map((fy, i) => (
          <group key={i} position={[0, fy, 0.258]} rotation={[Math.PI / 2, 0, 0]}>
            <mesh>
              <torusGeometry args={[0.052, 0.008, 8, 20]} />
              <meshStandardMaterial
                color={i === 1 ? '#20C8E5' : '#7667FF'}
                emissive={i === 1 ? '#20C8E5' : '#7667FF'}
                emissiveIntensity={neonGlow}
                toneMapped={false}
              />
            </mesh>
            <group
              ref={(el) => {
                fanRefs.current[i] = el;
              }}
            >
              {[0, 1, 2, 3].map((bi) => (
                <mesh key={bi} rotation={[0, (bi * Math.PI) / 2, 0]}>
                  <boxGeometry args={[0.088, 0.006, 0.016]} />
                  <meshStandardMaterial color="#1E293B" roughness={0.4} metalness={0.5} />
                </mesh>
              ))}
            </group>
          </group>
        ))}
        {/* Top power button & USB strip */}
        <mesh position={[0, 0.625, 0.19]}>
          <cylinderGeometry args={[0.014, 0.014, 0.008, 12]} />
          <meshStandardMaterial color="#20C8E5" emissive="#20C8E5" emissiveIntensity={1.6} />
        </mesh>
      </group>

      {/* 2. Dual Studio Monitor Speakers flanking desk */}
      {[-1.22, 1.22].map((sx, idx) => (
        <group
          key={idx}
          position={[sx, 0.78, -1.96]}
          rotation={[0, idx === 0 ? 0.3 : -0.3, 0]}
        >
          <mesh position={[0, 0.14, 0]} castShadow={castShadows}>
            <boxGeometry args={[0.17, 0.28, 0.18]} />
            <meshStandardMaterial color="#111726" roughness={0.55} metalness={0.35} />
          </mesh>
          {/* Woofer cone */}
          <mesh position={[0, 0.1, 0.092]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.048, 0.008, 8, 20]} />
            <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0.1, 0.091]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.042, 0.032, 0.012, 16]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.45} metalness={0.35} />
          </mesh>
          {/* Tweeter */}
          <mesh position={[0, 0.21, 0.092]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.01, 14]} />
            <meshStandardMaterial color="#1E293B" roughness={0.28} metalness={0.7} />
          </mesh>
          {/* Power LED */}
          <mesh position={[0.058, 0.246, 0.092]}>
            <sphereGeometry args={[0.006, 8, 8]} />
            <meshStandardMaterial color="#20C8E5" emissive="#20C8E5" emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}

      {/* 3. RGB Gaming Headphones on Aluminum Stand (left front of desk) */}
      <group position={[-1.08, 0.78, -1.34]} rotation={[0, 0.42, 0]}>
        <mesh position={[0, 0.012, 0]}>
          <cylinderGeometry args={[0.075, 0.082, 0.024, 18]} />
          <meshStandardMaterial color="#1A2236" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.15, -0.01]}>
          <cylinderGeometry args={[0.01, 0.012, 0.26, 10]} />
          <meshStandardMaterial color="#475569" roughness={0.25} metalness={0.85} />
        </mesh>
        {/* Headband arch */}
        <mesh position={[0, 0.24, 0]}>
          <torusGeometry args={[0.075, 0.014, 10, 22, Math.PI]} />
          <meshStandardMaterial color="#111827" roughness={0.6} metalness={0.25} />
        </mesh>
        {/* Glowing earcups */}
        {[-0.078, 0.078].map((ex, i) => (
          <group key={i} position={[ex, 0.175, 0]} rotation={[0, 0, Math.PI / 2]}>
            <mesh>
              <cylinderGeometry args={[0.044, 0.044, 0.032, 16]} />
              <meshStandardMaterial color="#1E293B" roughness={0.45} metalness={0.4} />
            </mesh>
            <mesh position={[0, ex < 0 ? 0.018 : -0.018, 0]}>
              <torusGeometry args={[0.028, 0.004, 8, 16]} />
              <meshStandardMaterial
                color="#7667FF"
                emissive="#7667FF"
                emissiveIntensity={neonGlow}
                toneMapped={false}
              />
            </mesh>
          </group>
        ))}
      </group>

      {/* 4. Streaming Condenser Mic on Boom Arm */}
      <group position={[-0.78, 0.78, -1.52]}>
        <mesh position={[0, 0.016, 0]}>
          <boxGeometry args={[0.06, 0.032, 0.06]} />
          <meshStandardMaterial color="#1E293B" roughness={0.38} metalness={0.65} />
        </mesh>
        <mesh position={[0.08, 0.18, 0.05]} rotation={[0.25, 0, -0.45]}>
          <cylinderGeometry args={[0.008, 0.009, 0.34, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.8} />
        </mesh>
        <mesh position={[0.22, 0.3, 0.11]} rotation={[0.45, 0.3, 1.0]}>
          <cylinderGeometry args={[0.007, 0.008, 0.24, 8]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.8} />
        </mesh>
        {/* Condenser mic body */}
        <mesh position={[0.28, 0.28, 0.17]} rotation={[0.32, 0, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 0.11, 14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.34} metalness={0.72} />
        </mesh>
        <mesh position={[0.28, 0.325, 0.185]}>
          <sphereGeometry args={[0.024, 12, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.6} />
        </mesh>
      </group>

      {/* 5. Smartphone on Angled Charging Dock (right front of desk) */}
      <group position={[0.76, 0.78, -1.34]} rotation={[0, -0.48, 0]}>
        <mesh position={[0, 0.01, 0]}>
          <boxGeometry args={[0.085, 0.02, 0.09]} />
          <meshStandardMaterial color="#1E293B" roughness={0.35} metalness={0.65} />
        </mesh>
        <group position={[0, 0.085, -0.005]} rotation={[-0.36, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.072, 0.145, 0.01]} />
            <meshStandardMaterial color="#0B1120" roughness={0.22} metalness={0.8} />
          </mesh>
          <mesh position={[0, 0, 0.006]}>
            <planeGeometry args={[0.064, 0.132]} />
            <meshStandardMaterial
              color="#102542"
              emissive="#20C8E5"
              emissiveIntensity={isDay ? 0.25 : 0.7}
            />
          </mesh>
        </group>
      </group>

      {/* 6. Live Digital Neon Desk Clock between monitors */}
      <group position={[0, 0.78, -1.78]}>
        <mesh position={[0, 0.048, 0]}>
          <boxGeometry args={[0.22, 0.096, 0.06]} />
          <meshStandardMaterial color="#0D1322" roughness={0.3} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.048, 0.032]}>
          <planeGeometry args={[0.195, 0.078]} />
          <meshBasicMaterial map={clockTex} toneMapped={false} />
        </mesh>
      </group>

      {/* 7. Window Curtains framing the big left window (z = -1.7 to +0.9) */}
      <group name="window-curtains">
        {/* Curtain rod */}
        <mesh position={[-3.08, 2.86, -0.4]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.02, 0.02, 3.25, 12]} />
          <meshStandardMaterial color="#334155" roughness={0.32} metalness={0.78} />
        </mesh>
        {/* Left & Right draped curtains */}
        {[-1.84, 1.04].map((cz, i) => (
          <group key={i} position={[-3.08, 1.56, cz]}>
            <mesh castShadow={castShadows}>
              <boxGeometry args={[0.08, 2.58, 0.34]} />
              <meshStandardMaterial color="#1A223B" roughness={0.92} metalness={0.04} />
            </mesh>
            {/* Subtle vertical pleat folds */}
            {[-0.1, 0, 0.1].map((pz) => (
              <mesh key={pz} position={[0.03, 0, pz]}>
                <cylinderGeometry args={[0.03, 0.038, 2.56, 8]} />
                <meshStandardMaterial color="#1F2A47" roughness={0.94} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* 8. Window Sill Accessories (mini succulent, books, ambient jar) */}
      <group name="window-sill-props" position={[-3.12, 1.195, 0]}>
        {/* Mini ceramic succulent */}
        <group position={[0, 0, -1.25]}>
          <mesh position={[0, 0.045, 0]}>
            <cylinderGeometry args={[0.055, 0.042, 0.09, 10]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.115, 0]}>
            <dodecahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color="#10B981" roughness={0.72} />
          </mesh>
        </group>
        {/* Mini book stack */}
        <mesh position={[0, 0.022, 0.48]}>
          <boxGeometry args={[0.16, 0.044, 0.24]} />
          <meshStandardMaterial color="#312E81" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.06, 0.48]} rotation={[0, 0.18, 0]}>
          <boxGeometry args={[0.14, 0.032, 0.2]} />
          <meshStandardMaterial color="#0E7490" roughness={0.78} />
        </mesh>
        {/* Warm glowing jar candle */}
        <mesh position={[0, 0.045, 0.78]}>
          <cylinderGeometry args={[0.04, 0.04, 0.09, 12]} />
          <meshStandardMaterial
            color="#FDE68A"
            emissive="#F59E0B"
            emissiveIntensity={isDay ? 0.15 : 1.1}
          />
        </mesh>
      </group>

      {/* 9. Tall RGB Corner Floor Lamp (right back corner) */}
      <group position={[2.86, 0, -2.3]}>
        <mesh position={[0, 0.025, 0]}>
          <cylinderGeometry args={[0.14, 0.16, 0.05, 16]} />
          <meshStandardMaterial color="#0F172A" roughness={0.35} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <cylinderGeometry args={[0.022, 0.022, 1.66, 12]} />
          <meshStandardMaterial
            color="#7667FF"
            emissive="#7667FF"
            emissiveIntensity={isDay ? 0.4 : 2.1}
            toneMapped={false}
          />
        </mesh>
        {!isDay && (
          <pointLight position={[-0.25, 1.2, 0.25]} color="#7667FF" intensity={1.2} distance={3.2} decay={2} />
        )}
      </group>

      {/* 10. Tall Floor Potted Monstera/Ficus Plant */}
      <group position={[2.48, 0, -1.58]}>
        <mesh position={[0, 0.24, 0]} castShadow={castShadows} receiveShadow={receiveShadows}>
          <cylinderGeometry args={[0.21, 0.15, 0.48, 12]} />
          <meshStandardMaterial color="#CBD5E1" roughness={0.55} metalness={0.08} />
        </mesh>
        <mesh position={[0, 0.47, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 0.03, 12]} />
          <meshStandardMaterial color="#3B2F2F" roughness={0.95} />
        </mesh>
        {/* Branching trunk + lush stylized leaves */}
        <mesh position={[0, 0.78, 0]}>
          <cylinderGeometry args={[0.025, 0.038, 0.64, 8]} />
          <meshStandardMaterial color="#5C4033" roughness={0.9} />
        </mesh>
        {[
          { p: [-0.14, 1.05, 0.06] as [number, number, number], r: [0.3, 0.4, 0.55] as [number, number, number], s: 0.28, c: '#10B981' },
          { p: [0.16, 1.12, -0.05] as [number, number, number], r: [-0.25, -0.6, -0.48] as [number, number, number], s: 0.3, c: '#059669' },
          { p: [0.02, 1.22, 0.14] as [number, number, number], r: [0.55, 0.1, 0.1] as [number, number, number], s: 0.26, c: '#34D399' },
          { p: [-0.04, 1.25, -0.15] as [number, number, number], r: [-0.5, 0.2, -0.1] as [number, number, number], s: 0.27, c: '#047857' },
          { p: [0, 1.38, 0] as [number, number, number], r: [0.1, 0.5, 0.1] as [number, number, number], s: 0.25, c: '#22C55E' },
        ].map((leaf, i) => (
          <mesh key={i} position={leaf.p} rotation={leaf.r} scale={[1, 0.35, 1.45]}>
            <dodecahedronGeometry args={[leaf.s, 0]} />
            <meshStandardMaterial color={leaf.c} roughness={0.68} />
          </mesh>
        ))}
      </group>

      {/* 11. Acoustic Hex Panels on Back Wall */}
      {[
        [-1.98, 2.38],
        [-1.62, 2.22],
        [-1.98, 1.94],
        [1.62, 2.38],
        [1.96, 2.66],
      ].map(([hx, hy], i) => (
        <mesh key={i} position={[hx, hy, -2.47]} rotation={[Math.PI / 2, 0, Math.PI / 6]}>
          <cylinderGeometry args={[0.17, 0.17, 0.04, 6]} />
          <meshStandardMaterial
            color={i % 2 === 0 ? '#1F2942' : '#262F50'}
            roughness={0.94}
            emissive={i === 1 ? '#7667FF' : i === 3 ? '#20C8E5' : '#000000'}
            emissiveIntensity={i === 1 || i === 3 ? (isDay ? 0.05 : 0.22) : 0}
          />
        </mesh>
      ))}

      {/* 12. Mini Acoustic Guitar on Floor Stand (left corner) */}
      <group position={[-2.58, 0, -2.02]} rotation={[0.1, 0.55, 0]}>
        <mesh position={[0, 0.22, 0]} scale={[1, 1.25, 0.38]} castShadow={castShadows}>
          <cylinderGeometry args={[0.18, 0.22, 0.32, 18]} />
          <meshStandardMaterial color="#B45309" roughness={0.42} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.38, 0]} scale={[1, 0.9, 0.38]}>
          <cylinderGeometry args={[0.13, 0.15, 0.18, 16]} />
          <meshStandardMaterial color="#D97706" roughness={0.42} metalness={0.12} />
        </mesh>
        {/* Soundhole */}
        <mesh position={[0, 0.3, 0.088]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.055, 16]} />
          <meshBasicMaterial color="#1C140D" />
        </mesh>
        {/* Neck & headstock */}
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.055, 0.56, 0.025]} />
          <meshStandardMaterial color="#3E2723" roughness={0.62} />
        </mesh>
        <mesh position={[0, 1.04, 0]}>
          <boxGeometry args={[0.075, 0.12, 0.024]} />
          <meshStandardMaterial color="#271813" roughness={0.55} />
        </mesh>
      </group>

      {/* 13. Skateboard leaning against right side */}
      <group position={[2.86, 0.42, -0.35]} rotation={[0, -Math.PI / 2, 0.18]}>
        <mesh castShadow={castShadows}>
          <boxGeometry args={[0.2, 0.82, 0.024]} />
          <meshStandardMaterial color="#1E293B" roughness={0.62} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.015]}>
          <boxGeometry args={[0.14, 0.42, 0.008]} />
          <meshStandardMaterial
            color="#20C8E5"
            emissive="#20C8E5"
            emissiveIntensity={isDay ? 0.2 : 0.9}
          />
        </mesh>
        {[-0.24, 0.24].map((wy, i) => (
          <group key={i} position={[0, wy, 0.036]}>
            <mesh position={[-0.085, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.03, 0.028, 12]} />
              <meshStandardMaterial color="#7667FF" roughness={0.45} />
            </mesh>
            <mesh position={[0.085, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.03, 0.028, 12]} />
              <meshStandardMaterial color="#7667FF" roughness={0.45} />
            </mesh>
          </group>
        ))}
      </group>

      {/* 14. Trophy & Rubik's Cube on Back-Right Accent Mini Shelf */}
      <group position={[2.22, 1.15, -2.3]}>
        <mesh>
          <boxGeometry args={[0.72, 0.04, 0.32]} />
          <meshStandardMaterial color="#1D2640" roughness={0.55} metalness={0.25} />
        </mesh>
        {/* Golden trophy cup */}
        <group position={[-0.18, 0.02, 0]}>
          <mesh position={[0, 0.025, 0]}>
            <boxGeometry args={[0.09, 0.05, 0.09]} />
            <meshStandardMaterial color="#1E293B" roughness={0.3} metalness={0.7} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[0.055, 0.022, 0.12, 14]} />
            <meshStandardMaterial color="#FACC15" roughness={0.18} metalness={0.92} />
          </mesh>
        </group>
        {/* Rubik's Cube */}
        <group position={[0.16, 0.075, 0.02]} rotation={[0, 0.35, 0]}>
          <mesh>
            <boxGeometry args={[0.11, 0.11, 0.11]} />
            <meshStandardMaterial color="#0F172A" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0, 0.056]}>
            <planeGeometry args={[0.09, 0.09]} />
            <meshBasicMaterial color="#20C8E5" />
          </mesh>
          <mesh position={[0.056, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <planeGeometry args={[0.09, 0.09]} />
            <meshBasicMaterial color="#F97316" />
          </mesh>
          <mesh position={[0, 0.056, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.09, 0.09]} />
            <meshBasicMaterial color="#22C55E" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
