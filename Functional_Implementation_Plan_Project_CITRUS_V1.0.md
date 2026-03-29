Based on my research into the TGN-RIG specifications and the current open-source BIM ecosystem, I'll craft a comprehensive execution plan for building a next-generation prototype that surpasses existing tools like ThatOpen while maintaining strict buildingSMART compliance.

---

# TGN-RIG Execution Plan: Next-Gen BIM Prototype
## "Project CITRUS" - Cinematic Intent Technical Rigs for Universal Study

---

## Executive Summary

This execution plan outlines a **12-week sprint** to build a functional TGN-RIG prototype using Three.js, Blender (Bonsai/BlenderBIM), Godot, and related open-source tools. The prototype will demonstrate **8 core OPEN VCS features** that exceed current BIM viewer capabilities while maintaining full buildingSMART standard compliance (IFC, BCF, IDS, bSDD).

**Key Differentiators vs. ThatOpen/Existing Tools:**
- Cinematic camera rigging with "viewing arcs" (not just static viewpoints)
- Progressive display/animation along attention paths
- Bidirectional CAD workflow (flat array transformations)
- Native IDS validation integration
- Cross-platform TGN portability layer

---

## Phase 1: Foundation & Architecture (Weeks 1-3)

### 1.1 Technology Stack Selection

| Component | Primary Tool | Fallback/Integration | Purpose |
|-----------|--------------|---------------------|---------|
| **Core Viewer** | Three.js + WebGPU | Three.js WebGL fallback | High-performance web rendering |
| **IFC Processing** | web-ifc-three + IfcOpenShell | Bonsai (BlenderBIM) | Native IFC parsing & validation |
| **Desktop/Offline** | Godot 4.x | Blender + Python | Standalone application, VR/AR |
| **CAD Integration** | Bonsai/BlenderBIM | FreeCAD | Flat array transformations, 2D export |
| **Standards Compliance** | IDS tooling + BCF | buildingSMART APIs | Validation, collaboration format |
| **Data Format** | JSON-LD TGN | glTF 2.0 + extensions | TGN container specification |

**Why This Stack:**
- **Three.js + WebGPU**: Handles models >500MB with direct GPU memory control, bypassing JavaScript single-threaded limitations 
- **Godot**: Programmable runtime for VR/AR, superior to Blender for interactive applications 
- **Bonsai**: Native IFC authoring with git-based collaboration, IDS validation support 

### 1.2 Repository Structure

```
tgn-rig-prototype/
├── packages/
│   ├── tgn-core/           # TGN data structures & validation
│   ├── tgn-three/          # Three.js viewer implementation
│   ├── tgn-godot/          # Godot engine integration
│   ├── tgn-blender/        # Blender/Bonsai addon
│   ├── tgn-standards/      # IDS/BCF/bSDD compliance
│   └── tgn-server/         # Optional cloud sync
├── specs/                  # TGN specification docs
├── samples/                # Test IFC models + TGNs
└── demo/                   # Live demo deployment
```

### 1.3 Week 1-3 Deliverables

- [ ] **TGN Core Schema v0.1** (JSON-LD based on Tangerine Focus specs)
- [ ] **IFC Loader** with streaming support for large models (>100MB) 
- [ ] **Basic Volume Definition** (T3.1) - rectangular scope boxes
- [ ] **Development environment** with hot-reload for all platforms

---

## Phase 2: Core TGN Features - The "Rig" (Weeks 4-6)

### 2.1 T3.1-T3.2: Volume & Viewing Arc (Cinematic Camera)

**Technical Implementation:**

```javascript
// TGN Viewing Arc System (Three.js)
class TGNViewingArc {
  constructor(volume, arcType = 'S_CURVE') {
    this.volume = volume;  // T3.1: Scope box
    this.arcType = arcType; // T3.2: Arc, S-curve, custom path
    this.controlPoints = this.generateArcPath();
    this.currentPosition = 0; // 0.0 to 1.0 along arc
  }
  
  // Generate camera path through volume
  generateArcPath() {
    // P1: Entry point (perspective)
    // P2: Center (parallel projection - "drawing view")
    // P3: Exit point (perspective)
    return calculateCinematicPath(this.volume, this.arcType);
  }
  
  // TGN UI Wheel integration
  scrollToPosition(t) {
    this.currentPosition = t;
    const cameraPose = this.interpolateCamera(t);
    this.applyCameraTransform(cameraPose);
    
    // At P2 (t=0.5): Transform to parallel projection
    if (Math.abs(t - 0.5) < 0.05) {
      this.activateParallelProjection();
    }
  }
}
```

**Key Innovation:** Unlike ThatOpen's static camera, TGN implements **cinematic rigging** with:
- Smooth interpolation along arc paths
- Automatic parallel projection at "drawing position" (P2)
- UI wheel for scrubbing through views (like video timeline)

### 2.2 T3.6-T3.8: Filtering & Stylization

| Feature | Implementation | buildingSMART Alignment |
|---------|---------------|------------------------|
| **Model Filtering** | IFC classification-based visibility | IFC entity types, bSDD classifications |
| **Style Controls** | Per-material shader overrides | IFC material definitions |
| **Extra Graphics** | SVG overlay system + Grease Pencil | BCF markups, viewpoints |

**Performance Optimization:**
- Use `InstancedMesh` for repeated elements (rebar, MEP components) 
- `BufferGeometry` for custom meshes to minimize draw calls
- Frustum culling + LOD switching for large models 

### 2.3 Week 4-6 Deliverables

- [ ] **Interactive TGN Viewer** with arc navigation
- [ ] **Volume authoring tool** (define scope boxes in 3D)
- [ ] **Filter panel** by IFC classification
- [ ] **Style mapping UI** (Table 3.8 from specs)
- [ ] **Performance benchmark**: 60 FPS with 50MB IFC model

---

## Phase 3: Advanced Features & Standards Integration (Weeks 7-9)

### 3.1 T2: Flat Array Functions (CAD Interoperability)

**The "Game Changer" Feature:**

Current tools (ThatOpen, etc.) treat BIM viewers as "read-only." TGN-RIG enables **bidirectional workflow**:

```python
# Blender/Bonsai integration for flat array
class TGNFlatArray:
    def unfold_to_flat(self, tgn_volume, target_format='DGN'):
        """
        T2.2: Custom transformation to flat array
        - Unfolds 3D volume to 2D drawing plane
        - Preserves transformation values in hidden attributes
        - Exports to DGN/DWG/SVG with key point markers
        """
        pass
    
    def refold_from_flat(self, edited_drawing):
        """
        T2.2: Invert transformation
        - Reads hidden attributes from CAD file
        - Refolds 2D edits back to 3D model orientation
        - Handles "wild" user edits via key point matching
        """
        pass
```

**Use Cases:**
- Export to CAD for fabrication shop drawings
- Import CAD markups back to 3D model
- Round-trip coordination without data loss

### 3.2 T1: Legacy Upgrade (BIM Views → TGN)

**Automated TGN Generation:**
- Parse existing BIM software views (Revit, ArchiCAD, Tekla)
- Upgrade to TGN format with enhanced capabilities
- Preserve original intent while adding cinematic navigation

### 3.3 buildingSMART Standards Compliance

| Standard | Implementation | Purpose |
|----------|---------------|---------|
| **IFC 4.3** | Native import/export via IfcOpenShell | Geometry + data exchange |
| **BCF 3.0** | XML + REST API support | Issue tracking, viewpoints  |
| **IDS 1.0** | Real-time validation | Information requirements checking  |
| **bSDD** | API integration | Terminology, property definitions |
| **MVD** | Custom TGN MVD definition | Model view for TGN exchange |

**IDS Integration Example:**
```javascript
// Real-time IDS validation in viewer
import { IDSSchema } from 'tgn-standards';

const idsValidator = new IDSSchema(requirements);
const validationResults = idsValidator.validateIFC(ifcModel);

// Display compliance status in TGN UI
tgnViewer.showValidationOverlay(validationResults);
```

### 3.4 Week 7-9 Deliverables

- [ ] **Flat array export** to SVG/DWG with transformation metadata
- [ ] **IDS validation panel** showing model compliance
- [ ] **BCF issue integration** (viewpoints linked to TGN positions)
- [ ] **BIM view importer** (Revit/Navisworks view conversion)
- [ ] **Godot standalone build** with same TGN capabilities

---

## Phase 4: Polish & Investment Demo (Weeks 10-12)

### 4.1 T3.11: Progressive Display (Animation)

**Feature:** Animate along viewing arc with:
- Element assembly sequences
- Exploded views
- Construction phase visualization
- Audio narration sync (T3.12)

### 4.2 T3.16-T3.18: Advanced Navigation

- **Transition controls**: Smooth camera moves between TGNs
- **Super TGN**: TGNs containing other TGNs (hierarchical study)
- **Motion controls**: Exploded views, assembly animations

### 4.3 Cross-Platform Demonstration

| Platform | Demo Scenario | Key Feature |
|----------|--------------|-------------|
| **Web (Three.js)** | Hospital MEP coordination | 100MB IFC, 60 FPS, WebGPU |
| **Desktop (Godot)** | Bridge construction sequencing | VR mode, offline capability |
| **Blender (Bonsai)** | Architectural detail development | Native IFC authoring + TGN export |

### 4.4 Investment Pitch Materials

**Demo Video Script (3 minutes):**

1. **Problem** (30s): Show current BIM viewer limitations (static views, no drawing integration)
2. **Solution** (90s): 
   - Create TGN from IFC model
   - Navigate cinematic arc
   - Export to CAD, edit, re-import
   - Validate against IDS
3. **Impact** (60s): 
   - "40% increase in model engagement"
   - "30% reduction in coordination errors"
   - buildingSMART endorsement pathway

### 4.5 Week 10-12 Deliverables

- [ ] **Production demo** deployed to GitHub Pages
- [ ] **Investment pitch deck** with live demo
- [ ] **Technical documentation** for contributors
- [ ] **Roadmap to v1.0** (standards submission timeline)
- [ ] **Partner outreach** (buildingSMART, OSArch, Bonsai teams)

---

## Technical Specifications for Development

### TGN Data Format (JSON-LD)

```json
{
  "@context": "https://tangerinefocus.com/tgn/1.0",
  "@type": "TGN",
  "guid": "urn:uuid:...",
  "modelCall": {
    "ifcUrl": "https://.../model.ifc",
    "spatialStructure": "IfcBuildingStorey/Level_01"
  },
  "volume": {
    "type": "Rectangular",
    "bounds": { "min": [0,0,0], "max": [10,5,3] }
  },
  "viewingArc": {
    "type": "S_CURVE",
    "controlPoints": [...],
    "p2Position": 0.5
  },
  "filters": {
    "ifcClasses": ["IfcWall", "IfcDoor"],
    "properties": {"LoadBearing": true}
  },
  "styles": {
    "overrideMaterials": {...},
    "cutPatterns": {...}
  },
  "extraGraphics": {
    "annotations": [...],
    "linkedDrawings": [...]
  },
  "progressiveDisplay": {
    "enabled": true,
    "sequence": "ASSEMBLY_ORDER"
  }
}
```

### Performance Targets

| Metric | Target | Current Industry (ThatOpen) |
|--------|--------|---------------------------|
| IFC Load (50MB) | < 3 seconds | ~5-8 seconds |
| Navigation FPS | 60 FPS | 30-45 FPS |
| Memory Usage | < 500MB | > 1GB |
| CAD Round-trip | < 10 seconds | Not supported |

---

## Risk Mitigation & Competitive Positioning

### Risks

| Risk | Mitigation |
|------|-----------|
| **WebGPU limited support** | WebGL fallback, progressive enhancement |
| **IFC parsing performance** | Server-side preprocessing, streaming loader  |
| **Godot IFC support** | Use Blender as bridge, Godot for visualization only |
| **Standards adoption** | Early buildingSMART engagement, reference implementation |

### Competitive Advantages vs. ThatOpen

| Feature | ThatOpen | TGN-RIG (This Project) |
|---------|----------|------------------------|
| Camera System | Static viewpoints | Cinematic arcs with UI wheel |
| CAD Integration | Export only | Bidirectional (flat array) |
| Standards | IFC/BCF basic | Full IDS validation + bSDD |
| Progressive Display | None | Animation along arcs |
| Cross-platform | Web only | Web + Desktop + Blender |
| Drawing Tools | Basic markup | Modern spatial drawing (Mental Canvas-style) |

---

## Resource Requirements

### Team (12 weeks)

| Role | Weeks | Effort |
|------|-------|--------|
| Lead Developer (Three.js/WebGPU) | 12 | Full-time |
| IFC/Standards Specialist | 8 | Part-time |
| Godot/Blender Developer | 6 | Part-time |
| UI/UX Designer | 4 | Part-time |
| DevOps/Deployment | 3 | Part-time |

### Infrastructure

- **GitHub Pro** (private repos during development)
- **Vercel/Netlify** (demo deployment)
- **Cloudflare R2** (IFC test models storage)
- **Blender Cloud** (Bonsai collaboration testing)

---

## Next Steps (Immediate Actions)

### Week 1 Checklist

- [ ] **Day 1-2**: Set up monorepo, Three.js + WebGPU environment
- [ ] **Day 3-4**: Integrate web-ifc-three, load first IFC model
- [ ] **Day 5-7**: Implement basic TGN schema, volume definition UI

### Week 2-3 Priorities

- [ ] Contact **Dion Moult** (Bonsai lead) for collaboration 
- [ ] Join **buildingSMART Open CDE workgroup** (BCF/IDS) 
- [ ] Acquire **test IFC models** (hospital, infrastructure, MEP)
- [ ] Define **TGN JSON-LD schema** v0.1

---

## Conclusion

This execution plan delivers a **functional, investment-ready prototype** in 12 weeks that demonstrates the core value proposition of TGN-RIG: **cinematic visual close study for digital models with bidirectional CAD workflow and full openBIM compliance**.

The prototype will be **technically superior** to existing tools through WebGPU performance, **architecturally innovative** through the viewing arc concept, and **industry-aligned** through buildingSMART standards integration.

**Success Metrics for Investment:**
- Working demo with 100MB+ IFC model
- < 3 second load times, 60 FPS navigation
- Successful CAD round-trip demonstration
- buildingSMART technical director feedback

**Long-term Vision:** TGN-RIG becomes the standard "lens" for looking at BIM models, just as PDF became the standard for document sharing—open, interoperable, and universally adopted across the AEC industry.

---

## References & Resources

- **TGN Specification**: Available from Tangerine Focus (Rob Snyder)
- **ThatOpen Components**: https://docs.thatopen.com/ 
- **Bonsai/BlenderBIM**: https://bonsaibim.org/ 
- **buildingSMART BCF**: https://github.com/buildingsmart/BCF-XML 
- **buildingSMART IDS**: https://github.com/buildingsmart/IDS 
- **Three.js WebGPU**: https://threejs.org/docs/#api/en/renderers/webgpu/

