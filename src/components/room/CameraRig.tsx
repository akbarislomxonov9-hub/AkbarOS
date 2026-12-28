import { useEffect, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import * as THREE from 'three';

export interface ZoomTarget {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

interface CameraRigProps {
  reducedMotion: boolean;
  isSoftwareGl: boolean;
  viewMode: 'room' | 'window';
  zoomTarget: ZoomTarget | null;
  onZoomComplete: () => void;
}

const ENTRY_POS = { x: 3.35, y: 2.55, z: 4.85 };
const REST_POS = { x: 2.05, y: 1.92, z: 2.28 };
const REST_TARGET = { x: -0.1, y: 1.18, z: -1.42 };

// Standing right beside the window looking out at the animated street & skyline
const WINDOW_POS = { x: -2.02, y: 1.88, z: -0.32 };
const WINDOW_TARGET = { x: -8.2, y: 1.25, z: -0.32 };

export function CameraRig({
  reducedMotion,
  isSoftwareGl,
  viewMode,
  zoomTarget,
  onZoomComplete,
}: CameraRigProps) {
  const { camera } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const activeTweens = useRef<gsap.core.Tween[]>([]);
  const hasEnteredRef = useRef(false);
  const prevViewModeRef = useRef<'room' | 'window'>('room');

  const killTweens = () => {
    activeTweens.current.forEach((tw) => tw.kill());
    activeTweens.current = [];
  };

  // Smooth GSAP camera fly-in on first mount inside /room
  useEffect(() => {
    if (hasEnteredRef.current) return;
    hasEnteredRef.current = true;

    const controls = controlsRef.current;
    if (reducedMotion) {
      camera.position.set(REST_POS.x, REST_POS.y, REST_POS.z);
      if (controls) {
        controls.target.set(REST_TARGET.x, REST_TARGET.y, REST_TARGET.z);
        controls.update();
      }
      return;
    }

    camera.position.set(ENTRY_POS.x, ENTRY_POS.y, ENTRY_POS.z);
    if (controls) {
      controls.target.set(0, 1.35, -1.65);
      controls.update();
      controls.enabled = false;
    }

    const posTween = gsap.to(camera.position, {
      x: REST_POS.x,
      y: REST_POS.y,
      z: REST_POS.z,
      duration: 1.85,
      ease: 'power3.inOut',
      onComplete: () => {
        if (controlsRef.current) {
          controlsRef.current.enabled = true;
          controlsRef.current.update();
        }
      },
    });

    const targetTween = controls
      ? gsap.to(controls.target, {
          x: REST_TARGET.x,
          y: REST_TARGET.y,
          z: REST_TARGET.z,
          duration: 1.85,
          ease: 'power3.inOut',
          onUpdate: () => controls.update(),
        })
      : null;

    activeTweens.current = targetTween ? [posTween, targetTween] : [posTween];

    return killTweens;
  }, [camera, reducedMotion]);

  // Smoothly stand up & glide to the window (or back to the desk view!)
  useEffect(() => {
    if (!hasEnteredRef.current || zoomTarget) return;
    if (prevViewModeRef.current === viewMode) return;
    prevViewModeRef.current = viewMode;

    killTweens();
    const pos = viewMode === 'window' ? WINDOW_POS : REST_POS;
    const target = viewMode === 'window' ? WINDOW_TARGET : REST_TARGET;
    const controls = controlsRef.current;

    if (reducedMotion) {
      camera.position.set(pos.x, pos.y, pos.z);
      if (controls) {
        controls.target.set(target.x, target.y, target.z);
        controls.update();
        controls.enabled = true;
      }
      return;
    }

    if (controls) {
      controls.enabled = false;
    }

    const posTween = gsap.to(camera.position, {
      x: pos.x,
      y: pos.y,
      z: pos.z,
      duration: 1.25,
      ease: 'power3.inOut',
      onComplete: () => {
        if (controlsRef.current) {
          controlsRef.current.enabled = true;
          controlsRef.current.update();
        }
      },
    });

    const targetTween = controls
      ? gsap.to(controls.target, {
          x: target.x,
          y: target.y,
          z: target.z,
          duration: 1.25,
          ease: 'power3.inOut',
          onUpdate: () => controls.update(),
        })
      : null;

    activeTweens.current = targetTween ? [posTween, targetTween] : [posTween];

    return killTweens;
  }, [viewMode, camera, reducedMotion, zoomTarget]);

  // Zoom into monitor on click -> transition to /desktop
  useEffect(() => {
    if (!zoomTarget) return;
    killTweens();

    if (reducedMotion) {
      onZoomComplete();
      return;
    }

    const controls = controlsRef.current;
    if (controls) {
      controls.enabled = false;
    }

    const posTween = gsap.to(camera.position, {
      x: zoomTarget.position.x,
      y: zoomTarget.position.y,
      z: zoomTarget.position.z,
      duration: 1.05,
      ease: 'power3.inOut',
      onComplete: onZoomComplete,
    });

    const targetTween = controls
      ? gsap.to(controls.target, {
          x: zoomTarget.lookAt.x,
          y: zoomTarget.lookAt.y,
          z: zoomTarget.lookAt.z,
          duration: 1.05,
          ease: 'power3.inOut',
          onUpdate: () => controls.update(),
        })
      : null;

    activeTweens.current = targetTween ? [posTween, targetTween] : [posTween];

    return killTweens;
  }, [zoomTarget, camera, reducedMotion, onZoomComplete]);

  const isWindow = viewMode === 'window';

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping={!isSoftwareGl}
      dampingFactor={0.06}
      // Relaxed wide gaze limits when standing at the window overlooking the street!
      minDistance={isWindow ? 5.2 : 1.9}
      maxDistance={isWindow ? 7.6 : 4.35}
      minAzimuthAngle={isWindow ? -Math.PI * 0.92 : -0.35}
      maxAzimuthAngle={isWindow ? Math.PI * 0.92 : 1.15}
      minPolarAngle={isWindow ? 0.9 : 0.72}
      maxPolarAngle={isWindow ? 1.88 : 1.54}
      onStart={() => {
        if (!zoomTarget) {
          killTweens();
        }
      }}
    />
  );
}
