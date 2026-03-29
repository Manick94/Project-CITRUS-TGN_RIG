/**
 * volume.js — TGN Volume (Scope Box) Visualization
 *
 * Implements T3.1: 3D bounding box defining the area of attention.
 * Renders as an orange wireframe + semi-transparent fill.
 */

import * as THREE from 'three';

export class TGNVolume {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'tgnVolume';

    this._wire = null;
    this._fill = null;
    this._box3 = new THREE.Box3();
  }

  build(volumeData) {
    this.clear();

    const { min, max } = volumeData.bounds;
    const minV = new THREE.Vector3(...min);
    const maxV = new THREE.Vector3(...max);
    this._box3.set(minV, maxV);

    const size   = new THREE.Vector3();
    const center = new THREE.Vector3();
    this._box3.getSize(size);
    this._box3.getCenter(center);

    // Wireframe edges
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(size.x, size.y, size.z));
    this._wire = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0xFF6B35, linewidth: 2, transparent: true, opacity: 0.9 })
    );
    this._wire.position.copy(center);
    this.group.add(this._wire);

    // Translucent fill (back side only, so interior is visible)
    this._fill = new THREE.Mesh(
      new THREE.BoxGeometry(size.x, size.y, size.z),
      new THREE.MeshBasicMaterial({
        color: 0xFF6B35,
        transparent: true,
        opacity: 0.04,
        side: THREE.BackSide,
        depthWrite: false,
      })
    );
    this._fill.position.copy(center);
    this.group.add(this._fill);

    // Corner accent dashes at each corner
    this._addCornerAccents(center, size);
  }

  _addCornerAccents(center, size) {
    const hw = size.x / 2, hh = size.y / 2, hd = size.z / 2;
    const L  = Math.min(size.x, size.y, size.z) * 0.18;

    const corners = [
      [-hw, -hh, -hd], [ hw, -hh, -hd], [-hw,  hh, -hd], [ hw,  hh, -hd],
      [-hw, -hh,  hd], [ hw, -hh,  hd], [-hw,  hh,  hd], [ hw,  hh,  hd],
    ];
    const mat = new THREE.LineBasicMaterial({ color: 0xFF9955, transparent: true, opacity: 0.6 });

    corners.forEach(([cx, cy, cz]) => {
      const sx = Math.sign(cx) || 1;
      const sy = Math.sign(cy) || 1;
      const sz = Math.sign(cz) || 1;

      const pts = [
        // x-direction accent
        new THREE.Vector3(cx, cy, cz),
        new THREE.Vector3(cx - sx * L, cy, cz),
        // y-direction accent
        new THREE.Vector3(cx, cy, cz),
        new THREE.Vector3(cx, cy - sy * L, cz),
        // z-direction accent
        new THREE.Vector3(cx, cy, cz),
        new THREE.Vector3(cx, cy, cz - sz * L),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.LineSegments(geo, mat);
      line.position.copy(center);
      this.group.add(line);
    });
  }

  addToScene(scene)      { scene.add(this.group); }
  removeFromScene(scene) { scene.remove(this.group); }

  show() { this.group.visible = true; }
  hide() { this.group.visible = false; }

  clear() {
    this.group.clear();
    this._wire = null;
    this._fill = null;
  }

  /** Returns true if element's bounding box intersects the TGN volume */
  containsElement(element) {
    const bb = new THREE.Box3().setFromObject(element);
    return this._box3.intersectsBox(bb);
  }

  getBox3() { return this._box3.clone(); }
}
