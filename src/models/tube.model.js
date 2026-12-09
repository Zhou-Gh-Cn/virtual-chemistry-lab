import * as THREE from 'three';
import { cyl, torus } from './kit.js';

export const meta = { id: 'tube', label: '试管', version: 1, labelY: 1.5, hitW: 0.4, hitH: 1.45, hitD: 0.4 };

export function build({ mats }) {
  const group = new THREE.Group();

  const tube = cyl(0.16, 0.13, 1.15, 36, mats.glassMat);
  tube.name = 'tube-wall';
  tube.position.y = 0.62;
  tube.renderOrder = 4;
  group.add(tube);

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.145, 28, 20), mats.glassMat);
  ball.name = 'tube-bottom';
  ball.position.y = 0.06;
  ball.scale.y = 0.8;
  ball.renderOrder = 4;
  group.add(ball);

  const rim = torus(0.16, 0.012, mats.glassEdgeMat, 40);
  rim.name = 'tube-rim';
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.2;
  rim.renderOrder = 5;
  group.add(rim);

  const liquid = cyl(0.135, 0.12, 0.78, 32, mats.waterMat.clone());
  liquid.name = 'liquid';
  liquid.position.y = 0.39;
  liquid.visible = false;
  group.add(liquid);
  group.userData.liquid = liquid;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
