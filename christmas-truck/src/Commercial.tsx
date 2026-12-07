import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Cars} from './scene/Cars';
import {Rig} from './scene/Rig';
import {Snow} from './scene/Snow';
import {Trees} from './scene/Trees';
import {Truck, WheelSpray} from './scene/Truck';
import {Environment, Ground, SUN_DIR, Sky} from './scene/World';

const Lights: React.FC = () => (
  <>
    <hemisphereLight args={['#c2c6dc', '#e6dacd', 0.8]} />
    {/* Low warm sun behind the tree line */}
    <directionalLight position={SUN_DIR.clone().multiplyScalar(120).toArray()} color="#ffb47e" intensity={2.4} />
    {/* Warm bounce fill from the camera side, as a commercial crew would add */}
    <directionalLight position={[-80, 25, -40]} color="#ffd6b3" intensity={1.5} />
  </>
);

/** Film grain + vignette, like a real camera negative. */
const Grade: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill
        style={{
          background: 'radial-gradient(ellipse 75% 70% at 50% 52%, rgba(0,0,0,0) 55%, rgba(8,6,18,0.55) 100%)',
        }}
      />
      <svg width="100%" height="100%" style={{position: 'absolute', opacity: 0.075, mixBlendMode: 'overlay'}}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={frame % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const Commercial: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height, durationInFrames} = useVideoConfig();
  const fade = interpolate(frame, [0, 8, durationInFrames - 10, durationInFrames - 1], [0.15, 1, 1, 0.0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <AbsoluteFill style={{backgroundColor: 'black'}}>
      <AbsoluteFill style={{opacity: fade, filter: 'contrast(1.05) saturate(1.08)'}}>
        <ThreeCanvas
          width={width}
          height={height}
          linear={false}
          gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05, powerPreference: 'high-performance'}}
          camera={{fov: 30, near: 0.1, far: 2500, position: [0, 2, 10]}}
        >
          <Rig />
          <Environment />
          <Lights />
          <Sky />
          <Ground />
          <Trees />
          <Truck />
          <WheelSpray />
          <Cars />
          <Snow />
        </ThreeCanvas>
        <Grade />
      </AbsoluteFill>
      <Audio src={staticFile('audio/mix.wav')} />
    </AbsoluteFill>
  );
};
