import { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useLanguage } from '../../contexts/LanguageContext';

interface DeskSetupProps {
  isDay: boolean;
  reducedMotion: boolean;
  onToggleDayNight: () => void;
  onHoverChange: (label: string | null) => void;
  castShadows: boolean;
  receiveShadows: boolean;
}

export function DeskSetup({
  isDay,
  reducedMotion,
  onToggleDayNight,
  onHoverChange,
  castShadows,
  receiveShadows,
}: DeskSetupProps) {
  const { t } = useLanguage();
  const [hovered, setHovered] = useState<'lamp' | 'teacup' | 'keyboard' | null>(null);
  const steamRefs = useRef<(THREE.Mesh | null)[]>([]);

  const handleEnter = (key: 'lamp' | 'teacup' | 'keyboard', label: string) => {
    setHovered(key);
    onHoverChange(label);
    document.body.style.cursor = 'pointer';
  };

  const handleLeave = () => {
    setHovered(null);
    onHoverChange(null);
    document.body.style.cursor = 'auto';
  };

  useFrame(({ clock }) => {
    if (reducedMotion) return;
    const elapsed = clock.getElapsedTime();
    steamRefs.current.forEach((mesh, idx) => {
      if (!mesh) return;
      const cycle = ((elapsed * 0.48 + idx * 0.33) % 1);
      mesh.position.y = 0.095 + cycle * 0.24;
      mesh.position.x = Math.sin(elapsed * 1.4 + idx * 2.1) * 0.018 * cycle;
      mesh.position.z = Math.cos(elapsed * 1.1 + idx * 1.7) * 0.014 * cycle;
      const s = 0.65 + cycle * 1.15;
      mesh.scale.set(s, s, s);
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - cycle) * Math.min(1, cycle * 4) * 0.36;
    });
  });

  return (
    <group name="desk-setup">
      {/* Desk tabletop (top surface at y = 0.78) */}
      <mesh position={[0, 0.755, -1.65]} castShadow={castShadows} receiveShadow={receiveShadows}>
        <boxGeometry args={[2.8, 0.05, 1.05]} />
        <meshStandardMaterial color="#181F33" roughness={0.42} metalness={0.22} />
      </mesh>

      {/* Rear neon edge strip under desk */}
      <mesh position={[0, 0.735, -2.14]}>
        <boxGeometry args={[2.68, 0.022, 0.024]} />
        <meshStandardMaterial
          color="#7667FF"
          emissive="#7667FF"
          emissiveIntensity={isDay ? 0.35 : 1.9}
          toneMapped={false}
        />
      </mesh>

      {/* Front neon edge strip accent */}
      <mesh position={[0, 0.742, -1.122]}>
        <boxGeometry args={[2.56, 0.012, 0.012]} />
        <meshStandardMaterial
          color="#20C8E5"
          emissive="#20C8E5"
          emissiveIntensity={isDay ? 0.25 : 1.1}
          toneMapped={false}
        />
      </mesh>

      {/* 4 Metal Desk Legs reaching from y = 0 to y = 0.73 */}
      {[
        [-1.26, -1.24],
        [1.26, -1.24],
        [-1.26, -2.06],
        [1.26, -2.06],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.365, lz]} castShadow={castShadows}>
          <boxGeometry args={[0.065, 0.73, 0.065]} />
          <meshStandardMaterial color="#0D121F" roughness={0.38} metalness={0.75} />
        </mesh>
      ))}
      {/* Cross support bars */}
      <mesh position={[-1.26, 0.14, -1.65]}>
        <boxGeometry args={[0.04, 0.04, 0.8]} />
        <meshStandardMaterial color="#0D121F" roughness={0.38} metalness={0.75} />
      </mesh>
      <mesh position={[1.26, 0.14, -1.65]}>
        <boxGeometry args={[0.04, 0.04, 0.8]} />
        <meshStandardMaterial color="#0D121F" roughness={0.38} metalness={0.75} />
      </mesh>

      {/* Extended Desk Mat (flush inside front desk edge z = -1.125) */}
      <mesh position={[0.04, 0.785, -1.37]} receiveShadow={receiveShadows}>
        <boxGeometry args={[1.44, 0.01, 0.48]} />
        <meshStandardMaterial color="#101729" roughness={0.92} metalness={0.05} />
      </mesh>
      {/* Subtle neon stitched desk mat border */}
      <mesh position={[0.04, 0.791, -1.133]}>
        <boxGeometry args={[1.42, 0.004, 0.008]} />
        <meshStandardMaterial
          color="#20C8E5"
          emissive="#20C8E5"
          emissiveIntensity={isDay ? 0.2 : 0.9}
        />
      </mesh>

      {/* Mechanical Keyboard (centered at x=0, z=-1.32; keycap top at y=0.834) */}
      <group
        position={[0, 0.79, -1.32]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('keyboard', t.room.items.keyboard);
        }}
        onPointerOut={handleLeave}
      >
        <mesh position={[0, 0.016, 0]} castShadow={castShadows}>
          <boxGeometry args={[0.56, 0.032, 0.21]} />
          <meshStandardMaterial
            color="#1B2336"
            roughness={0.38}
            metalness={0.44}
            emissive={hovered === 'keyboard' ? '#7667FF' : '#000000'}
            emissiveIntensity={hovered === 'keyboard' ? 0.35 : 0}
          />
        </mesh>
        {/* Subtle wrist rest strip flush in front */}
        <mesh position={[0, 0.012, 0.145]} receiveShadow={receiveShadows}>
          <boxGeometry args={[0.54, 0.022, 0.07]} />
          <meshStandardMaterial color="#121826" roughness={0.86} metalness={0.06} />
        </mesh>
        {/* Keycap rows with neon underglow (top surface y = 0.79 + 0.044 = 0.834) */}
        {[-0.066, -0.024, 0.018, 0.06].map((kz, ri) => (
          <group key={ri} position={[0, 0.036, kz]}>
            <mesh>
              <boxGeometry args={[0.5, 0.016, 0.03]} />
              <meshStandardMaterial
                color={ri % 2 === 0 ? '#2C3654' : '#232D46'}
                emissive={ri % 2 === 0 ? '#7667FF' : '#20C8E5'}
                emissiveIntensity={hovered === 'keyboard' ? 0.95 : isDay ? 0.14 : 0.44}
                roughness={0.5}
              />
            </mesh>
            {/* Subtle keycap grid dividers */}
            {[-0.19, -0.11, -0.03, 0.05, 0.13, 0.2].map((kx) => (
              <mesh key={kx} position={[kx, 0.0085, 0]}>
                <boxGeometry args={[0.004, 0.003, 0.03]} />
                <meshBasicMaterial color="#0A0E1B" />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Wireless Mouse (cleanly beside keyboard on the desk mat) */}
      <group position={[0.48, 0.79, -1.31]}>
        <mesh position={[0, 0.02, 0]} scale={[0.85, 0.65, 1.35]} castShadow={castShadows}>
          <sphereGeometry args={[0.042, 14, 12]} />
          <meshStandardMaterial color="#1E263B" roughness={0.34} metalness={0.38} />
        </mesh>
        <mesh position={[0, 0.044, -0.02]}>
          <boxGeometry args={[0.01, 0.008, 0.026]} />
          <meshStandardMaterial color="#20C8E5" emissive="#20C8E5" emissiveIntensity={1.4} />
        </mesh>
      </group>

      {/* Teacup (Choy piyolasi) + Coaster + Rising Steam */}
      <group
        position={[0.98, 0.78, -1.36]}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('teacup', t.room.items.teacup);
        }}
        onPointerOut={handleLeave}
      >
        {/* Wooden coaster */}
        <mesh position={[0, 0.008, 0]}>
          <cylinderGeometry args={[0.085, 0.088, 0.016, 16]} />
          <meshStandardMaterial color="#3F2E22" roughness={0.78} metalness={0.05} />
        </mesh>
        {/* Ceramic piyola body */}
        <mesh position={[0, 0.05, 0]} castShadow={castShadows}>
          <cylinderGeometry args={[0.068, 0.042, 0.072, 16]} />
          <meshStandardMaterial
            color="#E2E8F0"
            roughness={0.22}
            metalness={0.08}
            emissive={hovered === 'teacup' ? '#20C8E5' : '#000000'}
            emissiveIntensity={hovered === 'teacup' ? 0.35 : 0}
          />
        </mesh>
        {/* Decorative cyan rim */}
        <mesh position={[0, 0.082, 0]}>
          <torusGeometry args={[0.066, 0.004, 8, 20]} />
          <meshStandardMaterial color="#20C8E5" roughness={0.3} metalness={0.2} />
        </mesh>
        {/* Amber green tea surface */}
        <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.058, 16]} />
          <meshStandardMaterial color="#B45309" roughness={0.14} metalness={0.1} />
        </mesh>
        {/* Rising steam puffs */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              steamRefs.current[i] = el;
            }}
            position={[0, 0.12 + i * 0.08, 0]}
          >
            <sphereGeometry args={[0.024, 8, 8]} />
            <meshBasicMaterial color="#E2E8F0" transparent opacity={reducedMotion ? 0.16 : 0.28} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Interactive Desk Lamp (Click toggles Day / Night!) */}
      <group
        position={[-1.12, 0.78, -1.78]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleDayNight();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleEnter('lamp', t.room.items.lamp);
        }}
        onPointerOut={handleLeave}
      >
        {/* Base */}
        <mesh position={[0, 0.018, 0]} castShadow={castShadows}>
          <cylinderGeometry args={[0.11, 0.125, 0.036, 16]} />
          <meshStandardMaterial
            color="#1F2940"
            roughness={0.35}
            metalness={0.65}
            emissive={hovered === 'lamp' ? '#FBBF24' : '#000000'}
            emissiveIntensity={hovered === 'lamp' ? 0.35 : 0}
          />
        </mesh>
        {/* Lower articulated arm */}
        <mesh position={[-0.03, 0.2, -0.02]} rotation={[0.12, 0, 0.22]}>
          <cylinderGeometry args={[0.016, 0.018, 0.38, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Upper articulated arm */}
        <mesh position={[0.06, 0.44, 0.04]} rotation={[0.25, 0, -0.68]}>
          <cylinderGeometry args={[0.014, 0.016, 0.32, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.7} />
        </mesh>
        {/* Shade & bulb */}
        <group position={[0.19, 0.48, 0.12]} rotation={[0.32, 0, -0.58]}>
          <mesh castShadow={castShadows}>
            <coneGeometry args={[0.11, 0.13, 14, 1, false]} />
            <meshStandardMaterial
              color="#1E293B"
              roughness={0.4}
              metalness={0.55}
              emissive={hovered === 'lamp' ? '#FDE68A' : '#000000'}
              emissiveIntensity={hovered === 'lamp' ? 0.4 : 0}
            />
          </mesh>
          <mesh position={[0, -0.055, 0]}>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial
              color={isDay ? '#CBD5E1' : '#FEF3C7'}
              emissive={isDay ? '#94A3B8' : '#FBBF24'}
              emissiveIntensity={isDay ? 0.15 : hovered === 'lamp' ? 3.2 : 2.4}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
    </group>
  );
}
