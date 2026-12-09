import * as THREE from 'three';
import { cyl, torus } from './kit.js';

export const meta = { id: 'conical', label: '锥形瓶', version: 1, labelY: 1.65, hitW: 1.3, hitH: 1.55, hitD: 1.3 };

export function build({ mats }) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.62, 1.12, 48, 1, true),
    mats.glassMat
  );
  body.name = 'conical-body';
  body.position.y = 0.62;
  body.renderOrder = 4;
  group.add(body);

  const bodyShell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.174, 0.624, 1.12, 40, 1, true),
    mats.glassShellMat
  );
  bodyShell.name = 'conical-shell';
  bodyShell.position.y = 0.62;
  bodyShell.renderOrder = 7;
  group.add(bodyShell);

  const neck = cyl(0.17, 0.18, 0.25, 36, mats.glassMat);
  neck.name = 'conical-neck';
  neck.position.y = 1.3;
  neck.renderOrder = 4;
  group.add(neck);

  const bottom = cyl(0.62, 0.62, 0.03, 48, mats.glassMat);
  bottom.name = 'conical-bottom';
  bottom.position.y = 0.06;
  bottom.renderOrder = 4;
  group.add(bottom);

  const rim = torus(0.17, 0.012, mats.glassEdgeMat, 40);
  rim.name = 'conical-rim';
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.43;
  rim.renderOrder = 5;
  group.add(rim);

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.5, 0.55, 40),
    mats.waterMat.clone()
  );
  liquid.name = 'liquid';
  liquid.position.y = 0.34;
  liquid.visible = false;
  group.add(liquid);
  group.userData.liquid = liquid;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
