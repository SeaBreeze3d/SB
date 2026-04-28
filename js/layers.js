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
  function wireLayerToggle(id) {
    const checkbox = document.getElementById(`toggle-${id}`);
    const item     = document.getElementById(`layer-${id}`);
    if (!checkbox || !item) return;

    // Sync initial state
    updateLayerActiveState(item, checkbox.checked);

    checkbox.addEventListener('change', () => {
      updateLayerActiveState(item, checkbox.checked);
      // Delegate to MapController
      if (window.MapController?.setLayerVisible) {
        window.MapController.setLayerVisible(id, checkbox.checked);
      }
    });

    // Click on item header also toggles (but not on toggle label itself)
    item.querySelector('.layer-header')?.addEventListener('click', (e) => {
      if (e.target.closest('.toggle') || e.target.closest('.layer-expand-btn') || e.target.closest('.layer-drag-handle')) return;
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event('change'));
    });
  }

  function updateLayerActiveState(item, isActive) {
    item.classList.toggle('active', isActive);
  }

  ['imagery', 'terrain', 'buildings', 'customtileset', 'nightlights'].forEach(id => wireLayerToggle(id));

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

  ['imagery', 'buildings', 'customtileset', 'nightlights'].forEach(id => wireOpacitySlider(id));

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
  };

})();
