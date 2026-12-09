import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* Small geometry helpers shared by the extracted apparatus models.
   Materials stay in stage3d.js and are passed in through the model context,
   so a model file only describes geometry, transforms and userData hooks. */

export function cyl(rt, rb, h, seg = 48, mat) {
  return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg, 1, false), mat);
}

export function torus(r, tube, mat, seg = 64) {
  return new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, seg), mat);
}

export function box(w, h, d, mat, r = 0.06) {
  return new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
}

export function sphere(radius, widthSegments = 24, heightSegments = 18, mat) {
  return new THREE.Mesh(new THREE.SphereGeometry(radius, widthSegments, heightSegments), mat);
}

export function plane(w, h, mat) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}
