/**
 * scene.js — Three.js Scene Setup + Render Loop
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;

    // ─── RENDERER ────────────────────────────────────────────────────
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping       = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace  = THREE.SRGBColorSpace;

    // ─── SCENE ───────────────────────────────────────────────────────
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x080c10);
    this.scene.fog = new THREE.Fog(0x080c10, 50, 140);

    // ─── CAMERAS ─────────────────────────────────────────────────────
    this.camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
    this.camera.position.set(8, 6, -20);
    this.camera.lookAt(8, 3.5, 6);

    // ─── CONTROLS (orbit) ────────────────────────────────────────────
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.set(8, 3.5, 6);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance   = 2;
    this.controls.maxDistance   = 80;
    this.controls.enabled       = true; // disabled during arc playback

    // ─── LIGHTING ────────────────────────────────────────────────────
    // Ambient
    const ambient = new THREE.AmbientLight(0xd0e0f0, 0.55);
    this.scene.add(ambient);

    // Directional sun (from SW, high angle)
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.1);
    sun.position.set(-15, 28, -20);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far  = 100;
    sun.shadow.camera.left = sun.shadow.camera.bottom = -30;
    sun.shadow.camera.right = sun.shadow.camera.top = 30;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    // Fill light from NE
    const fill = new THREE.DirectionalLight(0xe8f4ff, 0.4);
    fill.position.set(20, 10, 15);
    this.scene.add(fill);

    // Subtle ground bounce
    const bounce = new THREE.HemisphereLight(0x809ab0, 0x3a3028, 0.3);
    this.scene.add(bounce);

    // ─── GROUND GRID ─────────────────────────────────────────────────
    const gridHelper = new THREE.GridHelper(60, 60, 0x1e2530, 0x1a1f28);
    gridHelper.position.set(8, -0.01, 6);
    this.scene.add(gridHelper);

    // ─── TGN GHOST CAMERA + HELPER ───────────────────────────────────
    // Visualises where the TGN camera is looking (frustum cone in scene)
    this.tgnCamera = new THREE.PerspectiveCamera(48, 1.6, 0.4, 12);
    this.tgnCameraHelper = new THREE.CameraHelper(this.tgnCamera);
    // Custom orange color for the frustum lines
    this.tgnCameraHelper.setColors(
      new THREE.Color(0xFF6B35),  // frustum
      new THREE.Color(0xFF9966),  // cone
      new THREE.Color(0xFFCC88),  // up
      new THREE.Color(0x4ECDC4),  // target
      new THREE.Color(0x4ECDC4),  // cross
    );
    this.tgnCameraHelper.visible = false;
    this.scene.add(this.tgnCameraHelper);

    // ─── RESIZE HANDLING ─────────────────────────────────────────────
    this._setupResize();

    // ─── ANIMATION STATE ─────────────────────────────────────────────
    this._frameCallbacks = [];
    this._clock = new THREE.Clock();
    this._animating = false;
  }

  _setupResize() {
    const resize = () => {
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
    };
    new ResizeObserver(resize).observe(this.canvas.parentElement);
    resize();
  }

  /** Register a per-frame callback: fn(delta) */
  onFrame(fn) {
    this._frameCallbacks.push(fn);
  }

  /** Start the render loop */
  start() {
    if (this._animating) return;
    this._animating = true;
    const loop = () => {
      requestAnimationFrame(loop);
      const delta = this._clock.getDelta();
      this.controls.update();
      this._frameCallbacks.forEach(fn => fn(delta));
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  /** Enable/disable orbit controls */
  setOrbitEnabled(enabled) {
    this.controls.enabled = enabled;
  }

  /** Fly camera to a position/target with smooth lerp (n frames) */
  flyTo(position, target, frames = 120) {
    const startPos = this.camera.position.clone();
    const startTgt = this.controls.target.clone();
    const endPos   = new THREE.Vector3(...position);
    const endTgt   = new THREE.Vector3(...target);

    let f = 0;
    const fly = () => {
      f++;
      const alpha = 1 - Math.pow(1 - f / frames, 3); // ease-out cubic
      this.camera.position.lerpVectors(startPos, endPos, alpha);
      this.controls.target.lerpVectors(startTgt, endTgt, alpha);
      this.camera.lookAt(this.controls.target);
      if (f < frames) requestAnimationFrame(fly);
    };
    fly();
  }

  /** Update the ghost TGN camera to a position + lookAt target */
  updateTGNCamera(position, target) {
    this.tgnCamera.position.copy(position);
    this.tgnCamera.lookAt(target);
    this.tgnCamera.updateMatrixWorld(true);
    this.tgnCameraHelper.update();
  }

  /** Show or hide the camera helper frustum */
  setCameraHelperVisible(visible) {
    this.tgnCameraHelper.visible = visible;
  }

  /** Set scene background color */
  setBackground(hex) {
    this.scene.background = new THREE.Color(hex);
    this.scene.fog.color  = new THREE.Color(hex);
  }
}
