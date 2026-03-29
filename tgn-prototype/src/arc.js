/**
 * arc.js — TGN Viewing Arc System
 *
 * Implements T3.2: Cinematic camera rigging along a controlled arc path.
 *
 * The arc is a CatmullRomCurve3 built from TGN keyframes.
 * Camera position AND lookAt both follow separate smooth curves.
 *
 * At t ≈ 0.5 (P2): view transitions to orthographic ("drawing view").
 */

import * as THREE from 'three';

const ORTHO_RANGE = 0.08;  // ±t distance around P2 to show ortho badge

export class ViewingArc {
  constructor(tgn) {
    this.tgn      = tgn;
    this.t        = 0;
    this.playing  = false;
    this.speed    = 0.0028;        // t per frame @ 60fps ≈ 6s traversal
    this._onUpdate = null;

    this._buildCurves(tgn.viewingArc.keyframes);
  }

  _buildCurves(keyframes) {
    const positions = keyframes.map(k => new THREE.Vector3(...k.position));
    const targets   = keyframes.map(k => new THREE.Vector3(...k.lookAt));

    this.posCurve = new THREE.CatmullRomCurve3(positions, false, 'catmullrom', 0.5);
    this.tgtCurve = new THREE.CatmullRomCurve3(targets,   false, 'catmullrom', 0.5);
  }

  /** Apply arc to camera at normalized position t (0→1) */
  applyToCamera(camera, t) {
    t = Math.max(0, Math.min(1, t));
    this.t = t;

    const pos = this.posCurve.getPointAt(t);
    const tgt = this.tgtCurve.getPointAt(t);

    camera.position.copy(pos);
    camera.lookAt(tgt);

    if (this._onUpdate) this._onUpdate(t);
  }

  /** Called each animation frame; returns true if still animating */
  update(camera) {
    if (!this.playing) return false;

    this.t += this.speed;

    if (this.t >= 1.0) {
      this.t = 1.0;
      this.playing = false;
      this.applyToCamera(camera, 1.0);
      return false;
    }

    this.applyToCamera(camera, this.t);
    return true;
  }

  play()  { this.playing = true; if (this.t >= 0.99) this.t = 0; }
  pause() { this.playing = false; }
  reset() { this.t = 0; this.playing = false; }

  isNearP2() {
    return Math.abs(this.t - 0.5) < ORTHO_RANGE;
  }

  onUpdate(fn) { this._onUpdate = fn; }

  /** Returns array of THREE.Vector3 sample points for visualization */
  getPathPoints(n = 80) {
    return this.posCurve.getPoints(n);
  }

  /** Returns the lookAt target at current t */
  getCurrentTarget() {
    return this.tgtCurve.getPointAt(this.t);
  }
}

// ─── ARC VISUALIZATION ────────────────────────────────────────────────────────
export class ArcVisualization {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'arcVisualization';

    this._tube    = null;
    this._markers = [];
    this._camIcon = null;
  }

  build(arc) {
    this.clear();

    const points = arc.getPathPoints(80);

    // Arc path tube
    const curve  = new THREE.CatmullRomCurve3(points);
    const tubeGeo = new THREE.TubeGeometry(curve, 80, 0.04, 6, false);
    this._tube = new THREE.Mesh(
      tubeGeo,
      new THREE.MeshBasicMaterial({ color: 0xFFAA44, transparent: true, opacity: 0.7 })
    );
    this.group.add(this._tube);

    // P1 / P2 / P3 markers (spheres)
    const keyTs = [0, 0.5, 1.0];
    const labels = ['P1', 'P2', 'P3'];
    const colors = [0x4ECDC4, 0xFF6B35, 0x4ECDC4];

    keyTs.forEach((t, i) => {
      const pos = arc.posCurve.getPointAt(t);
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshBasicMaterial({ color: colors[i] })
      );
      sphere.position.copy(pos);
      sphere.name = `arc_marker_${labels[i]}`;
      this._markers.push(sphere);
      this.group.add(sphere);
    });

    // Camera icon (small cone + box composite)
    this._camIcon = new THREE.Mesh(
      new THREE.ConeGeometry(0.25, 0.5, 6),
      new THREE.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.85 })
    );
    this._camIcon.name = 'camIcon';
    this.group.add(this._camIcon);
  }

  /** Move the camera icon to current arc position */
  update(arc) {
    if (!this._camIcon) return;
    const pos = arc.posCurve.getPointAt(arc.t);
    const tgt = arc.tgtCurve.getPointAt(arc.t);
    this._camIcon.position.copy(pos);
    this._camIcon.lookAt(tgt);
    // Tilt the cone to face the look direction
    this._camIcon.rotateX(Math.PI / 2);
  }

  addToScene(scene)      { scene.add(this.group); }
  removeFromScene(scene) { scene.remove(this.group); }

  show() { this.group.visible = true; }
  hide() { this.group.visible = false; }

  clear() {
    this.group.clear();
    this._tube    = null;
    this._markers = [];
    this._camIcon = null;
  }
}
