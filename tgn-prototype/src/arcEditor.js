/**
 * arcEditor.js — Interactive Arc Control Point Editor
 *
 * Enables drag-editing of TGN viewing arc keyframes directly in the 3D viewport.
 *
 * Control point types:
 *   ● Teal sphere   = Camera POSITION keyframe
 *   ● Orange sphere = P2 special (drawing view position)
 *   ◆ Amber sphere  = LookAt TARGET for that keyframe
 *   ─── Dashed line = Position → LookAt connector per keyframe
 */

import * as THREE from 'three';
import { DragControls } from 'three/addons/controls/DragControls.js';

// ─── MATERIALS ────────────────────────────────────────────────────────────────
const MAT_POS      = new THREE.MeshBasicMaterial({ color: 0x4ECDC4, depthTest: false, transparent: true, opacity: 0.9 });
const MAT_POS_P2   = new THREE.MeshBasicMaterial({ color: 0xFF6B35, depthTest: false, transparent: true, opacity: 0.95 });
const MAT_LOOKAT   = new THREE.MeshBasicMaterial({ color: 0xFFAA44, depthTest: false, transparent: true, opacity: 0.8 });
const MAT_LINE     = new THREE.LineDashedMaterial({ color: 0x888888, dashSize: 0.3, gapSize: 0.15, transparent: true, opacity: 0.5 });
const MAT_LABEL_BG = new THREE.MeshBasicMaterial({ color: 0x161b22, transparent: true, opacity: 0.8, depthTest: false });

// ─── ARC EDITOR ──────────────────────────────────────────────────────────────
export class ArcEditor {
  constructor(scene, camera, domElement, orbitControls) {
    this._scene          = scene;
    this._camera         = camera;
    this._domElement     = domElement;
    this._orbitControls  = orbitControls;

    this._group        = new THREE.Group();
    this._group.name   = 'arcEditor';
    this._scene.add(this._group);

    this._posPoints    = [];   // position control point meshes
    this._tgtPoints    = [];   // lookAt target meshes
    this._connectors   = [];   // dashed connector lines
    this._dragControls = null;
    this._arc          = null;
    this.active        = false;

    this._onArcChange  = null;  // fn(arc) — fires on every drag
  }

  onArcChange(fn) { this._onArcChange = fn; }

  // ─── ACTIVATE ──────────────────────────────────────────────────────
  activate(arc) {
    this.deactivate();
    this._arc    = arc;
    this.active  = true;

    this._buildPoints();
    this._setupDragControls();
  }

  // ─── DEACTIVATE ────────────────────────────────────────────────────
  deactivate() {
    this.active = false;

    if (this._dragControls) {
      this._dragControls.dispose();
      this._dragControls = null;
    }

    this._group.clear();
    this._posPoints  = [];
    this._tgtPoints  = [];
    this._connectors = [];
    this._arc        = null;

    if (this._orbitControls) this._orbitControls.enabled = true;
  }

  // ─── BUILD CONTROL POINTS ──────────────────────────────────────────
  _buildPoints() {
    const keyframes = this._arc.tgn.viewingArc.keyframes;

    keyframes.forEach((kf, i) => {
      const isP2 = Math.abs(kf.t - 0.5) < 0.05;

      // ── Position sphere ──────────────────────────────────────────
      const posSphere = new THREE.Mesh(
        new THREE.SphereGeometry(isP2 ? 0.45 : 0.35, 14, 14),
        (isP2 ? MAT_POS_P2 : MAT_POS).clone()
      );
      posSphere.position.set(...kf.position);
      posSphere.renderOrder = 999;
      posSphere.userData = { kfIndex: i, isLookAt: false, isP2 };
      this._group.add(posSphere);
      this._posPoints.push(posSphere);

      // ── LookAt sphere (smaller, octahedron shape) ────────────────
      const tgtSphere = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.25),
        MAT_LOOKAT.clone()
      );
      tgtSphere.position.set(...kf.lookAt);
      tgtSphere.renderOrder = 998;
      tgtSphere.userData = { kfIndex: i, isLookAt: true };
      this._group.add(tgtSphere);
      this._tgtPoints.push(tgtSphere);
    });

    this._rebuildConnectors();
  }

  // ─── CONNECTOR LINES (position → lookAt per keyframe) ─────────────
  _rebuildConnectors() {
    // Remove old
    this._connectors.forEach(l => this._group.remove(l));
    this._connectors = [];

    if (!this._arc) return;
    const keyframes = this._arc.tgn.viewingArc.keyframes;

    keyframes.forEach((kf, i) => {
      const pts = [
        new THREE.Vector3(...kf.position),
        new THREE.Vector3(...kf.lookAt),
      ];
      const geo  = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geo, MAT_LINE.clone());
      line.computeLineDistances();
      line.renderOrder = 997;
      this._group.add(line);
      this._connectors.push(line);
    });
  }

  // ─── DRAG CONTROLS ─────────────────────────────────────────────────
  _setupDragControls() {
    const draggables = [...this._posPoints, ...this._tgtPoints];

    this._dragControls = new DragControls(
      draggables,
      this._camera,
      this._domElement
    );

    // While dragging a point, disable orbit to avoid camera interference
    this._dragControls.addEventListener('dragstart', () => {
      if (this._orbitControls) this._orbitControls.enabled = false;
    });

    this._dragControls.addEventListener('drag', (e) => {
      const obj    = e.object;
      const kfIdx  = obj.userData.kfIndex;
      const kf     = this._arc.tgn.viewingArc.keyframes[kfIdx];

      if (obj.userData.isLookAt) {
        kf.lookAt = [obj.position.x, obj.position.y, obj.position.z];
        // Sync tgtPoints[kfIdx]
        this._tgtPoints[kfIdx].position.copy(obj.position);
      } else {
        kf.position = [obj.position.x, obj.position.y, obj.position.z];
        // Sync posPoints[kfIdx]
        this._posPoints[kfIdx].position.copy(obj.position);
      }

      // Rebuild arc curves from updated keyframes
      this._arc._buildCurves(this._arc.tgn.viewingArc.keyframes);

      // Redraw connector for this keyframe
      this._rebuildConnectors();

      // Notify app to refresh arc visualization
      this._onArcChange?.(this._arc);
    });

    this._dragControls.addEventListener('dragend', () => {
      // Re-enable orbit after drag completes (arc edit mode keeps it semi-disabled)
      if (this._orbitControls) this._orbitControls.enabled = true;
    });
  }

  // ─── LEGEND HELPER (returns formatted string for UI) ───────────────
  static getLegend() {
    return [
      { color: '#4ECDC4', label: 'Camera Position (drag to move)' },
      { color: '#FF6B35', label: 'P2 Drawing View position' },
      { color: '#FFAA44', label: 'LookAt Target (drag to aim)' },
    ];
  }
}
