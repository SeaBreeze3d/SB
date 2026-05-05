/**
 * SeaBreeze — Layer Manager
 * Handles sidebar layer panel: toggles, opacity, drag-reorder, tabs.
 */

'use strict';

(function initLayers() {
  const appPage = document.getElementById('app-page');
  if (!appPage) return;

  // ─── Tab Switching ────────────────────────────────────
  const tabs    = qsa('.sidebar-tab');
  const panels  = {
    layers: document.getElementById('tab-layers'),
    info:   document.getElementById('tab-info'),
    legend: document.getElementById('tab-legend'),
  };
  const layerVisibility = {};

  const customLayerGroups = [
    {
      id: 'general-plans',
      number: '1',
      title: 'General Plans',
      items: [
        ['general-sea-breeze', 'Sea Breeze General Plan.'],
        ['general-charvak', 'Charvak General Plan.'],
        ['general-sky-breeze', 'Sky Breeze General Plan.'],
      ],
    },
    {
      id: 'communication',
      number: '2',
      title: 'Communication',
      groups: [
        {
          title: 'Points',
          items: [
            ['point-electrical-manhole', 'Electrical manhole'],
            ['point-telecommunication-manhole', 'Telecommunication manhole'],
            ['point-drainage-manhole', 'Drainage manhole'],
            ['point-sewer-manhole', 'Sewer manhole'],
            ['point-gas-manhole', 'Gas manhole'],
            ['point-potable-water-manhole', 'Potable water manhole'],
            ['point-non-potable-water-manhole', 'Non-potable water manhole'],
            ['point-empty-manhole', 'Empty manhole'],
            ['point-unknown-manhole', 'Unknown manhole'],
            ['point-transformer', 'Transformer'],
            ['point-distribution-board', 'Distribution board'],
            ['point-generator', 'Generator'],
            ['point-boiler-house', 'Boiler house'],
            ['point-water-reservoir', 'Water reservoir'],
            ['point-valve', 'Valve'],
          ],
        },
        {
          title: 'Lines',
          items: [
            ['line-electrical', 'Electrical line'],
            ['line-drainage', 'Drainage line'],
            ['line-sewer', 'Sewer line'],
            ['line-gas-pipeline', 'Gas pipeline'],
            ['line-potable-water', 'Potable water line'],
            ['line-technical-water', 'Technical water line'],
          ],
        },
      ],
    },
    {
      id: 'orthophoto',
      number: '3',
      title: 'Orthophoto',
      items: [
        ['orthophoto-area-1', 'Area-1'],
        ['orthophoto-area-2', 'Area-2'],
      ],
    },
    {
      id: 'mep-projects',
      number: '4',
      title: 'MEP Projects',
      items: [
        ['mep-projects', 'MEP Projects'],
      ],
    },
    {
      id: 'it-projects',
      number: '5',
      title: 'IT Projects',
      items: [
        ['it-projects', 'IT Projects'],
      ],
    },
  ];

  function renderLayerToggle(id, label) {
    return `
      <div class="layer-row" id="layer-${id}">
        <span class="layer-row-name">${label}</span>
        <label class="toggle" aria-label="Toggle ${label}">
          <input type="checkbox" id="toggle-${id}" class="layer-toggle" data-layer-id="${id}" />
          <span class="toggle-slider"></span>
        </label>
      </div>
    `;
  }

  function getGroupLayerIds(group) {
    const directIds = group.items ? group.items.map(([id]) => id) : [];
    const nestedIds = group.groups
      ? group.groups.flatMap(subgroup => subgroup.items.map(([id]) => id))
      : [];
    return directIds.concat(nestedIds);
  }

  function renderLayerGroup(group) {
    const directItems = group.items
      ? `<div class="layer-group-items">${group.items.map(([id, label]) => renderLayerToggle(id, label)).join('')}</div>`
      : '';
    const nestedGroups = group.groups
      ? group.groups.map(subgroup => `
          <div class="layer-subgroup-title">${subgroup.title}</div>
          <div class="layer-group-items">${subgroup.items.map(([id, label]) => renderLayerToggle(id, label)).join('')}</div>
        `).join('')
      : '';
    const layerIds = getGroupLayerIds(group).join(' ');

    return `
      <div class="layer-group" id="layer-group-${group.id}" data-layer-ids="${layerIds}">
        <div class="layer-group-header">
          <button class="layer-group-expand" type="button" aria-label="Open ${group.title}" aria-expanded="false">&rsaquo;</button>
          <div class="layer-group-title"><span>${group.number}</span> ${group.title}</div>
          <label class="toggle" aria-label="Toggle ${group.title}">
            <input type="checkbox" class="layer-group-toggle" data-group-id="${group.id}" />
            <span class="toggle-slider"></span>
          </label>
        </div>
        <div class="layer-group-body hidden">
          ${directItems}
          ${nestedGroups}
        </div>
      </div>
    `;
  }

  function renderLayerPanel() {
    if (!panels.layers) return;
    panels.layers.innerHTML = `
      <div class="layer-section-label">Base Layers</div>

      <div class="layer-item active" id="layer-terrain" data-layer="terrain">
        <div class="layer-header">
          <div class="layer-icon layer-icon-text">TR</div>
          <div class="layer-info">
            <div class="layer-name">World Terrain</div>
            <div class="layer-type">Terrain surface</div>
          </div>
          <span class="layer-status-dot"></span>
          <label class="toggle" aria-label="Toggle World Terrain">
            <input type="checkbox" checked id="toggle-terrain" class="layer-toggle" data-layer-id="terrain" />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div class="layer-tree" aria-label="SeaBreeze data layers">
        ${customLayerGroups.map(renderLayerGroup).join('')}
      </div>
    `;
  }

  renderLayerPanel();

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      Object.values(panels).forEach(p => p && hide(p));

      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      const panelId = tab.dataset.tab;
      if (panels[panelId]) show(panels[panelId]);
    });
  });

  // ─── Sidebar Collapse / Expand ────────────────────────
  const sidebar    = document.getElementById('app-sidebar');
  const closeBtn   = document.getElementById('sidebar-close-btn');
  const openBtn    = document.getElementById('sidebar-open-btn');

  function openSidebar() {
    if (!sidebar) return;
    sidebar.classList.remove('collapsed');
    openBtn && openBtn.classList.add('sidebar-open');
    hide(openBtn);
  }
  function closeSidebar() {
    if (!sidebar) return;
    sidebar.classList.add('collapsed');
    openBtn && openBtn.classList.remove('sidebar-open');
    show(openBtn);
  }

  if (closeBtn) closeBtn.addEventListener('click', closeSidebar);
  if (openBtn)  openBtn.addEventListener('click', openSidebar);

  // Start expanded
  openSidebar();

  // ─── Layer Expand / Collapse ──────────────────────────
  qsa('.layer-expand-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const item = btn.closest('.layer-item');
      item && item.classList.toggle('expanded');
    });
  });

  // ─── Layer Toggle Switches ────────────────────────────
  function wireLayerToggle(checkbox) {
    const id       = checkbox.dataset.layerId || checkbox.id.replace(/^toggle-/, '');
    const item     = document.getElementById(`layer-${id}`) || checkbox.closest('.layer-item, .layer-row');
    if (!checkbox || !item) return;

    // Sync initial state
    updateLayerActiveState(item, checkbox.checked);
    layerVisibility[id] = checkbox.checked;
    updateActiveLayerCount();

    checkbox.addEventListener('change', () => {
      updateLayerActiveState(item, checkbox.checked);
      layerVisibility[id] = checkbox.checked;
      updateActiveLayerCount();
      updateGroupToggleStates();
      // Delegate to MapController
      if (window.MapController?.setLayerVisible) {
        window.MapController.setLayerVisible(id, checkbox.checked);
      }
    });

    // Click on item header also toggles (but not on toggle label itself)
    const clickableArea = item.querySelector('.layer-header') || item;
    clickableArea.addEventListener('click', (e) => {
      if (e.target.closest('.toggle') || e.target.closest('.layer-expand-btn') || e.target.closest('.layer-drag-handle')) return;
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event('change'));
    });
  }

  function updateLayerActiveState(item, isActive) {
    item.classList.toggle('active', isActive);
  }

  function updateActiveLayerCount() {
    const stat = document.getElementById('stat-layers');
    if (stat) {
      stat.textContent = String(Object.values(layerVisibility).filter(Boolean).length);
    }
  }

  qsa('.layer-toggle[data-layer-id]').forEach(wireLayerToggle);
  wireLayerGroups();
  updateGroupToggleStates();

  function setGroupExpanded(groupEl, expanded) {
    const body = groupEl.querySelector('.layer-group-body');
    const btn = groupEl.querySelector('.layer-group-expand');
    const title = groupEl.querySelector('.layer-group-title')?.textContent.trim() || 'group';

    groupEl.classList.toggle('expanded', expanded);
    if (body) body.classList.toggle('hidden', !expanded);
    if (btn) {
      btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
      btn.setAttribute('aria-label', (expanded ? 'Close ' : 'Open ') + title);
    }
  }

  function wireLayerGroups() {
    qsa('.layer-group').forEach(groupEl => {
      const header = groupEl.querySelector('.layer-group-header');
      const groupToggle = groupEl.querySelector('.layer-group-toggle');
      const layerIds = (groupEl.dataset.layerIds || '').split(/\s+/).filter(Boolean);

      if (header) {
        header.addEventListener('click', event => {
          if (event.target.closest('.toggle')) return;
          setGroupExpanded(groupEl, !groupEl.classList.contains('expanded'));
        });
      }

      if (groupToggle) {
        groupToggle.addEventListener('change', () => {
          const nextChecked = groupToggle.checked;
          groupToggle.indeterminate = false;
          layerIds.forEach(id => {
            const childToggle = document.getElementById(`toggle-${id}`);
            if (childToggle && childToggle.checked !== nextChecked) {
              childToggle.checked = nextChecked;
              childToggle.dispatchEvent(new Event('change'));
            }
          });
          updateGroupToggleStates();
        });
      }
    });
  }

  function updateGroupToggleStates() {
    qsa('.layer-group').forEach(groupEl => {
      const groupToggle = groupEl.querySelector('.layer-group-toggle');
      const layerIds = (groupEl.dataset.layerIds || '').split(/\s+/).filter(Boolean);
      if (!groupToggle || layerIds.length === 0) return;

      const checkedCount = layerIds.filter(id => document.getElementById(`toggle-${id}`)?.checked).length;
      groupToggle.checked = checkedCount === layerIds.length;
      groupToggle.indeterminate = checkedCount > 0 && checkedCount < layerIds.length;
      groupEl.classList.toggle('active', checkedCount > 0);
    });
  }

  // ─── Opacity Sliders ─────────────────────────────────
  function wireOpacitySlider(id) {
    const slider  = document.getElementById(`slider-${id}`);
    const valEl   = document.getElementById(`${id}-opacity-val`);
    if (!slider) return;

    slider.addEventListener('input', () => {
      const val = parseInt(slider.value, 10);
      if (valEl) valEl.textContent = `${val}%`;
      // Delegate to MapController
      if (window.MapController?.setLayerOpacity) {
        window.MapController.setLayerOpacity(id, val / 100);
      }
    });
  }

  ['imagery', 'buildings', 'nightlights'].forEach(id => wireOpacitySlider(id));

  // ─── Drag-to-Reorder ─────────────────────────────────
  let dragSrc = null;
  const layerItems = qsa('.layer-item');

  layerItems.forEach(item => {
    item.addEventListener('dragstart', (e) => {
      dragSrc = item;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', item.id);
      setTimeout(() => item.classList.add('dragging'), 0);
    });

    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      qsa('.layer-item').forEach(i => i.classList.remove('drag-over'));
      dragSrc = null;
    });

    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (item !== dragSrc) {
        qsa('.layer-item').forEach(i => i.classList.remove('drag-over'));
        item.classList.add('drag-over');
      }
    });

    item.addEventListener('dragleave', () => {
      item.classList.remove('drag-over');
    });

    item.addEventListener('drop', (e) => {
      e.preventDefault();
      if (!dragSrc || dragSrc === item) return;
      const parent = item.parentNode;
      const allItems = [...parent.querySelectorAll('.layer-item')];
      const srcIdx  = allItems.indexOf(dragSrc);
      const destIdx = allItems.indexOf(item);

      if (srcIdx < destIdx) {
        parent.insertBefore(dragSrc, item.nextSibling);
      } else {
        parent.insertBefore(dragSrc, item);
      }
      item.classList.remove('drag-over');
    });
  });

  // ─── Add Layer Button ─────────────────────────────────
  const addLayerBtn = document.getElementById('add-layer-btn');
  if (addLayerBtn) {
    addLayerBtn.addEventListener('click', () => {
      Toast.info('Custom layer import coming soon.', 3000);
    });
  }

  // ─── Expose API ───────────────────────────────────────
  window.LayerManager = {
    openSidebar,
    closeSidebar,
    setToggle(id, value) {
      const cb = document.getElementById(`toggle-${id}`);
      if (cb && cb.checked !== value) {
        cb.checked = value;
        cb.dispatchEvent(new Event('change'));
      }
    },
    getVisibleLayers() {
      return { ...layerVisibility };
    },
    customLayerGroups,
  };

})();
