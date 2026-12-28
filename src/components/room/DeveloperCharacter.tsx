import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { useLanguage } from '../../contexts/LanguageContext';
import { createCharacterFaceTexture } from './characterFaceCanvas';
import {
  buildSculptedFaceShellGeometry,
  buildSculptedHeadGeometry,
  solveTwoBoneArmIK,
} from './characterHeadGeometry';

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
const HAIR_LAYER = '#1D1B26';
const SUIT_COLOR = '#0E111A';
const SUIT_LAPEL = '#181E2D';

// Exact upper arm & forearm lengths for analytical 2-bone IK reaching the keyboard
const UPPER_LEN = 0.24;
const FORE_LEN = 0.23;

// Pre-allocated IK vectors (zero GC in useFrame)
const _leftShoulder = new THREE.Vector3(-0.2, 0.305, 0.02);
const _rightShoulder = new THREE.Vector3(0.2, 0.305, 0.02);
const _leftTarget = new THREE.Vector3();
const _rightTarget = new THREE.Vector3();
const _leftPole = new THREE.Vector3(-0.65, -0.75, -0.25);
const _rightPole = new THREE.Vector3(0.65, -0.75, -0.25);
const _wavePole = new THREE.Vector3(0.9, -0.4, -0.1);

/**
 * Clean, handsome, stylized 3D developer character seated close to the desk.
 * - Non-round sculpted oval/angular head + flush curved painted face texture.
 * - Analytical 2-bone IK arms so BOTH hands and fingers genuinely rest on and
 *   type directly on the glowing mechanical keyboard keycaps.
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
  const leftForearmRef = useRef<THREE.Group>(null);
  const leftHandRef = useRef<THREE.Group>(null);

  const rightArmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const rightHandRef = useRef<THREE.Group>(null);

  const lastTexKeyRef = useRef<'open' | 'smile' | 'blink'>('open');

  const headGeometry = useMemo(() => buildSculptedHeadGeometry(44, 36), []);
  const faceGeometry = useMemo(() => buildSculptedFaceShellGeometry(0.76, 0.72, 30, 0.0024), []);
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
      headGeometry.dispose();
      faceGeometry.dispose();
      faceTextures.open.dispose();
      faceTextures.smile.dispose();
      faceTextures.blink.dispose();
    };
  }, [headGeometry, faceGeometry, faceTextures]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const elapsed = clock.getElapsedTime();

    // Swivel chair + character smoothly: PI faces desk (-Z), 0.34 greets camera
    if (swivelRef.current) {
      const targetRotY = isWaving ? 0.34 : Math.PI;
      swivelRef.current.rotation.y = reducedMotion
        ? targetRotY
        : THREE.MathUtils.damp(swivelRef.current.rotation.y, targetRotY, 4.5, dt);
    }

    // Subtle natural breathing
    const breath = reducedMotion ? 0 : Math.sin(elapsed * 2.1) * 0.007;
    if (torsoRef.current) {
      torsoRef.current.position.y = 0.62 + breath;
      torsoRef.current.rotation.x = THREE.MathUtils.damp(
        torsoRef.current.rotation.x,
        isWaving ? 0.0 : 0.05,
        5,
        dt
      );
    }

    // Natural head glances down toward the monitors/keyboard while coding
    if (headRef.current) {
      const headPitch = reducedMotion ? 0 : isWaving ? -0.02 : 0.1 + Math.sin(elapsed * 1.2) * 0.02;
      const headYaw = reducedMotion ? 0 : isWaving ? 0.06 : Math.sin(elapsed * 0.75) * 0.11;
      headRef.current.rotation.x = THREE.MathUtils.damp(headRef.current.rotation.x, headPitch, 6, dt);
      headRef.current.rotation.y = THREE.MathUtils.damp(headRef.current.rotation.y, headYaw, 6, dt);
    }

    // Crisp texture-swapped natural eye blink & greeting smile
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

    const ikBlend = reducedMotion ? 1 : 1 - Math.exp(-9 * dt);

    // Exact keyboard coordinates in TORSO local frame (origin y=0.62, z=-0.93, +Z faces desk):
    // - keyboard keycap top surface: world y = 0.834 => torso-local y = 0.214
    // - keyboard center: world z = -1.32 => torso-local z = 0.39
    // - wrist at torso-local y = 0.242, z = 0.335 => fingertips touch world y = 0.834, z = -1.32!
    const tapL = reducedMotion || isWaving ? 0 : Math.max(0, Math.sin(elapsed * 12)) * 0.012;
    const tapR = reducedMotion || isWaving ? 0 : Math.max(0, Math.cos(elapsed * 12.6 + 0.7)) * 0.012;
    const shiftL = reducedMotion || isWaving ? 0 : Math.sin(elapsed * 2.2) * 0.03;
    const shiftR = reducedMotion || isWaving ? 0 : Math.cos(elapsed * 2.5) * 0.03;

    if (leftArmRef.current && leftForearmRef.current) {
      if (isWaving) {
        _leftTarget.set(-0.27, 0.06, 0.14);
      } else {
        // Seated facing -Z: local -X is world +X (right side of keyboard from viewer)
        _leftTarget.set(-0.135 + shiftL, 0.258 - breath, 0.32);
      }
      solveTwoBoneArmIK(
        leftArmRef.current,
        leftForearmRef.current,
        _leftShoulder,
        _leftTarget,
        _leftPole,
        UPPER_LEN,
        FORE_LEN,
        ikBlend
      );
    }

    if (rightArmRef.current && rightForearmRef.current) {
      if (isWaving) {
        const waveX = reducedMotion ? 0.44 : 0.44 + Math.sin(elapsed * 8.5) * 0.075;
        const waveY = reducedMotion ? 0.56 : 0.56 + Math.cos(elapsed * 8.5) * 0.025;
        // Cleanly outward on +X beside shoulder, well away from the head!
        _rightTarget.set(waveX, waveY, 0.08);
        solveTwoBoneArmIK(
          rightArmRef.current,
          rightForearmRef.current,
          _rightShoulder,
          _rightTarget,
          _wavePole,
          UPPER_LEN,
          FORE_LEN,
          ikBlend
        );
      } else {
        _rightTarget.set(0.135 + shiftR, 0.258 - breath, 0.32);
        solveTwoBoneArmIK(
          rightArmRef.current,
          rightForearmRef.current,
          _rightShoulder,
          _rightTarget,
          _rightPole,
          UPPER_LEN,
          FORE_LEN,
          ikBlend
        );
      }
    }

    // Verified math: rx=0.92..1.05 places fingertips directly on F/J keys (y=0.838 -> 0.831, z=-1.33)
    if (leftHandRef.current) {
      leftHandRef.current.rotation.x = THREE.MathUtils.damp(
        leftHandRef.current.rotation.x,
        isWaving ? 0 : 0.92 + tapL * 10,
        14,
        dt
      );
    }
    if (rightHandRef.current) {
      rightHandRef.current.rotation.x = THREE.MathUtils.damp(
        rightHandRef.current.rotation.x,
        isWaving ? 0 : 0.92 + tapR * 10,
        14,
        dt
      );
    }
  });

  return (
    <group
      name="akbar-character-station"
      // Seated close to desk so thighs sit comfortably under tabletop and hands rest directly on keys
      position={[0, 0, -0.94]}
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
          {/* Seated thighs tucked neatly under desk */}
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
              <sphereGeometry args={[0.064, 16, 16]} />
              <meshStandardMaterial color={SUIT_COLOR} roughness={0.58} metalness={0.14} />
            </mesh>
            <mesh position={[0.162, 0.308, 0]} castShadow={castShadows}>
              <sphereGeometry args={[0.064, 16, 16]} />
              <meshStandardMaterial color={SUIT_COLOR} roughness={0.58} metalness={0.14} />
            </mesh>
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

            {/* Left Articulated IK Arm + Watch + Palm + Fingers touching keyboard */}
            <group ref={leftArmRef} position={[-0.2, 0.305, 0.02]}>
              <mesh position={[0, -UPPER_LEN / 2, 0]}>
                <capsuleGeometry args={[0.041, UPPER_LEN - 0.05, 8, 14]} />
                <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
              </mesh>
              <group ref={leftForearmRef} position={[0, -UPPER_LEN, 0]}>
                <mesh position={[0, -FORE_LEN / 2, 0]}>
                  <capsuleGeometry args={[0.036, FORE_LEN - 0.05, 8, 14]} />
                  <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
                </mesh>
                {/* Crisp white shirt cuff */}
                <mesh position={[0, -FORE_LEN + 0.022, 0]}>
                  <cylinderGeometry args={[0.035, 0.033, 0.02, 14]} />
                  <meshStandardMaterial color="#F1F5F9" roughness={0.7} />
                </mesh>
                {/* Silver wristwatch */}
                <mesh position={[0, -FORE_LEN + 0.004, 0]}>
                  <cylinderGeometry args={[0.037, 0.037, 0.016, 16]} />
                  <meshStandardMaterial color="#CBD5E1" roughness={0.16} metalness={0.94} />
                </mesh>
                <mesh position={[0, -FORE_LEN + 0.004, 0.036]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.015, 0.015, 0.009, 14]} />
                  <meshStandardMaterial color="#0F172A" roughness={0.12} metalness={0.85} />
                </mesh>
                {/* Articulated hand + 4 sculpted fingers resting flush on keycaps */}
                <group ref={leftHandRef} position={[0, -FORE_LEN - 0.012, 0]}>
                  <mesh position={[0, -0.022, 0]}>
                    <boxGeometry args={[0.068, 0.052, 0.024]} />
                    <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                  </mesh>
                  {[-0.024, -0.008, 0.008, 0.024].map((fx, fi) => (
                    <mesh key={fi} position={[fx, -0.062, 0.004]} rotation={[0.18, 0, 0]}>
                      <capsuleGeometry args={[0.007, 0.036, 4, 8]} />
                      <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                    </mesh>
                  ))}
                  {/* Thumb */}
                  <mesh position={[0.038, -0.036, 0.01]} rotation={[0.2, 0, -0.5]}>
                    <capsuleGeometry args={[0.008, 0.026, 4, 8]} />
                    <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                  </mesh>
                </group>
              </group>
            </group>

            {/* Right Articulated IK Arm + Palm + Fingers (typing / waving cleanly outward!) */}
            <group ref={rightArmRef} position={[0.2, 0.305, 0.02]}>
              <mesh position={[0, -UPPER_LEN / 2, 0]}>
                <capsuleGeometry args={[0.041, UPPER_LEN - 0.05, 8, 14]} />
                <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
              </mesh>
              <group ref={rightForearmRef} position={[0, -UPPER_LEN, 0]}>
                <mesh position={[0, -FORE_LEN / 2, 0]}>
                  <capsuleGeometry args={[0.036, FORE_LEN - 0.05, 8, 14]} />
                  <meshStandardMaterial color={SUIT_COLOR} roughness={0.6} metalness={0.12} />
                </mesh>
                <mesh position={[0, -FORE_LEN + 0.02, 0]}>
                  <cylinderGeometry args={[0.035, 0.033, 0.02, 14]} />
                  <meshStandardMaterial color="#F1F5F9" roughness={0.7} />
                </mesh>
                <group ref={rightHandRef} position={[0, -FORE_LEN - 0.012, 0]}>
                  <mesh position={[0, -0.022, 0]}>
                    <boxGeometry args={[0.068, 0.052, 0.024]} />
                    <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                  </mesh>
                  {[-0.024, -0.008, 0.008, 0.024].map((fx, fi) => (
                    <mesh key={fi} position={[fx, -0.062, 0.004]} rotation={[0.18, 0, 0]}>
                      <capsuleGeometry args={[0.007, 0.036, 4, 8]} />
                      <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                    </mesh>
                  ))}
                  <mesh position={[-0.038, -0.036, 0.01]} rotation={[0.2, 0, 0.5]}>
                    <capsuleGeometry args={[0.008, 0.026, 4, 8]} />
                    <meshStandardMaterial color={SKIN_BASE} roughness={0.64} />
                  </mesh>
                </group>
              </group>
            </group>

            {/* Clean defined Neck */}
            <mesh position={[0, 0.382, -0.006]}>
              <cylinderGeometry args={[0.05, 0.06, 0.1, 18]} />
              <meshStandardMaterial color={SKIN_SHADE} roughness={0.66} />
            </mesh>

            {/* --- Non-Round Sculpted Angular/Oval Head + Crisp Painted Face --- */}
            <group ref={headRef} position={[0, 0.556, 0.012]}>
              <pointLight
                position={[0, 0.04, 0.5]}
                color="#FFF6EF"
                intensity={isWaving ? 0.65 : 0.25}
                distance={1.6}
                decay={2}
              />

              {/* Sculpted sleek oval head with tapered jawline & defined chin */}
              <mesh geometry={headGeometry} castShadow={castShadows}>
                <meshStandardMaterial
                  color={SKIN_BASE}
                  roughness={0.65}
                  metalness={0.0}
                  emissive={hovered ? '#20C8E5' : '#000000'}
                  emissiveIntensity={hovered ? 0.08 : 0}
                />
              </mesh>

              {/* Proportional ears nestled against flatter temples */}
              {[-1, 1].map((side) => (
                <group
                  key={side}
                  position={[side * 0.125, -0.006, -0.01]}
                  rotation={[0, side * 0.14, 0]}
                >
                  <mesh scale={[0.38, 0.9, 0.68]}>
                    <sphereGeometry args={[0.034, 16, 14]} />
                    <meshStandardMaterial color={SKIN_SHADE} roughness={0.68} />
                  </mesh>
                </group>
              ))}

              {/* Subtle crisp nose bridge depth */}
              <mesh position={[0, -0.012, 0.136]} scale={[0.62, 0.9, 0.42]}>
                <sphereGeometry args={[0.013, 14, 12]} />
                <meshStandardMaterial color={SKIN_BASE} roughness={0.65} />
              </mesh>

              {/* Flush sculpted face shell with crisp painted eyes/brows/smile */}
              <mesh geometry={faceGeometry}>
                <meshStandardMaterial
                  ref={faceMatRef}
                  map={faceTextures.open}
                  transparent
                  alphaTest={0.01}
                  roughness={0.63}
                  metalness={0.0}
                  polygonOffset
                  polygonOffsetFactor={-2}
                  polygonOffsetUnits={-2}
                />
              </mesh>

              {/* Sleek modern short dark haircut contoured to the non-round head */}
              <group name="clean-short-hair">
                <mesh position={[0, 0.056, -0.016]} scale={[0.85, 0.99, 0.94]}>
                  <sphereGeometry args={[0.16, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.78} metalness={0.08} />
                </mesh>
                <mesh position={[0, 0.008, -0.068]} scale={[0.82, 0.94, 0.84]}>
                  <sphereGeometry args={[0.14, 24, 18]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.8} metalness={0.06} />
                </mesh>
                {/* Sharp textured fringe */}
                <mesh position={[0, 0.142, 0.064]} rotation={[-0.36, 0, -0.06]}>
                  <boxGeometry args={[0.168, 0.044, 0.072]} />
                  <meshStandardMaterial color={HAIR_LAYER} roughness={0.76} metalness={0.08} />
                </mesh>
                {/* Crisp short fade sides */}
                <mesh position={[-0.122, 0.032, 0.014]}>
                  <boxGeometry args={[0.024, 0.088, 0.066]} />
                  <meshStandardMaterial color={HAIR_COLOR} roughness={0.82} />
                </mesh>
                <mesh position={[0.122, 0.032, 0.014]}>
                  <boxGeometry args={[0.024, 0.088, 0.066]} />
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
