/**
 * ui.js — TGN-RIG UI Controller
 *
 * Manages:
 *   - Sidebar tab switching (TGN library / File manager)
 *   - TGN library cards + metadata
 *   - File manager (upload zone, file list, load/unload)
 *   - Arc wheel (scrub, play, reset, edit arc toggle)
 *   - Filter checkboxes + opacity sliders
 *   - Camera helper toggle
 *   - Export TGN JSON
 */

import { DEMO_TGNS } from './tgn.js';

export class UIController {
  constructor(app) {
    this.app        = app;
    this.activeTGN  = null;
    this.isOrbiting = false;

    this._buildTGNList();
    this._bindSidebarTabs();
    this._bindControls();
    this._bindSliders();
    this._bindExport();
    this._bindOrbitToggle();
    this._bindCameraHelper();
    this._bindArcEdit();
  }

  // ─── SIDEBAR TABS ────────────────────────────────────────────────────
  _bindSidebarTabs() {
    document.querySelectorAll('.sidebar-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const panelId = tab.dataset.panel;

        document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.sidebar-panel').forEach(p => p.classList.add('hidden'));

        tab.classList.add('active');
        document.getElementById(panelId).classList.remove('hidden');
      });
    });
  }

  // ─── TGN LIBRARY ────────────────────────────────────────────────────
  _buildTGNList() {
    const list = document.getElementById('tgn-list');
    list.innerHTML = '';

    DEMO_TGNS.forEach((tgn) => {
      const card = document.createElement('div');
      card.className = 'tgn-card';
      card.dataset.guid = tgn.guid;
      card.innerHTML = `
        <div class="tgn-card-name">${tgn.name}</div>
        <div class="tgn-card-desc">${tgn.description.split('.')[0]}.</div>
        <span class="tgn-card-tag">${tgn.viewingArc.type}</span>
      `;
      card.addEventListener('click', () => this._loadTGN(tgn, card));
      list.appendChild(card);
    });
  }

  _loadTGN(tgn, card) {
    document.querySelectorAll('.tgn-card').forEach(c => c.classList.remove('active'));
    card.classList.add('active');
    this.activeTGN = tgn;

    document.getElementById('active-tgn-title').textContent = tgn.name;
    document.getElementById('meta-guid').textContent        = tgn.guid.replace('urn:uuid:', '');
    document.getElementById('meta-arc-type').textContent    = tgn.viewingArc.type;
    document.getElementById('meta-context').textContent     = tgn.modelCall.spatialContext;
    document.getElementById('meta-arc-t').textContent       = '0.000';
    document.getElementById('meta-elements').textContent    = '…';

    this._updateJSONPreview(tgn);
    this._applyTGNFilters(tgn.filters);
    this._applyTGNStyles(tgn.styles);

    const slider = document.getElementById('arc-slider');
    slider.value = '0';
    this._updateSliderGradient(0);

    document.getElementById('arc-position-hud').classList.remove('hidden');
    document.getElementById('view-mode-badge').classList.add('hidden');
    this._updateArcHUD(0);

    // Reset edit-arc button state
    document.getElementById('btn-edit-arc').classList.remove('active');
    document.getElementById('arc-edit-badge').classList.add('hidden');

    this.app.loadTGN(tgn);
  }

  _applyTGNFilters(filters) {
    const cats = filters.categories || [];
    document.getElementById('filter-structural').checked    = cats.includes('structural');
    document.getElementById('filter-envelope').checked      = cats.includes('envelope');
    document.getElementById('filter-architectural').checked = cats.includes('architectural');
    document.getElementById('filter-mep').checked           = cats.includes('mep') || filters.mepVisible;
    this._emitFilters();
  }

  _applyTGNStyles(styles) {
    const opMap = {
      structural:    'opacity-structural',
      envelope:      'opacity-envelope',
      architectural: 'opacity-arch',
      mep:           'opacity-mep',
    };
    for (const [cat, cfg] of Object.entries(styles)) {
      const el = document.getElementById(opMap[cat]);
      if (el && cfg.opacity !== undefined) {
        const pct = Math.round(cfg.opacity * 100);
        el.value  = String(pct);
        const valId = cat === 'architectural' ? 'oval-arch' : `oval-${cat}`;
        const valEl = document.getElementById(valId);
        if (valEl) valEl.textContent = `${pct}%`;
      }
    }
    this._emitStyles();
  }

  // ─── FILE MANAGER ────────────────────────────────────────────────────
  bindFileManager(fileManager) {
    this._fileManager = fileManager;

    fileManager.onChange((files) => this._renderFileList(files));
    fileManager.onStatus((id, status, msg) => this._updateFileStatus(id, status, msg));

    // Upload zone — drag & drop
    const zone  = document.getElementById('upload-zone');
    const input = document.getElementById('file-input');

    zone.addEventListener('dragover', (e) => {
      e.preventDefault();
      zone.classList.add('drag-over');
    });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) fileManager.addFiles(e.dataTransfer.files);
    });

    document.getElementById('upload-browse-link').addEventListener('click', () => input.click());
    zone.addEventListener('click', (e) => {
      if (e.target.id !== 'upload-browse-link') return;
    });

    input.addEventListener('change', () => {
      if (input.files.length) {
        fileManager.addFiles(input.files);
        input.value = '';
      }
    });
  }

  _renderFileList(files) {
    const list = document.getElementById('file-list');

    if (!files.length) {
      list.innerHTML = '<div class="file-empty">No models loaded yet.<br/>Upload a GLB, GLTF, or OBJ file above.</div>';
      return;
    }

    list.innerHTML = '';
    files.forEach(f => {
      const row = document.createElement('div');
      row.className = `file-row ${f.status}`;
      row.dataset.id = f.id;

      const statusIcon = {
        ready:       '○',
        loading:     '⟳',
        loaded:      '●',
        error:       '✕',
        unsupported: '—',
      }[f.status] || '○';

      const extClass = f.supported ? 'ext-ok' : 'ext-na';

      row.innerHTML = `
        <div class="file-row-top">
          <span class="file-status-icon status-${f.status}">${statusIcon}</span>
          <span class="file-name" title="${f.name}">${f.name}</span>
          <span class="file-ext ${extClass}">.${f.ext}</span>
        </div>
        <div class="file-row-bottom">
          <span class="file-size">${f.sizeStr}</span>
          ${f.statusMsg ? `<span class="file-msg">${f.statusMsg}</span>` : ''}
          <div class="file-actions">
            ${f.supported ? `
              <button class="file-btn" data-action="${f.loaded ? 'unload' : 'load'}" data-id="${f.id}">
                ${f.loaded ? 'Unload' : 'Load'}
              </button>
            ` : '<span class="file-na">🔜 Roadmap</span>'}
            <button class="file-btn file-btn-del" data-action="remove" data-id="${f.id}">✕</button>
          </div>
        </div>
      `;

      list.appendChild(row);
    });

    // Bind actions
    list.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const { action, id } = btn.dataset;
        if (action === 'load')   await this.app.loadModelFile(id);
        if (action === 'unload') this.app.unloadModelFile(id);
        if (action === 'remove') this.app.removeModelFile(id);
      });
    });
  }

  _updateFileStatus(id, status, msg) {
    const row = document.querySelector(`.file-row[data-id="${id}"]`);
    if (!row) return;
    const icon = row.querySelector('.file-status-icon');
    const msgEl = row.querySelector('.file-msg');

    const icons = { loading: '⟳', loaded: '●', error: '✕', ready: '○' };
    if (icon) { icon.textContent = icons[status] || '○'; icon.className = `file-status-icon status-${status}`; }
    if (msgEl) msgEl.textContent = msg;
  }

  // ─── ARC WHEEL CONTROLS ──────────────────────────────────────────────
  _bindControls() {
    const slider = document.getElementById('arc-slider');
    slider.addEventListener('input', () => {
      const t = parseInt(slider.value) / 1000;
      this._updateSliderGradient(t);
      this._updateArcHUD(t);
      document.getElementById('meta-arc-t').textContent = t.toFixed(3);
      this.app.scrubArc(t);
      const near = Math.abs(t - 0.5) < 0.08;
      document.getElementById('view-mode-badge').classList.toggle('hidden', !near);
    });

    document.getElementById('btn-arc-play').addEventListener('click', () => {
      if (!this.activeTGN) return;
      const playing = this.app.toggleArcPlay();
      this.syncPlayState(playing);
    });

    document.getElementById('btn-arc-reset').addEventListener('click', () => {
      slider.value = '0';
      this._updateSliderGradient(0);
      this._updateArcHUD(0);
      document.getElementById('view-mode-badge').classList.add('hidden');
      this.app.resetArc();
      this.syncPlayState(false);
    });

    document.getElementById('btn-arc-step-back').addEventListener('click', () => {
      const v = Math.max(0, parseInt(slider.value) - 50);
      slider.value = String(v);
      slider.dispatchEvent(new Event('input'));
    });
    document.getElementById('btn-arc-step-fwd').addEventListener('click', () => {
      const v = Math.min(1000, parseInt(slider.value) + 50);
      slider.value = String(v);
      slider.dispatchEvent(new Event('input'));
    });

    document.getElementById('btn-reset-styles').addEventListener('click', () => {
      if (this.activeTGN) this._applyTGNStyles(this.activeTGN.styles);
    });
  }

  // ─── CAMERA HELPER TOGGLE ────────────────────────────────────────────
  _bindCameraHelper() {
    const btn = document.getElementById('btn-camera-helper');
    btn.addEventListener('click', () => {
      const on = this.app.toggleCameraHelper();
      btn.classList.toggle('active', on);
      btn.title = on ? 'Hide camera frustum' : 'Show camera frustum helper';
    });
  }

  // ─── ARC EDIT TOGGLE ─────────────────────────────────────────────────
  _bindArcEdit() {
    document.getElementById('btn-edit-arc').addEventListener('click', () => {
      if (!this.activeTGN) return;
      const editing = this.app.toggleArcEdit();
      document.getElementById('btn-edit-arc').classList.toggle('active', editing);
    });
  }

  // ─── FILTER CHECKBOXES + OPACITY SLIDERS ─────────────────────────────
  _bindSliders() {
    ['structural', 'envelope', 'architectural', 'mep'].forEach(id => {
      document.getElementById(`filter-${id}`).addEventListener('change', () => this._emitFilters());
    });

    const sliders = [
      { id: 'opacity-structural', valId: 'oval-structural', cat: 'structural' },
      { id: 'opacity-envelope',   valId: 'oval-envelope',   cat: 'envelope' },
      { id: 'opacity-arch',       valId: 'oval-arch',       cat: 'architectural' },
      { id: 'opacity-mep',        valId: 'oval-mep',        cat: 'mep' },
    ];
    sliders.forEach(({ id, valId, cat }) => {
      document.getElementById(id).addEventListener('input', (e) => {
        const pct = parseInt(e.target.value);
        document.getElementById(valId).textContent = `${pct}%`;
        this.app.setOpacity(cat, pct / 100);
      });
    });

    document.getElementById('explode-slider').addEventListener('input', (e) => {
      const v = parseInt(e.target.value);
      document.getElementById('oval-explode').textContent = String(v);
      this.app.setExplode(v / 100);
    });
  }

  _emitFilters() {
    this.app.applyFilters({
      structural:    document.getElementById('filter-structural').checked,
      envelope:      document.getElementById('filter-envelope').checked,
      architectural: document.getElementById('filter-architectural').checked,
      mep:           document.getElementById('filter-mep').checked,
    });
  }

  _emitStyles() {
    [
      ['opacity-structural', 'structural'],
      ['opacity-envelope',   'envelope'],
      ['opacity-arch',       'architectural'],
      ['opacity-mep',        'mep'],
    ].forEach(([sliderId, cat]) => {
      const el = document.getElementById(sliderId);
      if (el) this.app.setOpacity(cat, parseInt(el.value) / 100);
    });
  }

  // ─── EXPORT ──────────────────────────────────────────────────────────
  _bindExport() {
    document.getElementById('btn-export-tgn').addEventListener('click', () => {
      if (!this.activeTGN) return;
      const json = JSON.stringify(this.activeTGN.toJSON(), null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${this.activeTGN.guid.replace('urn:uuid:', '')}.tgn.json`;
      a.click();
      URL.revokeObjectURL(url);
    });
  }

  // ─── ORBIT TOGGLE ────────────────────────────────────────────────────
  _bindOrbitToggle() {
    const btn = document.getElementById('btn-orbit');
    btn.addEventListener('click', () => {
      this.isOrbiting = !this.isOrbiting;
      btn.classList.toggle('active', this.isOrbiting);
      btn.textContent = this.isOrbiting ? '⊗ Exit Orbit' : '⊕ Free Orbit';
      this.app.setOrbitMode(this.isOrbiting);
    });
  }

  // ─── ARC HUD ─────────────────────────────────────────────────────────
  _updateArcHUD(t) {
    document.getElementById('hud-progress').style.width  = `${Math.min(t / 0.5, 1) * 100}%`;
    document.getElementById('hud-progress2').style.width = `${Math.max(0, Math.min((t - 0.5) / 0.5, 1)) * 100}%`;
    document.getElementById('hud-p1').classList.toggle('active', t < 0.1);
    document.getElementById('hud-p2').classList.toggle('active', Math.abs(t - 0.5) < 0.15);
    document.getElementById('hud-p3').classList.toggle('active', t > 0.9);
  }

  _updateSliderGradient(t) {
    const slider = document.getElementById('arc-slider');
    const pct    = t * 100;
    slider.style.background =
      `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, var(--border) ${pct}%, var(--border) 100%)`;
  }

  // ─── SYNC FROM APP ────────────────────────────────────────────────────
  syncArcT(t) {
    document.getElementById('arc-slider').value = String(Math.round(t * 1000));
    this._updateSliderGradient(t);
    this._updateArcHUD(t);
    document.getElementById('meta-arc-t').textContent = t.toFixed(3);
    const near = Math.abs(t - 0.5) < 0.08;
    document.getElementById('view-mode-badge').classList.toggle('hidden', !near);
  }

  syncPlayState(playing) {
    const btn = document.getElementById('btn-arc-play');
    btn.textContent = playing ? '⏸ PAUSE' : '▶ PLAY ARC';
    btn.classList.toggle('playing', playing);
  }

  updateElementCounts(counts) {
    const map = {
      structural:    'count-structural',
      envelope:      'count-envelope',
      architectural: 'count-arch',
      mep:           'count-mep',
    };
    for (const [cat, elId] of Object.entries(map)) {
      const el = document.getElementById(elId);
      if (el) el.textContent = counts[cat] ?? '';
    }
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    document.getElementById('meta-elements').textContent = `${total} total`;
  }

  _updateJSONPreview(tgn) {
    const data = tgn.toJSON();
    document.getElementById('tgn-json-preview').textContent = JSON.stringify({
      '@type':    data['@type'],
      guid:       data.guid,
      name:       data.name,
      volume:     data.volume,
      viewingArc: { type: data.viewingArc.type, keyframes: `[${data.viewingArc.keyframes.length} keyframes]` },
      filters:    data.filters,
    }, null, 2);
  }
}
