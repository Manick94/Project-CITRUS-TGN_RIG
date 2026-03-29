 Based on my analysis of the Tangerine Focus website and the comprehensive TGN (TanGeriNe) specification documents, I'll craft a detailed project plan for TGN-RIG development.

---

# TGN-RIG Development Project Plan

## Executive Summary

**TGN-RIG** (TanGeriNe Rigs) is an open-source software development initiative proposed by Tangerine Focus (founded by Rob Snyder) to revolutionize Visual Close Study (VCS) in Architecture, Engineering, and Construction (AEC) digital models. The project addresses a critical gap in AEC software: after 30+ years of digital modeling, the "vehicle for looking with intent" at models remains locked in centuries-old technical drawing formats externalized from digital environments.

---

## 1. Project Vision & Objectives

### Core Philosophy
> "Drawing is the vehicle for *looking with intent*— at models mental, physical, and digital — *and showing that you did*." 

### Primary Objectives
1. **Increase model utility and utilization** across all project phases for all users
2. **Modernize visual close study (VCS)** equipment for the digital age
3. **Create portable, shareable attention-focusing rigs** that work across modeling platforms
4. **Bridge the gap** between traditional technical drawing and digital model interaction
5. **Establish an industry standard** for model interactions format

---

## 2. Technical Architecture

### 2.1 TGN Core Components (The "Rig")

| Component | Description | Epic ID |
|-------------|-------------|---------|
| **TGN Volume** | Scope box / bounding box defining focus area within model | T3.1 |
| **Viewing Arc** | Cinematic camera rigging with controlled view variation | T3.2 |
| **Model Filtering** | Show/hide controls by classification or search criteria | T3.6 |
| **Style Controls** | Display stylization per element/material | T3.8 |
| **Extra Graphics** | Additional annotations, clarifying remarks, linked drawings | T3.9 |
| **Cut Geometry** | Automated generation at volume intersection planes | T3.10 |
| **Progressive Display** | Animation along the viewing arc | T3.11 |
| **Portability Layer** | Cross-platform sharing and fidelity preservation | T2 |

### 2.2 Data Structure (TGN Container)

Each TGN is a discrete data container within a TRE (Tangerine) file with the following properties:

```
TGN Structure:
├── T0.1: TGN GUID (unique identifier)
├── T0.2: Model Call (source location & model ID)
├── T3.1: Volume (scope box/3D boundary)
├── T3.2: Viewing Arc (arc, S-curve, custom paths)
├── T3.6: Filter Criteria (classification/search)
├── T3.7: Motion Controls (exploded views, assembly sequences)
├── T3.8: Style Controls (per element/material)
├── T3.9: Extra Graphics (annotations, overlays)
├── T3.11: Progressive Display Control
├── T3.16: Transition Controls (between TGNs)
└── T3.18: Super TGN (TGN of TGNs)
```

### 2.3 The 8 Core OPEN VCS Features

1. **Coordinate System Integration** - Position within model space
2. **Scope/Bounding Box Definition** - Volume of attention
3. **Normal Direction Viewing** - Looking at target faces from optimal angle
4. **Cinematic Camera Rigging** - Controlled view variation UI
5. **Model Filtering** - Relevant entity visibility
6. **Display Stylization** - Visual enhancement
7. **Clarifying Graphics/Remarks** - Authored or linked annotations
8. **Cross-Platform Portability** - Shareable across modeling apps

---

## 3. Development Phases & Milestones

### Phase 1: Foundation & Core Infrastructure (Months 1-3)

**Objectives:**
- Establish open-source developer community
- Set up GitHub repository and project governance
- Define TGN format specification v1.0
- Create reference implementation architecture

**Key Deliverables:**
- [ ] TGN Open Code repository initialized
- [ ] Core data schema definition (JSON/JSON-LD)
- [ ] TRE file format specification
- [ ] Developer documentation portal
- [ ] Contribution guidelines and governance model

**Team:** 2-3 core architects, 1 technical writer

---

### Phase 2: T0 - Rig Structure & T3 - Viewing (Months 3-6)

**Objectives:**
- Implement TGN container structure
- Build viewing arc mechanics
- Develop volume definition UI/UX

**Key Deliverables:**
- [ ] TGN GUID generation and management system
- [ ] Volume definition tools (rectangular first, complex later)
- [ ] Viewing arc implementation (arc, S-curve, custom paths)
- [ ] "TGN UI Wheel" for scrolling along viewing arc
- [ ] Camera transformation to parallel projection at arc center (P2 position)

**Technical Specifications:**
- Support simple rectangular volumes initially
- Complex volume geometries (cylindrical, spherical, custom) in Phase 4
- Camera transforms to parallel projection at P2 (the "drawing-like" view)

**Team:** 3-4 graphics developers, 1 UX designer

---

### Phase 3: T4 - Authoring Tools (Months 5-8)

**Objectives:**
- Build TGN creation and editing interface
- Implement filtering and styling controls
- Develop modern drawing tools integration

**Key Deliverables:**
- [ ] TGN authoring environment
- [ ] Model filtering interface (by classification, search criteria)
- [ ] Style mapping controls (Table 3.8 implementation)
- [ ] Modern drawing tools (beyond traditional CAD)
  - Integration with apps like Morpholio Trace
  - Mental Canvas-style spatial drawing
- [ ] Cut geometry generation at volume boundaries
- [ ] Extra graphics authoring tools

**Technical Approach:**
- Batch processing for vectorization (not real-time requirement)
- Raster textures for cut regions (concrete, wood, brick materials)
- Vector hatching conversion for CAD export (T2)

**Team:** 4-5 developers, 2 UI/UX designers

---

### Phase 4: T2 - I/O & Portability (Months 7-10)

**Objectives:**
- Enable bidirectional workflow with legacy CAD
- Implement flat array transformations
- Ensure cross-platform portability

**Key Deliverables:**
- [ ] **Flat Array Functions:**
  - Custom transformation: Unfold to flat array (T2.2)
  - Export to DGN, DWG, SVG formats
  - Import from CAD formats with transformation value preservation
  - Invert transformation: Refold to true orientation
- [ ] Hidden attributes storage for transformation values
- [ ] Key point markers for "wild" editing support
- [ ] Portability layer for TGN sharing between apps

**Workflow Support:**
- Fabrication collaboration workflows
- Shop drawing coordination
- Design drawing exchange
- Back-and-forth interplay between model and drawing

**Team:** 3-4 developers (CAD integration specialists)

---

### Phase 5: T1 - Legacy Upgrade & Advanced Features (Months 9-12)

**Objectives:**
- Enable upgrading existing BIM views to TGN
- Implement advanced features
- Build ecosystem integrations

**Key Deliverables:**
- [ ] BIM view to TGN conversion tools
- [ ] TGN of TGNs (Super TGN) functionality
- [ ] Audio integration (T3.12)
- [ ] Social/sharing features (T3.13, T3.17)
- [ ] Live/recorded playback (T3.15)
- [ ] Transition controls between TGNs (T3.16)
- [ ] Motion controls (exploded views, assembly sequences) (T3.7)

**Team:** 4-5 developers, 1 QA engineer

---

### Phase 6: Platform Expansion & Standardization (Months 12-18)

**Objectives:**
- Port to multiple modeling platforms
- Pursue standards organization endorsement
- Build developer ecosystem

**Target Platforms:**
- iTwins.js (reference implementation)
- Rhino/Grasshopper
- Blender
- Revit (via API)
- Cesium
- Other BIM applications

**Standards Track:**
- buildingSMART.org integration proposal
- ISO/TC 59 (Building construction) engagement
- Open Design Alliance collaboration

**Team:** Platform-specific developers (varies by partnership)

---

## 4. Technology Stack

### Core Technologies
| Layer | Technology Options |
|-------|-------------------|
| **3D Graphics** | WebGL, Three.js, Unity, Unreal Engine |
| **Geometric Kernel** | iTwins.js, Open CASCADE, ODA SDK |
| **Data Format** | JSON/JSON-LD, glTF extensions |
| **CAD I/O** | ODA File Converter, Teigha, proprietary APIs |
| **Cloud/Sharing** | REST APIs, CDN for TGN distribution |

### Integration Targets
- **Primary:** iTwins.js (Bentley Systems platform)
- **Secondary:** Rhino/Grasshopper, Blender, Revit
- **Tertiary:** Cesium, Navisworks, Solibri

---

## 5. Resource Requirements

### Personnel (18-month timeline)

| Role | Count | Duration | FTE |
|------|-------|----------|-----|
| Project Lead/Architect | 1 | Full project | 1.0 |
| Graphics Developers | 4 | Months 3-18 | 3.0 |
| CAD Integration Specialists | 2 | Months 7-18 | 1.5 |
| UI/UX Designers | 2 | Months 5-14 | 1.0 |
| Technical Writer | 1 | Months 2-18 | 0.5 |
| QA Engineer | 1 | Months 9-18 | 0.5 |
| DevOps/Cloud | 1 | Months 6-18 | 0.5 |
| Community Manager | 1 | Months 1-18 | 0.5 |

**Total Estimated Effort:** ~35 person-years

### Budget Estimates

| Category | Estimate |
|----------|----------|
| Personnel (contract/volunteer mix) | $800K - $1.2M |
| Infrastructure (cloud, CI/CD) | $50K |
| Legal/Governance (foundation setup) | $30K |
| Marketing/Community Building | $40K |
| Contingency (20%) | $184K - $264K |
| **Total** | **$1.1M - $1.6M** |

*Note: Current team consists of 6 volunteer part-time developers across 5 countries plus interested professional organizations.* 

---

## 6. Risk Management

| Risk | Probability | Impact | Mitigation |
|------|-------------|--------|------------|
| **Platform resistance** | Medium | High | Open source approach, demonstrate value with reference implementation |
| **CAD vendor lock-in** | Medium | Medium | Focus on open standards, multiple export formats |
| **Performance at scale** | Medium | High | Batch processing for heavy operations, LOD controls |
| **Community adoption** | Medium | High | Early adopter program, clear documentation, compelling demos |
| **Standards body delays** | Low | Medium | Parallel open-source development, don't block on formal standards |

---

## 7. Success Metrics

### Technical Metrics
- [ ] Reference implementation on 3+ platforms
- [ ] TGN load/save performance < 2 seconds for 100MB models
- [ ] Cross-platform fidelity score > 95%
- [ ] CAD round-trip accuracy (export/import) > 98%

### Adoption Metrics
- [ ] 10+ software companies implementing TGN
- [ ] 1000+ TGNs created in first year
- [ ] 5+ AEC firms adopting in production workflows
- [ ] buildingSMART endorsement or working group established

### User Experience Metrics
- [ ] User engagement time with models increased by 40%
- [ ] Drawing/model coordination errors reduced by 30%
- [ ] Time to generate shop drawings reduced by 25%

---

## 8. Governance & Community

### Proposed Structure: OPEN VCS Collaborative

1. **Steering Committee** - Technical direction, standards alignment
2. **Core Maintainers** - Code review, release management
3. **Working Groups:**
   - Technical Specification
   - Platform Integration
   - User Experience
   - Standards & Certification

### Open Source Strategy
- **License:** Apache 2.0 or MIT (permissive for commercial use)
- **Contribution Model:** CLA (Contributor License Agreement)
- **Foundation Home:** Seek affiliation with OSGeo, ASWF, or buildingSMART

---

## 9. Next Steps

### Immediate Actions (Week 1-4)
1. [ ] Finalize GitHub repository structure
2. [ ] Publish TGN specification v1.0 (PDF already available) 
3. [ ] Recruit 2-3 additional core developers
4. [ ] Establish communication channels (Discord/Slack, mailing list)
5. [ ] Create demonstration videos showing 8 core features

### Short-term (Month 1-3)
1. [ ] Complete T0 (Structure) epic implementation
2. [ ] Begin T3.1 (Volume) and T3.2 (Viewing Arc) development
3. [ ] Establish partnerships with 2+ platform vendors
4. [ ] Submit buildingSMART proposal

---

## 10. Conclusion

TGN-RIG represents a fundamental reimagining of how AEC professionals interact with digital models. By fusing technical drawing traditions with modern cinematic camera rigging and digital model interaction, TGN addresses the "long lapse of imagination"  that has left VCS equipment stuck in pre-digital formats.

The project is ambitious but achievable through open collaboration. As Rob Snyder notes: "TGN is for everyone who wants to develop it. It's for any software companies, any developers, on any platform, open source and commercial." 

**The time for evolution in visual close study is now.**

---

## References & Resources

- **TGN Developer Specification:** Available in Apple Books, ePub, and iCloud formats 
- **Video Playlist:** 5 demonstration and discussion videos on YouTube 
- **Primary Contact:** rob.snyder@tangerinefocus.com
- **Website:** https://tangerinefocus.com
- **Blog:** https://tangerinefocus.com/blog-tangerine/

