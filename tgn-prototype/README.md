# TGN-RIG · Project CITRUS Demo

**Cinematic Intent Technical Rigs for Universal Study**
_A functional prototype of the TGN (TanGeriNe) Visual Close Study system for AEC digital models._

---

## Quick Start (2 minutes)

### Prerequisites
- **Node.js 18+** — download at https://nodejs.org if not installed
- A modern browser (Chrome, Edge, or Firefox)

### Run Locally

```bash
# 1. Open a terminal in this folder
cd tgn-prototype

# 2. Install dependencies (once)
npm install

# 3. Start the demo
npm start

# 4. Open in browser:  http://localhost:5173
```

The app runs **100% locally** — no internet connection required after install.

---

## What This Demonstrates

| Feature | TGN Component | Demo Interaction |
|---------|--------------|-----------------|
| **Scope Volume** | T3.1 | Orange wireframe box around area of study |
| **Cinematic Arc** | T3.2 | S-curve/arc camera path P1→P2→P3 |
| **Drawing View** | T3.2 | Near-orthographic at P2 (badge appears) |
| **TGN Wheel** | T3.2 | Drag the bottom slider to scrub through arc |
| **Model Filtering** | T3.6 | Toggle Structural / Envelope / Arch / MEP |
| **Style Controls** | T3.8 | Opacity sliders per category |
| **Progressive Display** | T3.11 | Play button auto-animates the arc |
| **TGN Portability** | T2 | Export TGN JSON for any viewing platform |
| **Exploded View** | T3.7 | Explode slider separates element categories |

---

## Demo Script (3 minutes for investors)

1. **Start** — 3D procedural building loads. Orbit freely with mouse.

2. **Load TGN 1: "South Façade Entry"**
   - Orange volume box appears around the lobby glazing zone
   - Arc path (yellow tube) shows P1→P2→P3 camera trajectory
   - Press **▶ PLAY ARC** — camera sweeps from exterior approach through the glass wall
   - At the center (P2), the "ORTHOGRAPHIC · DRAWING VIEW" badge appears
   - *"This is what TGN does: captures looking with intent — approach, study, enter"*

3. **Load TGN 2: "MEP Ceiling Coordination"**
   - Volume switches to the ceiling plenum zone
   - Structural fades to 25% — MEP systems highlighted
   - Play arc shows the coordination study sequence
   - *"Same concept, different study — filters/styles travel with the TGN"*

4. **Style override live** — drag the Structural opacity slider to 0%, then back
   - *"Per-element style control, non-destructive, lives in the TGN data*"

5. **Export TGN JSON** — click the Export button
   - *"This JSON file is the TGN. Platform-independent. Share it, load it anywhere."*

6. **Explode view** — drag the Explode slider
   - *"TGN can encode exploded views and assembly sequences (T3.7)"*

---

## Architecture

```
tgn-prototype/
├── index.html          # UI shell (header, sidebars, arc wheel)
├── src/
│   ├── main.js         # App orchestrator
│   ├── main.css        # Dark theme UI
│   ├── scene.js        # Three.js renderer + OrbitControls
│   ├── building.js     # Procedural AEC building (Structural/Arch/MEP)
│   ├── tgn.js          # TGN data schema + 3 demo containers
│   ├── arc.js          # Viewing arc (CatmullRomCurve3 + camera rigging)
│   ├── volume.js       # Scope box visualization (T3.1)
│   └── ui.js           # UI controller (all DOM interactions)
├── package.json
└── README.md
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| 3D Graphics | Three.js r170 + WebGL |
| Camera System | CatmullRomCurve3 (cinematic rigging) |
| Build / Dev | Vite 5 |
| Data Format | TGN JSON-LD (Tangerine Focus spec) |
| Runtime | Browser (Chrome/Edge/Firefox) |

---

## TGN Data Format (JSON-LD)

```json
{
  "@context": "https://tangerinefocus.com/tgn/1.0",
  "@type": "TGN",
  "guid": "urn:uuid:tgn-001-citrus",
  "name": "South Façade Entry",
  "volume": {
    "type": "Rectangular",
    "bounds": { "min": [-1, -0.2, -9], "max": [17, 3.8, 4] }
  },
  "viewingArc": {
    "type": "S_CURVE",
    "keyframes": [
      { "t": 0.0, "position": [8, 3.2, -18], "lookAt": [8, 1.6, 0] },
      { "t": 0.5, "position": [8, 1.8, -5.5], "lookAt": [8, 1.8, 0] },
      { "t": 1.0, "position": [4, 1.5, 4],   "lookAt": [8, 2.0, 0] }
    ]
  },
  "filters": { "categories": ["structural", "envelope", "architectural"] },
  "styles":  { "envelope": { "opacity": 0.38, "highlight": true } }
}
```

---

## Contact

**Rob Snyder** — Tangerine Focus
rob.snyder@tangerinefocus.com | https://tangerinefocus.com

_"Drawing is the vehicle for looking with intent — at models mental, physical, and digital — and showing that you did."_
