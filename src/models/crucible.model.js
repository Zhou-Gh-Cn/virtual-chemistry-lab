import * as THREE from 'three';
import { cyl, torus } from './kit.js';

export const meta = { id: 'crucible', label: '坩埚', version: 1, labelY: 0.62, hitW: 0.8, hitH: 0.6, hitD: 0.8 };

export function build({ mats }) {
  const group = new THREE.Group();

  const cup = cyl(
    0.33,
    0.28,
    0.38,
    40,
    new THREE.MeshPhysicalMaterial({ color: 0xe8edf1, roughness: 0.45, metalness: 0.05, name: 'vcl-ceramic' })
  );
  cup.name = 'crucible-cup';
  cup.position.y = 0.22;
  group.add(cup);

  const rim = torus(0.33, 0.025, mats.metalMat, 36);
  rim.name = 'crucible-rim';
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.41;
  group.add(rim);

  const lid = cyl(
    0.34,
    0.33,
    0.045,
    36,
    new THREE.MeshPhysicalMaterial({ color: 0xe0e7ec, roughness: 0.35, name: 'vcl-lid' })
  );
  lid.name = 'lid';
  lid.position.y = 0.44;
  lid.visible = false;
  group.add(lid);
  group.userData.lid = lid;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
