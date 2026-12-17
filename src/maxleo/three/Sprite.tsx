// Flat cut-out characters inside the 3D world: the SVG character is rasterised to a
// texture on a plane (outline + flat colours, like the reference), and it casts a real
// silhouette shadow onto the set.
import { useThree } from '@react-three/fiber';
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useDelayRender } from 'remotion';
import * as THREE from 'three';
import { Defs } from '../chars';

export type Box = { x: number; y: number; w: number; h: number }; // svg viewBox; ground (feet) at svg y = 0
export const KID_BOX: Box = { x: -320, y: -720, w: 640, h: 760 };
export const CHICK_BOX: Box = { x: -240, y: -340, w: 480, h: 360 };
export const PX = 0.0022; // metres per svg px (Max ≈ 1.35 m)

const RES = 1.6; // texture pixels per svg px

export const Cutout: React.FC<{
  el: React.ReactNode;
  box?: Box;
  position?: [number, number, number];
  rotY?: number;
  scale?: number;
  shadow?: boolean;
  billboard?: boolean;
  renderOrder?: number;
  res?: number;
}> = ({ el, box = KID_BOX, position = [0, 0, 0], rotY = 0, scale = 1, shadow = true, billboard, renderOrder, res = RES }) => {
  const markup = useMemo(
    () =>
      renderToStaticMarkup(
        <svg xmlns="http://www.w3.org/2000/svg" viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} width={box.w * res} height={box.h * res}>
          <Defs />
          {el}
        </svg>,
      ),
    [el, box, res],
  );
  const [canvas] = useState(() => {
    const c = document.createElement('canvas');
    c.width = Math.round(box.w * res);
    c.height = Math.round(box.h * res);
    return c;
  });
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  const depthMat = useMemo(() => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 }), [tex]);
  const { advance, camera } = useThree();
  const { delayRender, continueRender } = useDelayRender();
  const mesh = useRef<THREE.Mesh>(null);

  useEffect(() => {
    const h = delayRender('character texture');
    const img = new Image();
    let done = false;
    img.onload = () => {
      const ctx = canvas.getContext('2d')!;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      tex.needsUpdate = true;
      advance(performance.now());
      done = true;
      continueRender(h);
    };
    img.onerror = () => {
      done = true;
      continueRender(h);
    };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(markup);
    return () => {
      if (!done) continueRender(h);
    };
  }, [markup, canvas, tex, advance, delayRender, continueRender]);

  useLayoutEffect(() => {
    if (billboard && mesh.current) mesh.current.quaternion.copy(camera.quaternion);
  });

  const w = box.w * PX * scale;
  const hgt = box.h * PX * scale;
  const cy = (-box.y - box.h / 2) * PX * scale; // centre height above the feet
  const cx = (box.x + box.w / 2) * PX * scale;
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh ref={mesh} position={[cx, cy, 0]} castShadow={shadow} customDepthMaterial={depthMat} renderOrder={renderOrder}>
        <planeGeometry args={[w, hgt]} />
        <meshBasicMaterial map={tex} transparent alphaTest={0.02} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
};
