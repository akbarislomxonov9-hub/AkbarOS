import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useLanguage } from '../../contexts/LanguageContext';
import { createCharacterFaceTexture } from './characterFaceCanvas';

export interface DeveloperCharacterProps {
  /** Optional URL to swap the procedural avatar with a real .glb model later via useGLTF */
  modelUrl?: string;
  isWaving: boolean;
  reducedMotion: boolean;
  onClick: () => void;
  onHoverChange: (label: string | null) => void;
  castShadows: boolean;
}

const SKIN_BASE = '#EBBFA6';
const SKIN_SHADE = '#DBA98E';
const HAIR_COLOR = '#141319';
const HAIR_LAYER = '#1C1A24';
const SUIT_COLOR = '#0E111A';
const SUIT_LAPEL = '#181E2D';

/**
 * Smooth frontal spherical shell with planar UVs so the crisp painted face
 * sits flush across the head surface with zero distortion or seam.
 */
function buildFaceShellGeometry(radius = 0.163, halfW = 0.122, halfH = 0.128, segs = 28) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iy = 0; iy <= segs; iy++) {
    const v = iy / segs;
    const y = (v * 2 - 1) * halfH;
    for (let ix = 0; ix <= segs; ix++) {
      const u = ix / segs;
      const x = (u * 2 - 1) * halfW;

      const rSq = x * x + y * y;
      const maxR = radius * 0.96;
      let px = x;
      let py = y;
      if (rSq > maxR * maxR) {
        const s = maxR / Math.sqrt(rSq);
        px *= s;
        py *= s;
      }
      const pz = Math.sqrt(Math.max(0.0001, radius * radius - px * px - py * py));

      positions.push(px, py, pz);
      const invLen = 1 / Math.sqrt(px * px + py * py + pz * pz);
      normals.push(px * invLen, py * invLen, pz * invLen);
      uvs.push(u, v);
    }
  }

  const row = segs + 1;
  for (let iy = 0; iy < segs; iy++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iy * row + ix;
      const b = a + 1;
      const c = a + row;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeBoundingSphere();
  return geom;
}

/**
 * Clean, handsome, natural stylized 3D developer character seated at the gaming desk.
 * Uses a single smooth head form + crisp painted CanvasTexture expressions (blink/smile)
 * so the face looks clean and proportional with zero lumpy/puffy primitives.
 */
export function DeveloperCharacter({
  isWaving,
  reducedMotion,
  onClick,
  onHoverChange,
  castShadows,
}: DeveloperCharacterProps) {
  const { t } = useLanguage();
  const { gl } = useThree();
  const [hovered, setHovered] = useState(false);

  const swivelRef = useRef<THREE.Group>(null);
  const torsoRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const faceMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const lastTexKeyRef = useRef<'open' | 'smile' | 'blink'>('open');

  const faceGeometry = useMemo(() => buildFaceShellGeometry(0.163, 0.122, 0.126, 28), []);
  const faceTextures = useMemo(() => {
    const anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return {
      open: createCharacterFaceTexture({ blink: false, smile: false, anisotropy }),
      smile: createCharacterFaceTexture({ blink: false, smile: true, anisotropy }),
      blink: createCharacterFaceTexture({ blink: true, smile: false, anisotropy }),
    };
  }, [gl]);

  useEffect(() => {
    return () => {
      faceGeometry.dispose();
      faceTextures.open.dispose();
      faceTextures.smile.dispose();
      faceTextures.blink.dispose();
    };
  }, [faceGeometry, faceTextures]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = clock.getElapsedTime();

    // Swivel chair + character smoothly: PI faces the desk (-Z), 0.34 turns toward camera
    if (swivelRef.current) {
      const targetRotY = isWaving ? 0.34 : Math.PI;
      swivelRef.current.rotation.y = reducedMotion
        ? targetRotY
        : THREE.MathUtils.damp(swivelRef.current.rotation.y, targetRotY, 4.5, dt);
    }

    // Subtle natural breathing animation
    if (torsoRef.current) {
      const breath = reducedMotion ? 0 : Math.sin(elapsed * 2.15) * 0.011;
      torsoRef.current.position.y = 0.62 + breath;
      torsoRef.current.scale.set(1, 1 + breath * 1.3, 1);
    }

    // Natural head glances while typing or greeting
    if (headRef.current) {
      const headPitch = reducedMotion ? 0 : isWaving ? -0.02 : 0.08 + Math.sin(elapsed * 1.3) * 0.022;
      const headYaw = reducedMotion ? 0 : isWaving ? 0.06 : Math.sin(elapsed * 0.8) * 0.1;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, headPitch, 6, dt);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, headYaw, 6, dt);
    }

    // Crisp texture-swapped natural eye blink & warm greeting smile (zero per-frame canvas redraw)
    const blinkCycle = elapsed % 4.0;
    const isBlinking = !reducedMotion && blinkCycle > 3.84;
    const nextKey: 'open' | 'smile' | 'blink' = isBlinking
      ? 'blink'
      : isWaving
        ? 'smile'
        : 'open';
    if (faceMatRef.current && lastTexKeyRef.current !== nextKey) {
      lastTexKeyRef.current = nextKey;
      faceMatRef.current.map = faceTextures[nextKey];
      faceMatRef.current.needsUpdate = true;
    }

    // Left arm types gently (negative Z angles arm slightly outward away from torso)
    if (leftArmRef.current) {
      const typeL = reducedMotion ? 0 : isWaving ? 0 : Math.sin(elapsed * 11) * 0.06;
      leftArmRef.current.rotation.x = THREE.MathUtils.damp(
        leftArmRef.current.rotation.x,
        isWaving ? -0.2 : -0.92 + typeL,
        7,
        dt
      );
      leftArmRef.current.rotation.z = THREE.MathUtils.damp(
        leftArmRef.current.rotation.z,
        isWaving ? -0.12 : -0.09,
        7,
        dt
      );
    }

    // Right arm waves cleanly OUTWARD (+X) beside the shoulder, never clipping into the head
    if (rightArmRef.current && rightForearmRef.current) {
      if (isWaving) {
        const wave = reducedMotion ? 0.25 : 0.28 + Math.sin(elapsed * 9) * 0.24;
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(rightArmRef.current.rotation.x, -0.22, 7, dt);
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(rightArmRef.current.rotation.z, 2.08, 7, dt);
        rightForearmRef.current.rotation.z = THREE.MathUtils.damp(
          rightForearmRef.current.rotation.z,
          wave,
          12,
          dt
        );
      } else {
        const typeR = reducedMotion ? 0 : Math.cos(elapsed * 11.4 + 0.8) * 0.06;
        rightArmRef.current.rotation.x = THREE.MathUtils.damp(
          rightArmRef.current.rotation.x,
          -0.92 + typeR,
          7,
          dt
        );
        rightArmRef.current.rotation.z = THREE.MathUtils.damp(rightArmRef.current.rotation.z, 0.09, 7, dt);
        rightForearmRef.current.rotation.z = THREE.MathUtils.damp(rightForearmRef.current.rotation.z, 0, 7, dt);
      }
    }
  });

  return (
    <group
      name="akbar-character-station"
      position={[0, 0, -0.66]}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHoverChange(t.room.items.character);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        onHoverChange(null);
        document.body.style.cursor = 'auto';
      }}
    >
      {/* Static 5-star caster base */}
      <group position={[0, 0.05, 0]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i / 5) * Math.PI * 2;
          return (
            <group key={i} rotation={[0, angle, 0]}>
              <mesh position={[0, 0.02, 0.19]}>
                <boxGeometry args={[0.045, 0.036, 0.34]} />
                <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.6} />
              </mesh>
              <mesh position={[0, -0.015, 0.32]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.035, 0.035, 0.032, 12]} />
                <meshStandardMaterial color="#090D16" roughness={0.65} metalness={0.3} />
              </mesh>
            </group>
          );
        })}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.035, 0.042, 0.38, 16]} />
          <meshStandardMaterial color="#1F2937" roughness={0.28} metalness={0.82} />
        </mesh>
      </group>

      {/* Swiveling Gaming Chair + Seated Developer */}
      <group ref={swivelRef} rotation={[0, Math.PI, 0]}>
        {/* Gaming Chair Seat Cushion */}
        <mesh position={[0, 0.45, 0.02]} castShadow={castShadows} receiveShadow>
          <boxGeometry args={[0.54, 0.09, 0.5]} />
          <meshStandardMaterial color="#141A29" roughness={0.75} metalness={0.1} />
        </mesh>
        <mesh position={[-0.275, 0.45, 0.02]}>
          <boxGeometry args={[0.02, 0.03, 0.44]} />
          <meshStandardMaterial color="#7667FF" emissive="#7667FF" emissiveIntensity={1.2} />
        </mesh>
        <mesh position={[0.275, 0.45, 0.02]}>
          <boxGeometry args={[0.02, 0.03, 0.44]} />
          <meshStandardMaterial color="#20C8E5" emissive="#20C8E5" emissiveIntensity={1.2} />
        </mesh>

        {/* Armrests */}
        {[-0.29, 0.29].map((ax, idx) => (
          <group key={idx} position={[ax, 0.57, 0.02]}>
            <mesh position={[0, -0.04, 0]}>
              <boxGeometry args={[0.036, 0.14, 0.05]} />
              <meshStandardMaterial color="#1E293B" roughness={0.38} metalness={0.62} />
            </mesh>
            <mesh position={[0, 0.04, 0.02]}>
              <boxGeometry args={[0.075, 0.028, 0.26]} />
              <meshStandardMaterial color="#0F172A" roughness={0.55} metalness={0.2} />
            </mesh>
          </group>
        ))}

        {/* Gaming Chair Backrest */}
        <group position={[0, 0.9, -0.23]} rotation={[-0.08, 0, 0]}>
          <mesh castShadow={castShadows}>
            <boxGeometry args={[0.5, 0.78, 0.09]} />
            <meshStandardMaterial color="#131928" roughness={0.78} metalness={0.12} />
          </mesh>
          <mesh position={[-0.2, 0.06, 0.048]}>
            <boxGeometry args={[0.04, 0.62, 0.015]} />
            <meshStandardMaterial color="#7667FF" emissive="#7667FF" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0.2, 0.06, 0.048]}>
            <boxGeometry args={[0.04, 0.62, 0.015]} />
            <meshStandardMaterial color="#20C8E5" emissive="#20C8E5" emissiveIntensity={0.8} />
          </mesh>
          <mesh position={[0, 0.34, 0.065]}>
            <boxGeometry args={[0.28, 0.13, 0.06]} />
            <meshStandardMaterial color="#1F293D" roughness={0.85} />
          </mesh>
        </group>

        {/* --- Clean Stylized 3D Developer Avatar --- */}
        <group name="akbar-stylized-avatar">
          {/* Seated thighs */}
          <mesh position={[-0.1, 0.51, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow={castShadows}>
            <capsuleGeometry args={[0.064, 0.22, 8, 16]} />
            <meshStandardMaterial color={SUIT_COLOR} roughness={0.68} metalness={0.08} />
          </mesh>
          <mesh position={[0.1, 0.51, 0.14]} rotation={[Math.PI / 2, 0, 0]} castShadow={castShadows}>
            <capsuleGeometry args={[0.064, 0.22, 8, 16]} />
            <meshStandardMaterial color={SUIT_COLOR} roughness={0.68} metalness={0.08} />
          </mesh>

          {/* Lower legs */}
          <mesh position={[-0.1, 0.28, 0.28]} castShadow={castShadows}>
            <capsuleGeometry args={[0.052, 0.3, 8, 16]} />
            <meshStandardMaterial color={SUIT_COLOR} roughness={0.68} metalness={0.08} />
          </mesh>
          <mesh position={[0.1, 0.28, 0.28]} castShadow={castShadows}>
            <capsuleGeometry args={[0.052, 0.3, 8, 16]} />
            <meshStandardMaterial color={SUIT_COLOR} roughness={0.68} metalness={0.08} />
          </mesh>

          {/* Dress shoes */}
          <mesh position={[-0.1, 0.058, 0.33]}>
            <boxGeometry args={[0.095, 0.068, 0.18]} />
            <meshStandardMaterial color="#13161E" roughness={0.3} metalness={0.25} />
          </mesh>
          <mesh position={[0.1, 0.058, 0.33]}>
            <boxGeometry args={[0.095, 0.068, 0.18]} />
            <meshStandardMaterial color="#13161E" roughness={0.3} metalness={0.25} />
          </mesh>

          {/* Breathing Torso (Tailored Black Suit Jacket) */}
          <group ref={torsoRef} position={[0, 0.62, -0.01]}>
            <mesh position={[0, 0.16, 0]} castShadow={castShadows}>
              <boxGeometry args={[0.33, 0.37, 0.2]} />
              <meshStandardMaterial
                color={SUIT_COLOR}
                roughness={0.6}
                metalness={0.14}
                emissive={hovered ? '#7667FF' : '#000000'}
                emissiveIntensity={hovered ? 0.2 : 0}
              />
            </mesh>
            {/* Rounded shoulders */}
            <mesh position={[-0.162, 0.308, 0]} castShadow={castShadows}>
              <sphereGeometry args={[0.066, 16, 16]} />
              <meshStandardMaterial color={SUIT_COLOR} roughness={0.58} metalness={0.14} />
            </mesh>
            <mesh position={[0.162, 0.308, 0]} castShadow={castShadows}>
              <sphereGeometry args={[0.066, 16, 16]} />
              <meshStandardMaterial color={SUIT_COLOR} roughness={0.58} metalness={0.14} />
            </mesh>
            {/* Upper chest bridge */}
            <mesh position={[0, 0.318, 0]} castShadow={castShadows}>
              <cylinderGeometry args={[0.148, 0.162, 0.08, 18]} />
              <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.14} />
            </mesh>

            {/* White crisp dress shirt */}
            <mesh position={[0, 0.24, 0.104]}>
              <boxGeometry args={[0.108, 0.21, 0.016]} />
              <meshStandardMaterial color="#F1F5F9" roughness={0.72} />
            </mesh>
            <mesh position={[-0.044, 0.34, 0.104]} rotation={[0.12, 0.15, -0.46]}>
              <boxGeometry args={[0.056, 0.042, 0.015]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.68} />
            </mesh>
            <mesh position={[0.044, 0.34, 0.104]} rotation={[0.12, -0.15, 0.46]}>
              <boxGeometry args={[0.056, 0.042, 0.015]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.68} />
            </mesh>

            {/* Classic black tie + silver tie bar */}
            <mesh position={[0, 0.312, 0.116]}>
              <boxGeometry args={[0.036, 0.038, 0.02]} />
              <meshStandardMaterial color="#0A0B10" roughness={0.4} metalness={0.26} />
            </mesh>
            <mesh position={[0, 0.2, 0.114]}>
              <boxGeometry args={[0.032, 0.19, 0.014]} />
              <meshStandardMaterial color="#0C0E15" roughness={0.4} metalness={0.26} />
            </mesh>
            <mesh position={[0, 0.21, 0.123]}>
              <boxGeometry args={[0.034, 0.006, 0.005]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.18} metalness={0.92} />
            </mesh>

            {/* Lapels */}
            <mesh position={[-0.072, 0.24, 0.108]} rotation={[0, 0, -0.22]}>
              <boxGeometry args={[0.048, 0.23, 0.018]} />
              <meshStandardMaterial color={SUIT_LAPEL} roughness={0.5} metalness={0.2} />
            </mesh>
            <mesh position={[0.072, 0.24, 0.108]} rotation={[0, 0, 0.22]}>
              <boxGeometry args={[0.048, 0.23, 0.018]} />
              <meshStandardMaterial color={SUIT_LAPEL} roughness={0.5} metalness={0.2} />
            </mesh>

            {/* Left Arm (Typing) + Silver Wristwatch */}
            <group ref={leftArmRef} position={[-0.212, 0.305, 0.02]}>
              <mesh position={[0, -0.135, 0]}>
                <capsuleGeometry args={[0.044, 0.19, 8, 14]} />
                <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
              </mesh>
              <mesh position={[0, -0.258, 0]}>
                <cylinderGeometry args={[0.042, 0.04, 0.022, 14]} />
                <meshStandardMaterial color="#F1F5F9" roughness={0.7} />
              </mesh>
              <mesh position={[0, -0.274, 0]}>
                <cylinderGeometry args={[0.043, 0.043, 0.016, 16]} />
                <meshStandardMaterial color="#CBD5E1" roughness={0.16} metalness={0.94} />
              </mesh>
              <mesh position={[0, -0.274, 0.042]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.01, 16]} />
                <meshStandardMaterial color="#0F172A" roughness={0.12} metalness={0.85} />
              </mesh>
              <mesh position={[0, -0.298, 0.018]}>
                <sphereGeometry args={[0.04, 16, 16]} />
                <meshStandardMaterial color={SKIN_BASE} roughness={0.65} />
              </mesh>
            </group>

            {/* Right Arm (Typing / Waving on click) */}
            <group ref={rightArmRef} position={[0.212, 0.305, 0.02]}>
              <mesh position={[0, -0.095, 0]}>
                <capsuleGeometry args={[0.045, 0.14, 8, 14]} />
                <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
              </mesh>
              <group ref={rightForearmRef} position={[0, -0.185, 0]}>
                <mesh position={[0, -0.085, 0]}>
                  <capsuleGeometry args={[0.04, 0.12, 8, 14]} />
                  <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
                </mesh>
                <mesh position={[0, -0.168, 0]}>
                  <cylinderGeometry args={[0.038, 0.036, 0.02, 14]} />
                  <meshStandardMaterial color="#F1F5F9" roughness={0.7} />
                </mesh>
                <mesh position={[0, -0.195, 0.01]}>
                  <sphereGeometry args={[0.04, 16, 16]} />
                  <meshStandardMaterial color={SKIN_BASE} roughness={0.65} />
                </mesh>
              </group>
            </group>

            {/* Clean Neck */}
            <mesh position={[0, 0.382, -0.004]}>
              <cylinderGeometry args={[0.056, 0.064, 0.095, 18]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.66} />
            </mesh>

            {/* --- Single Smooth Clean Head + Crisp Painted Face --- */}
            <group ref={headRef} position={[0, 0.555, 0.012]}>
              {/* Gentle front fill when waving so the face reads crisply */}
              <pointLight
                position={[0, 0.04, 0.5]}
                color="#FFF6EF"
                intensity={isWaving ? 0.65 : 0.25}
                distance={1.6}
                decay={2}
              />

              {/* One clean smooth head silhouette (no lumpy cheek/jaw/lip balls) */}
              <mesh scale={[0.93, 1.03, 0.96]} castShadow={castShadows}>
                <sphereGeometry args={[0.16, 36, 36]} />
                <meshStandardMaterial
                  color={SKIN_BASE}
                  roughness={0.66}
                  metalness={0.0}
                  emissive={hovered ? '#20C8E5' : '#000000'}
                  emissiveIntensity={hovered ? 0.08 : 0}
                />
              </mesh>

              {/* Subtle proportional ears */}
              {[-1, 1].map((side) => (
                <group
                  key={side}
                  position={[side * 0.146, -0.01, -0.01]}
                  rotation={[0, side * 0.14, 0]}
                >
                  <mesh scale={[0.42, 0.92, 0.72]}>
                    <sphereGeometry args={[0.036, 16, 14]} />
                    <meshStandardMaterial color={SKIN_SHADE} roughness={0.68} />
                  </mesh>
                </group>
              ))}

              {/* Whisper-subtle nose depth (no bulbous protrusion) */}
              <mesh position={[0, -0.014, 0.145]} scale={[0.7, 0.85, 0.45]}>
                <sphereGeometry args={[0.014, 14, 12]} />
                <meshStandardMaterial color={SKIN_BASE} roughness={0.66} />
              </mesh>

              {/* Crisp seamless painted face (eyes, brows, subtle nose shade, warm smile) */}
              <mesh
                geometry={faceGeometry}
                scale={[0.93, 1.03, 0.96]}
                position={[0, 0, 0.001]}
              >
                <meshStandardMaterial
                  ref={faceMatRef}
                  map={faceTextures.open}
                  transparent
                  alphaTest={0.01}
                  roughness={0.64}
                  metalness={0.0}
                  polygonOffset
                  polygonOffsetFactor={-2}
                  polygonOffsetUnits={-2}
                />
              </mesh>

              {/* Clean, sleek fitted short dark hair */}
              <group name="clean-short-hair">
                {/* Fitted crown cap */}
                <mesh position={[0, 0.048, -0.018]} scale={[0.97, 0.99, 1.0]}>
                  <sphereGeometry args={[0.163, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} metalness={0.08} />
                </mesh>
                {/* Clean tapered back/nape */}
                <mesh position={[0, 0.0, -0.072]} scale={[0.9, 0.94, 0.85]}>
                  <sphereGeometry args={[0.146, 24, 18]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.8} metalness={0.06} />
                </mesh>
                {/* Neat short brushed fringe */}
                <mesh position={[0, 0.132, 0.072]} rotation={[-0.38, 0, -0.06]} scale={[1.0, 0.72, 0.82]}>
                  <boxGeometry args={[0.185, 0.056, 0.086]} />
                  <meshStandardMaterial color={HAIR_LAYER} roughness={0.76} metalness={0.08} />
                </mesh>
                {/* Neat tapered side hair */}
                <mesh position={[-0.138, 0.025, 0.014]}>
                  <boxGeometry args={[0.028, 0.085, 0.068]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.82} />
                </mesh>
                <mesh position={[0.138, 0.025, 0.014]}>
                  <boxGeometry args={[0.028, 0.085, 0.068]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.82} />
                </mesh>
              </group>
            </group>
          </group>
        </group>

        {/* Localized Speech Bubble when waving */}
        {isWaving && (
          <Html
            position={[0.1, 1.56, 0.1]}
            center
            distanceFactor={6}
            style={{ pointerEvents: 'none' }}
          >
            <div className="whitespace-nowrap rounded-2xl border border-[#20C8E5]/60 bg-[#0D1426]/95 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-[#7667FF]/30">
              {t.room.greeting}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
