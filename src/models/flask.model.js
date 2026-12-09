import * as THREE from 'three';
import { cyl, torus } from './kit.js';

export const meta = { id: 'flask', label: '圆底烧瓶', version: 1, labelY: 1.55, hitW: 0.98, hitH: 1.5, hitD: 0.98 };

export function build({ mats }) {
  const group = new THREE.Group();

  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.46, 48, 32), mats.glassMat);
  ball.name = 'flask-body';
  ball.position.y = 0.55;
  ball.renderOrder = 4;
  group.add(ball);

  const ballShell = new THREE.Mesh(new THREE.SphereGeometry(0.465, 32, 20), mats.glassShellMat);
  ballShell.name = 'flask-shell';
  ballShell.position.y = 0.55;
  ballShell.renderOrder = 7;
  group.add(ballShell);

  const neck = cyl(0.16, 0.18, 0.65, 36, mats.glassMat);
  neck.name = 'flask-neck';
  neck.position.y = 1.0;
  neck.renderOrder = 4;
  group.add(neck);

  const rim = torus(0.16, 0.012, mats.glassEdgeMat, 40);
  rim.name = 'flask-rim';
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 1.33;
  rim.renderOrder = 5;
  group.add(rim);

  const liquid = new THREE.Mesh(
    new THREE.SphereGeometry(0.4, 40, 24, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48),
    mats.waterMat.clone()
  );
  liquid.name = 'liquid';
  liquid.position.y = 0.55;
  liquid.visible = false;
  group.add(liquid);
  group.userData.liquid = liquid;
  group.userData.liquidSphere = true;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
