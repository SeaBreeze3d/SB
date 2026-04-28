/**
 * SeaBreeze — Map Controller
 * CesiumJS initialization — based on user's working Cesium Ion code.
 */

'use strict';

// ─── Configuration ────────────────────────────────────────
const CESIUM_ION_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI5YmFkZThiOS01OWFkLTQxMGYtOTVlOS0yZmM5OGI0ZDgzNzMiLCJpZCI6MzcwOTI2LCJpYXQiOjE3NzU4NDIyNjl9.SciSacMIEfsV8_D-E4IpVHQ1Zg9JtD5DIIxX5EshIMo';
const KML_ASSET_ID = 4599391;

// ─── State ────────────────────────────────────────────────
let viewer = null;
let customDataSource = null;
let bingImageryLayer = null;
let googleImageryLayer = null;
let activeBasemap = 'bing';

// ─── Loading helpers ──────────────────────────────────────
function setLoadingProgress(pct, text) {
  const bar = document.getElementById('loading-progress');
  const status = document.getElementById('loading-status');
  if (bar) bar.style.width = pct + '%';
  if (status) status.textContent = text;
}

function hideLoadingScreen() {
  const overlay = document.getElementById('map-loading');
  if (overlay) {
    overlay.style.transition = 'opacity 0.6s ease';
    overlay.style.opacity = '0';
    setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 700);
  }
}

// ─── Initialize Cesium ────────────────────────────────────
async function initCesium() {
  var container = document.getElementById('cesium-container');
  if (!container) {
    console.error('cesium-container not found');
    return;
  }
  if (typeof Cesium === 'undefined') {
    console.error('CesiumJS not loaded');
    setLoadingProgress(100, 'CesiumJS failed to load');
    return;
  }

  try {
    setLoadingProgress(10, 'Setting up Cesium Ion...');

    // Set token — exactly like user's working code
    Cesium.Ion.defaultAccessToken = CESIUM_ION_TOKEN;

    setLoadingProgress(30, 'Creating viewer...');

    // Simple viewer — same as user's working code (no custom terrain in constructor)
    viewer = new Cesium.Viewer('cesium-container', {
      baseLayerPicker: false,
      animation: false,
      timeline: false,
      fullscreenButton: false,
      vrButton: false,
      homeButton: false,
      sceneModePicker: false,
      navigationHelpButton: false,
      geocoder: false,
      infoBox: false,
      selectionIndicator: false
    });

    // Hide credits
    viewer.cesiumWidget.creditContainer.style.display = 'none';

    // Grab default base imagery layer reference
    bingImageryLayer = viewer.imageryLayers.get(0);

    // Google Maps hybrid (hidden by default)
    try {
      var googleProvider = new Cesium.UrlTemplateImageryProvider({
        url: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
        credit: 'Google Maps',
        minimumLevel: 0,
        maximumLevel: 19
      });
      googleImageryLayer = viewer.imageryLayers.addImageryProvider(googleProvider);
      googleImageryLayer.show = false;
    } catch (e) {
      console.warn('Google Maps layer failed:', e);
    }

    setLoadingProgress(50, 'Loading KML data...');

    // Load KML — exactly like user's working code
    try {
      var resource = await Cesium.IonResource.fromAssetId(KML_ASSET_ID);
      customDataSource = await Cesium.KmlDataSource.load(resource, {
        camera: viewer.scene.camera,
        canvas: viewer.scene.canvas
      });
      await viewer.dataSources.add(customDataSource);
      setLoadingProgress(80, 'Zooming to data...');
      await viewer.zoomTo(customDataSource);
    } catch (e) {
      console.error('KML load failed:', e);
      // Fallback — show Earth overview
      viewer.camera.flyTo({
        destination: Cesium.Cartesian3.fromDegrees(49.87, 40.41, 500000),
        duration: 0
      });
    }

    setLoadingProgress(100, 'Ready');

    // Bind UI
    bindSceneModeButtons();
    bindZoomButtons();
    bindCompass();
    bindMouseCoordinates();
    updateFPSDisplay();
    bindBasemapRadios();

    setTimeout(hideLoadingScreen, 400);
    Toast.success('SeaBreeze map loaded', 2000);

  } catch (err) {
    console.error('Cesium init error:', err);
    setLoadingProgress(100, 'Error: ' + err.message);
    Toast.error('Map failed to load. Check console (F12).', 8000);
    setTimeout(hideLoadingScreen, 3000);
  }
}

// ─── Basemap Radio Buttons ────────────────────────────────
function bindBasemapRadios() {
  var radios = document.querySelectorAll('input[name="basemap"]');
  radios.forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (!radio.checked) return;
      MapController.switchBasemap(radio.value);
    });
  });
}

// ─── Scene Mode Buttons ───────────────────────────────────
function bindSceneModeButtons() {
  var modeButtons = qsa('.scene-btn');
  modeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.mode;
      modeButtons.forEach(function (b) { b.classList.remove('active'); });
      btn.classList.add('active');
      if (!viewer) return;
      if (mode === '2D') viewer.scene.mode = Cesium.SceneMode.SCENE2D;
      else if (mode === '3D') viewer.scene.mode = Cesium.SceneMode.SCENE3D;
      else if (mode === 'CV') viewer.scene.mode = Cesium.SceneMode.COLUMBUS_VIEW;
    });
  });
}

// ─── Zoom Buttons ─────────────────────────────────────────
function bindZoomButtons() {
  var zoomIn = document.getElementById('map-zoom-in');
  var zoomOut = document.getElementById('map-zoom-out');
  var homeBtn = document.getElementById('map-home');
  var fullBtn = document.getElementById('map-fullscreen');

  if (zoomIn) zoomIn.addEventListener('click', function () {
    if (viewer) viewer.camera.zoomIn(viewer.camera.positionCartographic.height * 0.4);
  });
  if (zoomOut) zoomOut.addEventListener('click', function () {
    if (viewer) viewer.camera.zoomOut(viewer.camera.positionCartographic.height * 0.5);
  });
  if (homeBtn) homeBtn.addEventListener('click', function () {
    if (viewer) viewer.camera.flyHome(1.5);
  });
  if (fullBtn) fullBtn.addEventListener('click', function () {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen();
    else document.exitFullscreen();
  });
}

// ─── Compass ──────────────────────────────────────────────
function bindCompass() {
  var compass = document.getElementById('map-compass');
  if (!compass || !viewer) return;

  compass.addEventListener('click', function () {
    viewer.camera.setView({ orientation: { heading: 0, pitch: viewer.camera.pitch, roll: 0 } });
  });

  viewer.scene.postRender.addEventListener(function () {
    var heading = Cesium.Math.toDegrees(viewer.camera.heading);
    var svg = compass.querySelector('svg');
    if (svg) svg.style.transform = 'rotate(' + heading + 'deg)';
  });
}

// ─── Mouse Coordinates ────────────────────────────────────
function bindMouseCoordinates() {
  if (!viewer) return;
  var coordEl = document.getElementById('coords-text');
  if (!coordEl) return;

  var handler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
  handler.setInputAction(function (movement) {
    var ray = viewer.camera.getPickRay(movement.endPosition);
    if (!ray) return;
    var cartesian = viewer.scene.globe.pick(ray, viewer.scene);
    if (!cartesian) {
      coordEl.textContent = 'Off globe';
      return;
    }
    var carto = Cesium.Cartographic.fromCartesian(cartesian);
    var lat = Cesium.Math.toDegrees(carto.latitude);
    var lon = Cesium.Math.toDegrees(carto.longitude);
    coordEl.textContent = lat.toFixed(5) + ', ' + lon.toFixed(5);
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);
}

// ─── FPS ──────────────────────────────────────────────────
function updateFPSDisplay() {
  if (!viewer) return;
  var fpsEl = document.getElementById('stat-fps');
  if (!fpsEl) return;
  var lastTime = performance.now();
  var frameCount = 0;
  viewer.scene.postRender.addEventListener(function () {
    frameCount++;
    var now = performance.now();
    if (now - lastTime >= 1000) {
      fpsEl.textContent = frameCount;
      frameCount = 0;
      lastTime = now;
    }
  });
}

// ─── Layer Control API ────────────────────────────────────
var MapController = {
  switchBasemap: function (name) {
    if (!viewer) return;
    activeBasemap = name;
    if (name === 'google') {
      if (bingImageryLayer) bingImageryLayer.show = false;
      if (googleImageryLayer) googleImageryLayer.show = true;
    } else {
      if (googleImageryLayer) googleImageryLayer.show = false;
      if (bingImageryLayer) bingImageryLayer.show = true;
    }
  },

  setLayerVisible: function (id, visible) {
    if (!viewer) return;
    if (id === 'imagery') {
      if (activeBasemap === 'google') {
        if (googleImageryLayer) googleImageryLayer.show = visible;
      } else {
        if (bingImageryLayer) bingImageryLayer.show = visible;
      }
    } else if (id === 'terrain') {
      if (!visible) {
        viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
      } else {
        Cesium.CesiumTerrainProvider.fromIonAssetId(1).then(function (p) {
          viewer.terrainProvider = p;
        }).catch(function () {});
      }
    } else if (id === 'customtileset') {
      if (customDataSource) customDataSource.show = visible;
    }
  },

  setLayerOpacity: function (id, alpha) {
    if (!viewer) return;
    if (id === 'imagery') {
      if (bingImageryLayer) bingImageryLayer.alpha = alpha;
      if (googleImageryLayer) googleImageryLayer.alpha = alpha;
    } else if (id === 'customtileset' && customDataSource) {
      // KML entities opacity — simplified
      var entities = customDataSource.entities.values;
      for (var i = 0; i < entities.length; i++) {
        var e = entities[i];
        if (e.billboard) e.billboard.color = new Cesium.Color(1, 1, 1, alpha);
        if (e.point) e.point.color = new Cesium.Color(1, 1, 1, alpha);
      }
    }
  },

  flyTo: function (lon, lat, altitude) {
    if (!viewer) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, altitude || 100000),
      duration: 2
    });
  },

  getViewer: function () { return viewer; }
};

window.MapController = MapController;

// ─── Boot ─────────────────────────────────────────────────
(function () {
  var appPage = document.getElementById('app-page');
  if (!appPage) return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCesium);
  } else {
    initCesium();
  }
})();
