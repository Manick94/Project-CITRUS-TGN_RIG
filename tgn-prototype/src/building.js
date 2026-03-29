/**
 * building.js — Procedural Demo Building Generator
 *
 * Generates a representative AEC building (2 floors, 16m×12m)
 * with Structural, Envelope, Architectural, and MEP elements.
 * No external IFC file required — fully self-contained.
 *
 *  Building coordinate system:
 *   Origin: SW corner, ground level
 *   X: East  (0→16m)
 *   Y: Up     (0→7m)
 *   Z: North  (0→12m)  ← South façade faces viewer at z<0
 */

import * as THREE from 'three';

// ─── CATEGORY TAGS ────────────────────────────────────────────────────────────
export const CAT = {
  STRUCTURAL:    'structural',
  ENVELOPE:      'envelope',
  ARCHITECTURAL: 'architectural',
  MEP:           'mep',
};

// ─── SHARED MATERIALS ─────────────────────────────────────────────────────────
function mat(color, opts = {}) {
  return new THREE.MeshLambertMaterial({ color, ...opts });
}
function matPhys(color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({ color, ...opts });
}

const BASE_MATS = {
  concrete:    mat(0x7a8088),
  concrete_lt: mat(0x9aa0a8),
  glass:       matPhys(0x88CCFF, { transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.1 }),
  glass_clear: matPhys(0xaaddff, { transparent: true, opacity: 0.22, roughness: 0.0, metalness: 0.15 }),
  drywall:     mat(0xddd5c0),
  steel_dk:    mat(0x4a505a),
  steel_lt:    mat(0x6a7080),
  floor_tile:  mat(0xc2b090),
  ceiling_t:   mat(0xf0ece4),
  duct:        mat(0xa08828),
  pipe_hot:    mat(0xc0372b),
  pipe_cold:   mat(0x2878b9),
  pipe_spr:    mat(0xcc4422),
  mullion:     mat(0x383e46),
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function mesh(geo, material, position, rotation = null, name = '') {
  const m = new THREE.Mesh(geo, material.clone());
  m.position.set(...position);
  if (rotation) m.rotation.set(...rotation);
  m.name = name;
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function box(wx, wy, wz, mat_, pos, name) {
  return mesh(new THREE.BoxGeometry(wx, wy, wz), mat_, pos, null, name);
}

function cyl(r, h, mat_, pos, rot, name) {
  return mesh(new THREE.CylinderGeometry(r, r, h, 10), mat_, pos, rot, name);
}

// ─── BUILDING GENERATOR ───────────────────────────────────────────────────────
export function createDemoBuilding(scene) {
  const W = 16, D = 12, FH = 3.5;   // width, depth, floor-to-floor height
  const FLOORS = 2;
  const SLAB_T = 0.22;               // slab thickness
  const COL_S  = 0.42;               // column cross-section
  const WALL_T = 0.22;               // exterior wall thickness
  const PART_T = 0.12;               // partition thickness

  // Groups by category
  const groups = {};
  for (const k of Object.values(CAT)) {
    groups[k] = new THREE.Group();
    groups[k].name = k;
    scene.add(groups[k]);
  }

  const elements = [];
  function add(mesh_, category, type, floor = null, extra = {}) {
    mesh_.userData = { category, type, floor, ...extra };
    groups[category].add(mesh_);
    elements.push(mesh_);
  }

  // Column grid positions
  const COL_X = [0, 8, 16];
  const COL_Z = [0, 6, 12];

  // ─── GROUND SLAB ──────────────────────────────────────────────────
  add(box(W, SLAB_T, D, BASE_MATS.floor_tile, [W/2, -SLAB_T/2, D/2], 'slab_ground'),
      CAT.STRUCTURAL, 'IfcSlab', -1);

  // ─── FLOOR SLABS + ROOF SLAB ──────────────────────────────────────
  for (let f = 1; f <= FLOORS; f++) {
    const y = f * FH;
    const isRoof = f === FLOORS;
    add(box(W, SLAB_T, D, isRoof ? BASE_MATS.concrete : BASE_MATS.ceiling_t,
            [W/2, y - SLAB_T/2, D/2], `slab_${f}`),
        CAT.STRUCTURAL, 'IfcSlab', f);
  }

  // ─── COLUMNS ──────────────────────────────────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yBase = f * FH;
    const colH  = FH - SLAB_T;
    for (const cx of COL_X) {
      for (const cz of COL_Z) {
        add(box(COL_S, colH, COL_S, BASE_MATS.concrete,
                [cx, yBase + colH/2, cz], `col_${f}_${cx}_${cz}`),
            CAT.STRUCTURAL, 'IfcColumn', f, { section: `${COL_S*1000}x${COL_S*1000}mm` });
      }
    }
  }

  // ─── BEAMS ────────────────────────────────────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yTop  = (f + 1) * FH - SLAB_T;
    const bh    = 0.42;
    const yMid  = yTop - bh/2;

    // E-W primary beams (along X axis, at each Z column line)
    for (const cz of COL_Z) {
      add(box(W, bh, 0.3, BASE_MATS.concrete_lt, [W/2, yMid, cz], `beam_ew_${f}_z${cz}`),
          CAT.STRUCTURAL, 'IfcBeam', f);
    }
    // N-S secondary beams (along Z axis, at each X column line)
    for (const cx of COL_X) {
      add(box(0.28, bh - 0.05, D, BASE_MATS.concrete_lt, [cx, yMid, D/2], `beam_ns_${f}_x${cx}`),
          CAT.STRUCTURAL, 'IfcBeam', f);
    }
  }

  // ─── ENVELOPE: SOUTH FAÇADE (z = 0) ──────────────────────────────
  // Floor 1: Glass curtain wall (lobby entry)
  const f1y = FH/2;
  // Glass panels (two bays: x=0→8, x=8→16)
  [[4, 7.5], [12, 7.5]].forEach(([xc, w], bi) => {
    add(box(w, FH - 0.1, 0.05, BASE_MATS.glass, [xc, f1y, 0], `glass_s_${bi}`),
        CAT.ENVELOPE, 'IfcCurtainWall', 0, { transmittance: 0.7 });
  });
  // Vertical mullions
  [0, 8, 16].forEach((mx, mi) => {
    add(box(0.06, FH, 0.1, BASE_MATS.mullion, [mx, f1y, 0], `mullion_s_${mi}`),
        CAT.ENVELOPE, 'IfcMember', 0);
  });
  // Horizontal transom at FH
  add(box(W, 0.08, 0.1, BASE_MATS.mullion, [W/2, FH - 0.04, 0], 'transom_s'),
      CAT.ENVELOPE, 'IfcMember', 0);

  // Floor 2: Precast concrete spandrel with strip windows
  const f2y = FH + FH/2;
  // Spandrel panels
  add(box(W, FH, WALL_T, BASE_MATS.concrete_lt, [W/2, f2y, 0], 'spandrel_s'),
      CAT.ENVELOPE, 'IfcWall', 1);
  // Strip windows (punch through spandrel appearance via separate glass planes)
  [[3, 1.8], [8, 1.8], [13, 1.8]].forEach(([wx], wi) => {
    add(box(2.8, 1.3, 0.06, BASE_MATS.glass_clear, [wx, FH + 2.3, 0.02], `win_s2_${wi}`),
        CAT.ENVELOPE, 'IfcWindow', 1, { glazingType: 'DoublePane' });
  });

  // ─── ENVELOPE: NORTH WALL (z = D) ─────────────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yMid = f * FH + FH/2;
    add(box(W, FH, WALL_T, BASE_MATS.concrete, [W/2, yMid, D], `wall_n_${f}`),
        CAT.ENVELOPE, 'IfcWall', f);
    // Two windows per floor
    [[4, yMid + 0.3], [12, yMid + 0.3]].forEach(([wx, wy], wi) => {
      add(box(2.2, 1.2, 0.07, BASE_MATS.glass, [wx, wy, D + 0.01], `win_n_${f}_${wi}`),
          CAT.ENVELOPE, 'IfcWindow', f);
    });
  }

  // ─── ENVELOPE: WEST WALL (x = 0) ──────────────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yMid = f * FH + FH/2;
    add(box(WALL_T, FH, D, BASE_MATS.concrete, [0, yMid, D/2], `wall_w_${f}`),
        CAT.ENVELOPE, 'IfcWall', f);
  }

  // ─── ENVELOPE: EAST WALL (x = W) ──────────────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yMid = f * FH + FH/2;
    add(box(WALL_T, FH, D, BASE_MATS.concrete, [W, yMid, D/2], `wall_e_${f}`),
        CAT.ENVELOPE, 'IfcWall', f);
    // East windows
    [3, 9].forEach((wz, wi) => {
      add(box(0.07, 1.5, 1.8, BASE_MATS.glass, [W + 0.01, f * FH + 1.8, wz], `win_e_${f}_${wi}`),
          CAT.ENVELOPE, 'IfcWindow', f);
    });
  }

  // ─── ARCHITECTURAL: INTERIOR PARTITIONS ──────────────────────────
  // Floor 1: Lobby (x=0-8) / Reception (x=8-16)
  // Lobby divider wall (N-S at x=8, z=0→6)
  add(box(PART_T, FH * 0.92, 6, BASE_MATS.drywall, [8, FH*0.46, 3], 'part_lobby_div'),
      CAT.ARCHITECTURAL, 'IfcWall', 0);
  // Corridor wall (E-W at z=6, x=0→8)
  add(box(8, FH * 0.88, PART_T, BASE_MATS.drywall, [4, FH*0.44, 6], 'part_corridor_ew'),
      CAT.ARCHITECTURAL, 'IfcWall', 0);
  // Server room (NE corner, x=12-16, z=8-12)
  add(box(4, FH * 0.9, PART_T, BASE_MATS.drywall, [14, FH*0.45, 8], 'part_server_s'),
      CAT.ARCHITECTURAL, 'IfcWall', 0);
  add(box(PART_T, FH * 0.9, 4, BASE_MATS.drywall, [12, FH*0.45, 10], 'part_server_w'),
      CAT.ARCHITECTURAL, 'IfcWall', 0);

  // Floor 2: Open office (2 partitions)
  add(box(PART_T, FH * 0.88, 6, BASE_MATS.drywall, [8, FH + FH*0.44, 3], 'part_f2_a'),
      CAT.ARCHITECTURAL, 'IfcWall', 1);
  add(box(8, FH * 0.88, PART_T, BASE_MATS.drywall, [4, FH + FH*0.44, 8], 'part_f2_b'),
      CAT.ARCHITECTURAL, 'IfcWall', 1);

  // Stair core walls (x=13-16, z=9-12, both floors)
  for (let f = 0; f < FLOORS; f++) {
    const yMid = f * FH + FH/2;
    add(box(3, FH, WALL_T * 1.5, BASE_MATS.concrete, [14.5, yMid, 9], `core_wall_s_${f}`),
        CAT.ARCHITECTURAL, 'IfcWall', f, { isCore: true });
    add(box(WALL_T * 1.5, FH, 3, BASE_MATS.concrete, [13, yMid, 10.5], `core_wall_w_${f}`),
        CAT.ARCHITECTURAL, 'IfcWall', f, { isCore: true });
  }

  // ─── MEP: MECHANICAL/ELECTRICAL/PLUMBING ─────────────────────────
  for (let f = 0; f < FLOORS; f++) {
    const yCeil = (f + 1) * FH - SLAB_T - 0.15;  // near underside of slab

    // Main supply air duct (E-W, zone B)
    add(box(13, 0.38, 0.55, BASE_MATS.duct,
            [7.5, yCeil - 0.19, 5], `duct_supply_${f}`),
        CAT.MEP, 'IfcDuctSegment', f, { service: 'SupplyAir', size: '550×380' });

    // Return air duct (E-W, zone A)
    add(box(13, 0.28, 0.42, BASE_MATS.duct,
            [7.5, yCeil - 0.14, 8], `duct_return_${f}`),
        CAT.MEP, 'IfcDuctSegment', f, { service: 'ReturnAir', size: '420×280' });

    // Duct drops / VAV boxes (at column grid, zone B)
    [4, 12].forEach((dx, di) => {
      add(box(0.5, 0.7, 0.5, BASE_MATS.duct,
              [dx, yCeil - 0.5, 5], `vav_${f}_${di}`),
          CAT.MEP, 'IfcFlowFitting', f, { service: 'VAV' });
    });

    // Hot water supply pipe (N-S along x=3.2)
    add(cyl(0.063, D - 0.5, BASE_MATS.pipe_hot,
            [3.2, yCeil - 0.55, D/2], [Math.PI/2, 0, 0], `pipe_hw_${f}`),
        CAT.MEP, 'IfcPipeSegment', f, { service: 'HotWaterSupply', dia: '125' });

    // Cold water supply pipe (N-S along x=3.6)
    add(cyl(0.05, D - 0.5, BASE_MATS.pipe_cold,
            [3.6, yCeil - 0.55, D/2], [Math.PI/2, 0, 0], `pipe_cw_${f}`),
        CAT.MEP, 'IfcPipeSegment', f, { service: 'ColdWaterSupply', dia: '100' });

    // Sprinkler main (E-W along z=4, z=9)
    [4, 9].forEach((sz, si) => {
      add(cyl(0.025, W - 1, BASE_MATS.pipe_spr,
              [W/2, yCeil - 0.38, sz], [0, 0, Math.PI/2], `spr_main_${f}_${si}`),
          CAT.MEP, 'IfcPipeSegment', f, { service: 'Sprinkler', dia: '50' });
    });

    // Electrical cable tray (E-W above ducts)
    add(box(13, 0.06, 0.3, BASE_MATS.steel_dk,
            [7.5, yCeil + 0.03, 3.5], `tray_${f}`),
        CAT.MEP, 'IfcCableCarrierSegment', f, { service: 'LV Power' });
  }

  // Count elements per category
  const counts = {};
  for (const [k, g] of Object.entries(groups)) {
    counts[k] = g.children.length;
  }

  return { groups, elements, counts, dimensions: { W, D, FH, FLOORS } };
}
