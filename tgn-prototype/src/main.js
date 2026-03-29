/**
 * main.js — TGN-RIG Prototype · Project CITRUS
 *
 * App orchestrator — integrates:
 *   SceneManager · DemoBuilding · TGN system · ViewingArc
 *   TGNVolume · FileManager · ArcEditor · CameraHelper · UIController
 */

import * as THREE from 'three';
import { SceneManager }                  from './scene.js';
import { createDemoBuilding }            from './building.js';
import { ViewingArc, ArcVisualization }  from './arc.js';
import { TGNVolume }                     from './volume.js';
import { FileManager }                   from './fileManager.js';
import { ArcEditor }                     from './arcEditor.js';
import { UIController }                  from './ui.js';

// ─── LOADING ──────────────────────────────────────────────────────────────────
function setLoadProgress(pct, text) {
  document.getElementById('loading-fill').style.width = `${pct}%`;
  document.getElementById('loading-text').textContent = text;
}

// ─── APP ──────────────────────────────────────────────────────────────────────
class App {
  constructor() {
    this._activeTGN       = null;
    this._arc             = null;
    this._arcViz          = new ArcVisualization();
    this._volume          = new TGNVolume();
    this._building        = null;
    this._orbitMode       = false;
    this._playing         = false;
    this._explode         = 0;
    this._explodeOrigins  = new Map();
    this._cameraHelperOn  = false;
    this._arcEditing      = false;

    this._init();
  }

  async _init() {
    setLoadProgress(10, 'Initializing renderer…');
    await this._sleep(50);

    const canvas = document.getElementById('canvas');
    this.scene   = new SceneManager(canvas);

    setLoadProgress(25, 'Generating building model…');
    await this._sleep(30);

    this._building = createDemoBuilding(this.scene.scene);

    setLoadProgress(50, 'Setting up TGN systems…');
    await this._sleep(30);

    this._arcViz.addToScene(this.scene.scene);
    this._arcViz.hide();
    this._volume.addToScene(this.scene.scene);
    this._volume.hide();

    // File manager
    this._fileManager = new FileManager(this.scene.scene);

    // Arc editor (needs camera + DOM element + orbit controls)
    this._arcEditor = new ArcEditor(
      this.scene.scene,
      this.scene.camera,
      canvas,
      this.scene.controls
    );
    this._arcEditor.onArcChange((arc) => {
      // Rebuild arc visualization when control points are dragged
      this._arcViz.build(arc);
      // Re-apply camera to current t
      arc.applyToCamera(this.scene.camera, arc.t);
      // Update ghost camera helper
      this._syncCameraHelper();
    });

    setLoadProgress(75, 'Starting UI…');
    await this._sleep(30);

    this.ui = new UIController(this);
    this.ui.updateElementCounts(this._building.counts);
    this.ui.bindFileManager(this._fileManager);

    setLoadProgress(100, 'Ready!');
    await this._sleep(400);

    document.getElementById('loading-overlay').classList.add('hidden');

    this.scene.onFrame((delta) => this._onFrame(delta));
    this.scene.start();
    this.scene.flyTo([8, 8, -22], [8, 3.5, 6], 90);
  }

  // ─── FRAME LOOP ───────────────────────────────────────────────────────
  _onFrame(_delta) {
    if (this._playing && this._arc) {
      const stillGoing = this._arc.update(this.scene.camera);
      const t = this._arc.t;

      this.ui.syncArcT(t);
      this._arcViz.update(this._arc);
      this._syncCameraHelper();

      if (!stillGoing) {
        this._playing = false;
        this.ui.syncPlayState(false);
      }
    }
  }

  // ─── TGN LOAD ─────────────────────────────────────────────────────────
  loadTGN(tgn) {
    this._activeTGN = tgn;
    this._playing   = false;

    // Exit arc edit mode if active
    if (this._arcEditing) this._setArcEditMode(false);

    if (this._arc) this._arc.pause();

    this._arc = new ViewingArc(tgn);

    this._volume.build(tgn.volume);
    this._volume.show();

    this._arcViz.build(this._arc);
    this._arcViz.show();

    const cats = tgn.filters.categories || [];
    this.applyFilters({
      structural:    cats.includes('structural'),
      envelope:      cats.includes('envelope'),
      architectural: cats.includes('architectural'),
      mep:           cats.includes('mep') || tgn.filters.mepVisible,
    });

    for (const [cat, cfg] of Object.entries(tgn.styles)) {
      if (cfg.opacity !== undefined) this.setOpacity(cat, cfg.opacity);
    }

    this._arc.applyToCamera(this.scene.camera, 0);
    this.scene.setOrbitEnabled(false);
    this._orbitMode = false;

    // Activate camera helper when a TGN loads
    if (this._cameraHelperOn) this._syncCameraHelper();

    document.getElementById('btn-orbit').classList.remove('active');
    document.getElementById('btn-orbit').textContent = '⊕ Free Orbit';
  }

  // ─── CAMERA HELPER ────────────────────────────────────────────────────
  toggleCameraHelper() {
    this._cameraHelperOn = !this._cameraHelperOn;
    this.scene.setCameraHelperVisible(this._cameraHelperOn);
    if (this._cameraHelperOn && this._arc) this._syncCameraHelper();
    return this._cameraHelperOn;
  }

  _syncCameraHelper() {
    if (!this._cameraHelperOn || !this._arc) return;
    const pos = this._arc.posCurve.getPointAt(this._arc.t);
    const tgt = this._arc.tgtCurve.getPointAt(this._arc.t);
    this.scene.updateTGNCamera(pos, tgt);
  }

  // ─── ARC EDIT MODE ────────────────────────────────────────────────────
  toggleArcEdit() {
    if (!this._arc) return false;
    this._setArcEditMode(!this._arcEditing);
    return this._arcEditing;
  }

  _setArcEditMode(active) {
    this._arcEditing = active;

    if (active) {
      // Enter edit: enable orbit so user can rotate view while editing
      this.scene.setOrbitEnabled(true);
      this._playing = false;
      if (this._arc) this._arc.pause();
      this.ui.syncPlayState(false);
      this._arcEditor.activate(this._arc);
    } else {
      this._arcEditor.deactivate();
      // Restore controlled mode
      if (!this._orbitMode) this.scene.setOrbitEnabled(false);
    }

    document.getElementById('arc-edit-badge').classList.toggle('hidden', !active);
    document.getElementById('btn-edit-arc').classList.toggle('active',   active);
  }

  // ─── ARC CONTROLS ─────────────────────────────────────────────────────
  scrubArc(t) {
    if (!this._arc) return;
    this._arc.applyToCamera(this.scene.camera, t);
    this._arcViz.update(this._arc);
    this._syncCameraHelper();
  }

  toggleArcPlay() {
    if (!this._arc) return false;
    if (this._arcEditing) this._setArcEditMode(false);
    if (this._playing) {
      this._arc.pause();
      this._playing = false;
    } else {
      this._arc.play();
      this._playing = true;
      this.scene.setOrbitEnabled(false);
    }
    return this._playing;
  }

  resetArc() {
    if (!this._arc) return;
    this._playing = false;
    this._arc.reset();
    this._arc.applyToCamera(this.scene.camera, 0);
    this._arcViz.update(this._arc);
    this._syncCameraHelper();
  }

  // ─── ORBIT MODE ───────────────────────────────────────────────────────
  setOrbitMode(enabled) {
    this._orbitMode = enabled;
    this._playing   = false;
    if (this._arc) this._arc.pause();
    this.ui.syncPlayState(false);
    this.scene.setOrbitEnabled(enabled);
  }

  // ─── FILTERS ──────────────────────────────────────────────────────────
  applyFilters(visible) {
    for (const [cat, group] of Object.entries(this._building.groups)) {
      group.visible = visible[cat] !== false;
    }
  }

  // ─── OPACITY ──────────────────────────────────────────────────────────
  setOpacity(category, opacity) {
    const group = this._building.groups[category];
    if (!group) return;

    group.traverse(obj => {
      if (obj.isMesh && obj.material) {
        const mat      = obj.material;
        const isGlass  = mat.color && (mat.color.r < 0.6 && mat.color.b > 0.5);
        if (opacity < 1.0 || isGlass) {
          mat.transparent = true;
          mat.opacity     = isGlass ? Math.min(opacity * 0.5, 0.45) : opacity;
        } else {
          mat.transparent = false;
          mat.opacity     = 1.0;
        }
        mat.needsUpdate = true;
      }
    });
  }

  // ─── EXPLODE ──────────────────────────────────────────────────────────
  setExplode(factor) {
    this._explode = factor;
    const center  = new THREE.Vector3(8, 3.5, 6);

    this._building.elements.forEach(el => {
      if (!this._explodeOrigins.has(el.uuid)) {
        this._explodeOrigins.set(el.uuid, el.position.clone());
      }
      const origin = this._explodeOrigins.get(el.uuid);
      const dir    = origin.clone().sub(center).normalize();
      const cat    = el.userData.category;
      const scale  = { structural: 1.0, envelope: 2.5, architectural: 1.8, mep: 3.5 }[cat] ?? 1.5;
      el.position.copy(origin).add(dir.multiplyScalar(factor * scale * 4));
    });
  }

  // ─── FILE MANAGER DELEGATES ───────────────────────────────────────────
  async loadModelFile(id)  { await this._fileManager.loadModel(id); }
  unloadModelFile(id)      { this._fileManager.unloadModel(id); }
  removeModelFile(id)      { this._fileManager.removeFile(id); }

  // ─── UTILS ────────────────────────────────────────────────────────────
  _sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
}

// Boot
const app = new App();
window._tgnApp = app;
