/**
 * fileManager.js — Model File Upload & Scene Loader
 *
 * Supports: GLB / GLTF (native), OBJ (Three.js loader)
 * Roadmap:  IFC (web-ifc), FBX, DWG/DXF
 *
 * Loaded models are auto-centered and scaled to fit the ~16m building envelope.
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader  } from 'three/addons/loaders/OBJLoader.js';

// ─── FORMAT REGISTRY ──────────────────────────────────────────────────────────
export const FORMAT_SUPPORT = {
  glb:  { label: 'GLB',   status: 'supported', icon: '✅' },
  gltf: { label: 'GLTF',  status: 'supported', icon: '✅' },
  obj:  { label: 'OBJ',   status: 'supported', icon: '✅' },
  ifc:  { label: 'IFC',   status: 'roadmap',   icon: '🔜' },
  fbx:  { label: 'FBX',   status: 'roadmap',   icon: '🔜' },
  dxf:  { label: 'DXF',   status: 'roadmap',   icon: '🔜' },
};

function formatBytes(bytes) {
  if (bytes < 1024)        return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ─── FILE MANAGER ─────────────────────────────────────────────────────────────
export class FileManager {
  constructor(threeScene) {
    this._scene      = threeScene;
    this._files      = [];          // FileEntry[]
    this._gltfLoader = new GLTFLoader();
    this._objLoader  = new OBJLoader();
    this._onChange   = null;        // callback(files[])
    this._onStatus   = null;        // callback(id, status, message)
  }

  /** Called whenever file list changes */
  onChange(fn) { this._onChange = fn; }

  /** Called with per-file status updates (loading, error, ok) */
  onStatus(fn) { this._onStatus = fn; }

  get files() { return this._files; }

  // ─── ADD FILES (from <input> or drag-drop) ──────────────────────────
  async addFiles(fileList) {
    const added = [];
    for (const file of fileList) {
      const ext  = file.name.split('.').pop().toLowerCase();
      const info = FORMAT_SUPPORT[ext];

      const entry = {
        id:      crypto.randomUUID(),
        name:    file.name,
        size:    file.size,
        sizeStr: formatBytes(file.size),
        ext,
        supported: info?.status === 'supported',
        status:  info?.status === 'supported' ? 'ready' : 'unsupported',
        statusMsg: info?.status === 'roadmap'
          ? `${info.label} support is on the roadmap`
          : '',
        url:     URL.createObjectURL(file),
        group:   null,
        loaded:  false,
      };

      this._files.push(entry);
      added.push(entry);
    }

    this._emit();
    return added;
  }

  // ─── LOAD MODEL INTO SCENE ──────────────────────────────────────────
  async loadModel(id) {
    const entry = this._files.find(f => f.id === id);
    if (!entry) return;
    if (entry.loaded) { this.unloadModel(id); return; }
    if (!entry.supported) return;

    entry.status = 'loading';
    this._emitStatus(id, 'loading', 'Loading…');
    this._emit();

    try {
      let group;

      if (entry.ext === 'glb' || entry.ext === 'gltf') {
        group = await this._loadGLTF(entry.url);
      } else if (entry.ext === 'obj') {
        group = await this._loadOBJ(entry.url);
      } else {
        throw new Error(`Unsupported format: .${entry.ext}`);
      }

      // Auto-center and fit to scene
      this._fitToScene(group);

      // Tag all meshes for later cleanup
      group.name = `usermodel_${id}`;
      group.userData.fileId = id;

      this._scene.add(group);

      entry.group   = group;
      entry.loaded  = true;
      entry.status  = 'loaded';
      entry.statusMsg = 'Loaded';

      this._emitStatus(id, 'loaded', 'Loaded ✓');
    } catch (err) {
      entry.status    = 'error';
      entry.statusMsg = err.message;
      this._emitStatus(id, 'error', err.message);
    }

    this._emit();
  }

  // ─── UNLOAD (remove from scene) ─────────────────────────────────────
  unloadModel(id) {
    const entry = this._files.find(f => f.id === id);
    if (!entry || !entry.loaded || !entry.group) return;

    this._scene.remove(entry.group);
    entry.group   = null;
    entry.loaded  = false;
    entry.status  = 'ready';
    entry.statusMsg = '';

    this._emit();
  }

  // ─── REMOVE FILE ENTIRELY ───────────────────────────────────────────
  removeFile(id) {
    const idx = this._files.findIndex(f => f.id === id);
    if (idx === -1) return;

    const entry = this._files[idx];
    if (entry.loaded && entry.group) this._scene.remove(entry.group);
    URL.revokeObjectURL(entry.url);
    this._files.splice(idx, 1);

    this._emit();
  }

  // ─── LOADERS ────────────────────────────────────────────────────────
  _loadGLTF(url) {
    return new Promise((resolve, reject) => {
      this._gltfLoader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(new Error(`GLTF load failed: ${err.message ?? err}`))
      );
    });
  }

  _loadOBJ(url) {
    return new Promise((resolve, reject) => {
      this._objLoader.load(
        url,
        (obj) => {
          // Apply a neutral material if none present
          obj.traverse(child => {
            if (child.isMesh && !child.material) {
              child.material = new THREE.MeshLambertMaterial({ color: 0x999999 });
            }
          });
          resolve(obj);
        },
        undefined,
        (err) => reject(new Error(`OBJ load failed: ${err.message ?? err}`))
      );
    });
  }

  // ─── AUTO-FIT ───────────────────────────────────────────────────────
  _fitToScene(group) {
    const box = new THREE.Box3().setFromObject(group);
    if (box.isEmpty()) return;

    const size   = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0.001) {
      const targetSize = 16;
      const scale = targetSize / maxDim;
      group.scale.setScalar(scale);
      // Re-compute after scaling
      box.setFromObject(group);
      box.getCenter(center);
    }

    // Center on building origin (8, y=0, 6)
    group.position.x += 8  - center.x;
    group.position.y += -box.min.y; // sit on ground
    group.position.z += 6  - center.z;
  }

  // ─── INTERNAL ───────────────────────────────────────────────────────
  _emit()                      { this._onChange?.(this._files); }
  _emitStatus(id, s, msg)      { this._onStatus?.(id, s, msg); }
}
