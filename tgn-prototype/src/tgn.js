/**
 * tgn.js — TGN Data Structures + 3 Demo TGN Containers
 *
 * Implements the TGN (TanGeriNe) data schema based on the
 * Tangerine Focus specification (T0, T3.1, T3.2, T3.6, T3.8, T3.11)
 *
 * JSON-LD context: https://tangerinefocus.com/tgn/1.0
 */

// ─── TGN DATA SCHEMA ──────────────────────────────────────────────────────────
export class TGN {
  constructor(data) {
    this.context    = 'https://tangerinefocus.com/tgn/1.0';
    this.type       = 'TGN';
    this.guid       = data.guid;
    this.name       = data.name;
    this.description = data.description;

    // T0.2 — Model Call
    this.modelCall  = data.modelCall;

    // T3.1 — Volume (scope box)
    this.volume     = data.volume;

    // T3.2 — Viewing Arc
    this.viewingArc = data.viewingArc;

    // T3.6 — Filter Criteria
    this.filters    = data.filters;

    // T3.8 — Style Controls
    this.styles     = data.styles;

    // T3.11 — Progressive Display Control
    this.progressiveDisplay = data.progressiveDisplay ?? { enabled: false };
  }

  toJSON() {
    return {
      '@context': this.context,
      '@type':    this.type,
      guid:       this.guid,
      name:       this.name,
      description: this.description,
      modelCall:  this.modelCall,
      volume:     this.volume,
      viewingArc: this.viewingArc,
      filters:    this.filters,
      styles:     this.styles,
      progressiveDisplay: this.progressiveDisplay,
    };
  }

  static fromJSON(json) {
    return new TGN({
      guid:        json.guid,
      name:        json.name,
      description: json.description,
      modelCall:   json.modelCall,
      volume:      json.volume,
      viewingArc:  json.viewingArc,
      filters:     json.filters,
      styles:      json.styles,
      progressiveDisplay: json.progressiveDisplay,
    });
  }
}

// ─── DEMO TGN LIBRARY ─────────────────────────────────────────────────────────
//
// Building: W=16, D=12, FH=3.5 per floor, 2 floors
// South face at z=0 (facing viewer at z < 0)
//
export const DEMO_TGNS = [
  new TGN({
    guid: 'urn:uuid:tgn-001-citrus',
    name: 'South Façade Entry',
    description: 'Visual close study of the main entry glazing system and ground-floor lobby spatial quality. Viewing arc sweeps from exterior perspective to orthographic elevation to interior.',

    modelCall: {
      model:          'demo-building-citrus',
      spatialContext: 'Ground Floor / Entry Lobby',
      ifcSpatial:     'IfcBuildingStorey/Level_01',
    },

    // T3.1 — Scope box defines the area of attention
    volume: {
      type:   'Rectangular',
      bounds: { min: [-1, -0.2, -9], max: [17, 3.8, 4] },
    },

    // T3.2 — S-curve arc: entry perspective → drawing view → interior view
    viewingArc: {
      type: 'S_CURVE',
      keyframes: [
        // P1 — Far exterior perspective (approach)
        { t: 0.0,  position: [8, 3.2, -18], lookAt: [8, 1.6, 0] },
        // Approach
        { t: 0.3,  position: [8, 2.2,  -9], lookAt: [8, 1.6, 0] },
        // P2 — Drawing view: head-on elevation (orthographic moment)
        { t: 0.5,  position: [8, 1.8,  -5.5], lookAt: [8, 1.8, 0] },
        // Entry threshold
        { t: 0.75, position: [4, 1.7,   0.5], lookAt: [8, 1.7, 2] },
        // P3 — Interior perspective (lobby looking toward curtain wall)
        { t: 1.0,  position: [4, 1.5,   4],   lookAt: [8, 2.0, 0] },
      ],
    },

    filters: {
      categories: ['structural', 'envelope', 'architectural'],
      mepVisible: false,
    },

    styles: {
      structural:    { opacity: 0.95 },
      envelope:      { opacity: 0.38, highlight: true },
      architectural: { opacity: 1.0 },
      mep:           { opacity: 0.0 },
    },
  }),

  new TGN({
    guid: 'urn:uuid:tgn-002-citrus',
    name: 'MEP Ceiling Coordination',
    description: 'Coordination study of mechanical ductwork, plumbing, and electrical systems in the Ground Floor ceiling plenum — Zone B. Demonstrates clash detection context and spatial coordination.',

    modelCall: {
      model:          'demo-building-citrus',
      spatialContext: 'Ground Floor Ceiling Plenum / Zone B (x=2→14, z=3→10)',
      ifcSpatial:     'IfcSpace/CeilingPlenum_GF_ZoneB',
    },

    volume: {
      type:   'Rectangular',
      bounds: { min: [1.5, 2.4, 2.5], max: [14.5, 3.55, 10.5] },
    },

    viewingArc: {
      type: 'S_CURVE',
      keyframes: [
        // P1 — Above, oblique perspective looking down into plenum
        { t: 0.0,  position: [8, 9,   -3],  lookAt: [8, 2.9, 6.5] },
        { t: 0.25, position: [8, 6,   -1],  lookAt: [8, 2.9, 6.5] },
        // P2 — Head-on section through ceiling plenum
        { t: 0.5,  position: [8, 3.8, -3.5], lookAt: [8, 2.9, 6.5] },
        { t: 0.75, position: [2, 3.2,  6.5], lookAt: [8, 3.0, 6.5] },
        // P3 — Looking east through plenum (coordination view)
        { t: 1.0,  position: [-3, 3.1, 6.5], lookAt: [10, 2.95, 6.5] },
      ],
    },

    filters: {
      categories: ['structural', 'mep'],
      mepVisible: true,
    },

    styles: {
      structural:    { opacity: 0.25 },
      envelope:      { opacity: 0.0 },
      architectural: { opacity: 0.0 },
      mep:           { opacity: 1.0, highlight: true },
    },
  }),

  new TGN({
    guid: 'urn:uuid:tgn-003-citrus',
    name: 'Floor 2 Office Layout',
    description: 'Overview study of the upper floor office layout, structural grid, daylighting penetration, and MEP distribution. Demonstrates TGN for programming/design review at floor-plate scale.',

    modelCall: {
      model:          'demo-building-citrus',
      spatialContext: 'Level 2 / Office Zone',
      ifcSpatial:     'IfcBuildingStorey/Level_02',
    },

    volume: {
      type:   'Rectangular',
      bounds: { min: [-1, 3.3, -1], max: [17, 7.2, 13] },
    },

    viewingArc: {
      type: 'ARC',
      keyframes: [
        // P1 — SE oblique bird's-eye (cinematic approach)
        { t: 0.0,  position: [18, 14,  -10], lookAt: [8, 5.5, 6] },
        { t: 0.25, position: [12, 10,  -6],  lookAt: [8, 5.2, 6] },
        // P2 — South elevation, near-orthographic
        { t: 0.5,  position: [8,   8,  -8],  lookAt: [8, 5.2, 6] },
        { t: 0.75, position: [-4,  9,   4],  lookAt: [8, 5.5, 6] },
        // P3 — West oblique (secondary elevation)
        { t: 1.0,  position: [-8,  8,  10],  lookAt: [8, 5.5, 6] },
      ],
    },

    filters: {
      categories: ['structural', 'envelope', 'architectural', 'mep'],
      mepVisible: true,
    },

    styles: {
      structural:    { opacity: 1.0 },
      envelope:      { opacity: 0.28 },
      architectural: { opacity: 1.0 },
      mep:           { opacity: 0.7 },
    },
  }),
];
