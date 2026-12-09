import * as THREE from 'three';
import { box, cyl, torus } from './kit.js';

export const meta = { id: 'gasjar', label: '集气瓶', version: 1, labelY: 1.62, hitW: 1.18, hitH: 1.45, hitD: 1.18 };

export function build({ mats, makeGasMaterial }) {
  const group = new THREE.Group();

  const jar = cyl(0.55, 0.55, 1.25, 48, mats.glassMat);
  jar.name = 'gasjar-body';
  jar.position.y = 0.68;
  jar.renderOrder = 4;
  group.add(jar);

  const bottom = cyl(0.55, 0.55, 0.03, 48, mats.glassMat);
  bottom.name = 'gasjar-bottom';
  bottom.position.y = 0.06;
  bottom.renderOrder = 4;
  group.add(bottom);

  const rim = torus(0.56, 0.015, mats.glassEdgeMat, 48);
  rim.name = 'gasjar-rim';
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.32;
  rim.renderOrder = 5;
  group.add(rim);

  for (let k = 0; k < 4; k++) {
    const mark = torus(
      0.552,
      0.003,
      new THREE.MeshBasicMaterial({ color: 0xd7f2fa, transparent: true, opacity: 0.58, name: 'vcl-mark' }),
      32
    );
    mark.name = 'gasjar-mark-' + k;
    mark.rotation.x = Math.PI / 2;
    mark.position.y = 0.35 + k * 0.24;
    mark.renderOrder = 6;
    group.add(mark);
  }

  const cover = box(
    0.64,
    0.018,
    0.64,
    new THREE.MeshPhysicalMaterial({
      color: 0xd9f2fb,
      transparent: true,
      opacity: 0.22,
      roughness: 0.06,
      envMapIntensity: 2.0,
      clearcoat: 1,
      depthWrite: false,
      name: 'vcl-cover'
    }),
    0.01
  );
  cover.name = 'gasjar-cover';
  cover.position.set(0.02, 1.37, 0);
  cover.rotation.z = 0.035;
  cover.renderOrder = 6;
  group.add(cover);

  const gas = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.5, 1.05, 40, 1, true),
    makeGasMaterial()
  );
  gas.name = 'gas';
  gas.position.y = 0.66;
  gas.visible = false;
  group.add(gas);
  group.userData.gas = gas;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
