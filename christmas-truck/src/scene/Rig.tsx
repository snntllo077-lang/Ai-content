import {useThree} from '@react-three/fiber';
import {useMemo} from 'react';
import * as THREE from 'three';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {globalUniforms} from './glow';
import {SHUTTER, cameraAt} from './path';

const place = (cam: THREE.PerspectiveCamera, t: number, aspect: number) => {
  const c = cameraAt(t);
  cam.position.set(...c.pos);
  cam.fov = c.fov;
  cam.aspect = aspect;
  cam.near = 0.1;
  cam.far = 2500;
  cam.lookAt(...c.target);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld(true);
  return c;
};

/**
 * Drives the camera and the shared shader uniforms from the frame number.
 * Runs during render (not in an effect) so values are in place before
 * <ThreeCanvas> advances R3F for this frame.
 */
export const Rig: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const prevCam = useMemo(() => new THREE.PerspectiveCamera(), []);
  const t = frame / fps;
  const aspect = width / height;

  const c = place(camera, t, aspect);
  place(prevCam, t - SHUTTER / fps, aspect);

  globalUniforms.uTime.value = t;
  globalUniforms.uPrevViewProj.value.multiplyMatrices(prevCam.projectionMatrix, prevCam.matrixWorldInverse);
  globalUniforms.uRes.value.set(width, height);
  globalUniforms.uPx.value = height / 1080;
  globalUniforms.uScale.value = height / (2 * Math.tan(((c.fov * Math.PI) / 180) / 2));
  const dir = new THREE.Vector3(...c.target).sub(camera.position).normalize();
  globalUniforms.uSnowCenter.value.copy(camera.position).addScaledVector(dir, 24);
  return null;
};
