import * as THREE from 'three';
import { box, plane } from './kit.js';

export const meta = { id: 'trough', label: '水槽', version: 1, labelY: 0.95, hitW: 1.95, hitH: 0.9, hitD: 1.45 };

export function build({ mats }) {
  const group = new THREE.Group();

  const outer = box(1.85, 0.62, 1.35, mats.metalMat, 0.08);
  outer.name = 'trough-outer';
  outer.position.y = 0.32;
  group.add(outer);

  const inner = box(
    1.65,
    0.12,
    1.15,
    new THREE.MeshStandardMaterial({ color: 0x6f8797, roughness: 0.28, metalness: 0.65, name: 'vcl-trough-inner' }),
    0.05
  );
  inner.name = 'trough-inner';
  inner.position.y = 0.58;
  group.add(inner);

  const water = plane(
    1.55,
    1.05,
    new THREE.MeshPhysicalMaterial({
      color: 0x91d5e2,
      transparent: true,
      opacity: 0.44,
      roughness: 0.08,
      depthWrite: false,
      name: 'vcl-trough-water'
    })
  );
  water.name = 'water';
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.62;
  group.add(water);
  group.userData.water = water;

  return { group, labelY: meta.labelY, hitW: meta.hitW, hitH: meta.hitH, hitD: meta.hitD };
}
