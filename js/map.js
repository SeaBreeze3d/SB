/**
 * SeaBreeze — Map Controller
 * CesiumJS initialization — based on user's working Cesium Ion code.
 */

'use strict';

// ─── Configuration ────────────────────────────────────────
const CESIUM_ION_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiI2OWZmYTIwNC04NDgyLTQyMjEtYWUzMC1iYWJjYTM0YTA1YzYiLCJpZCI6NDA0ODgyLCJpYXQiOjE3NzQ5NDYxODR9.1CfDHTQiu5SNARza3bJkvWjq4j0g-MXqU4xNwfbuqYE';
const SEA_BREEZE_BOUNDS = {
  west: 49.78,
  south: 40.50,
  east: 50.18,
  north: 40.68
};
const SEA_BREEZE_HOME_BOUNDS = {
  west: 49.79,
  south: 40.515,
  east: 50.13,
  north: 40.665
};
const SEA_BREEZE_HOME_CENTER = {
  lat: 40.576703,
  lon: 49.932354
};
const SEA_BREEZE_HOME_EYE_ALTITUDE_METERS = 12000;

function getSeaBreezeRectangle() {
  return Cesium.Rectangle.fromDegrees(
    SEA_BREEZE_BOUNDS.west,
    SEA_BREEZE_BOUNDS.south,
    SEA_BREEZE_BOUNDS.east,
    SEA_BREEZE_BOUNDS.north
  );
}

function getSeaBreezeHomeRectangle() {
  return Cesium.Rectangle.fromDegrees(
    SEA_BREEZE_HOME_BOUNDS.west,
    SEA_BREEZE_HOME_BOUNDS.south,
    SEA_BREEZE_HOME_BOUNDS.east,
    SEA_BREEZE_HOME_BOUNDS.north
  );
}

function getSeaBreezeHomeCenter() {
  return {
    lon: SEA_BREEZE_HOME_CENTER.lon,
    lat: SEA_BREEZE_HOME_CENTER.lat
  };
}

function getSeaBreezeHomePosition() {
  var center = getSeaBreezeHomeCenter();
  return Cesium.Cartesian3.fromDegrees(
    center.lon,
    center.lat,
    SEA_BREEZE_HOME_EYE_ALTITUDE_METERS
  );
}

function getSeaBreezeHomeView() {
  return {
    destination: getSeaBreezeHomePosition()
  };
}

function setSeaBreezeHomeView() {
  if (!viewer) return;
  viewer.camera.setView(getSeaBreezeHomeView());
  viewer.scene.requestRender();
}

// ─── State ────────────────────────────────────────────────
let viewer = null;
let bingImageryLayer = null;
let basemapLayers = {};
let osmBuildingsTileset = null;
let nightLightsLayer = null;
let worldTerrainProvider = null;
let activeBasemap = 'arcgisSatellite';
let imageryLayerVisible = true;
let imageryOpacity = 1;
let terrainRequestId = 0;
let worldTerrainEnabled = true;
let activeTerrainMasks = {};
let activeTerrainMaskPatches = {};
let terrainMaskCollection = null;
let terrainMaskWarningShown = false;
let buildingsOpacity = 1;
let nightLightsOpacity = 0.7;
let ionAssetLayers = {};
let measurementHandler = null;
let measurementRafId = null;

const measurementState = {
  activeMode: null,
  shapeMode: null,
  points: [],
  hoverPoint: null,
  screenPosition: null,
  entities: [],
  labelText: '',
  labelPosition: null
};

const BASEMAP_OPTIONS = {
  googleSatellite: {
    label: 'Google Maps Satellite',
    url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
    credit: 'Google Maps',
    maximumLevel: 20
  },
  googleRoadmap: {
    label: 'Google Maps Roadmap',
    url: 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    credit: 'Google Maps',
    maximumLevel: 20
  },
  bingSatellite: {
    label: 'Bing Maps Satellite',
    useDefaultBing: true
  },
  bingRoadmap: {
    label: 'Bing Maps Roadmap',
    url: 'https://ecn.t{s}.tiles.virtualearth.net/tiles/r{quadkey}.jpeg?g=129&mkt=en-US',
    credit: 'Bing Maps',
    subdomains: ['0', '1', '2', '3'],
    usesQuadkey: true,
    maximumLevel: 19
  },
  azureSatellite: {
    label: 'Azure Maps Satellite',
    azureTilesetId: 'microsoft.imagery',
    fallbackUrl: 'https://ecn.t{s}.tiles.virtualearth.net/tiles/a{quadkey}.jpeg?g=129&mkt=en-US',
    credit: 'Azure Maps',
    subdomains: ['0', '1', '2', '3'],
    usesQuadkey: true,
    minimumLevel: 1,
    maximumLevel: 19
  },
  azureRoadmap: {
    label: 'Azure Maps Roadmap',
    azureTilesetId: 'microsoft.base.road',
    fallbackUrl: 'https://ecn.t{s}.tiles.virtualearth.net/tiles/r{quadkey}.jpeg?g=129&mkt=en-US',
    credit: 'Azure Maps',
    subdomains: ['0', '1', '2', '3'],
    usesQuadkey: true,
    maximumLevel: 19
  },
  arcgisSatellite: {
    label: 'ArcGIS Maps Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    credit: 'Esri, Maxar, Earthstar Geographics',
    maximumLevel: 19
  }
};

const ION_ASSET_LAYERS = {
  'general-sea-breeze': {
    assetId: 4592290,
    label: 'Sea Breeze General Plan',
    flyToOnShow: true,
    preferredModes: ['primitive', 'dataSource', 'imagery'],
    primitiveHeadingDegrees: 180,
    clampPrimitiveToTerrain: true,
    terrainMask: true,
    terrainMaskPaddingMeters: 4,
    terrainPatchUseMapTexture: true,
    terrainPatchTextureZoom: 18,
    terrainPatchTextureSize: 1024,
    terrainPatchHeightOffsetMeters: 0.2,
    terrainClampSampleSpacingMeters: 55,
    primitiveHeightOffset: 0
  },
  'general-charvak': {
    assetId: 4710657,
    accessToken: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiIxNDVkYzVlMS03NTAwLTQ3NTctOGUzZC1iZTA1ZjE3ZDljMWYiLCJpZCI6NDA2MDk2LCJpYXQiOjE3NzM5MTIwNDd9.OcOscOwkM0iGfKPQaHH7y6FiNLiSUGsne0NxlxxkuQE',
    label: 'Charvak General Plan',
    flyToOnShow: true,
    preferredModes: ['primitive', 'dataSource', 'imagery'],
    clampPrimitiveToTerrain: true,
    terrainMask: false,
    terrainClampSampleSpacingMeters: 55,
    primitiveHeightOffset: 0
  }
};

// ─── Loading helpers ──────────────────────────────────────
function setLoadingProgress(pct, text) {
  const bar = document.getElementById('loading-progress');
  const status = document.getElementById('loading-status');
  if (bar) bar.style.width = pct + '%';
  if (status) status.textContent = text;
}

function hideLoadingScreen() {
  const overlay = document.getElementById('map-loading');
  if (overlay?.dataset.keepVisible === 'true') return;
  if (overlay) {
    overlay.style.transition = 'opacity 0.6s ease';
    overlay.style.opacity = '0';
    setTimeout(function () { if (overlay.parentNode) overlay.parentNode.removeChild(overlay); }, 700);
  }
}

function keepLoadingMessageVisible() {
  const overlay = document.getElementById('map-loading');
  if (overlay) overlay.dataset.keepVisible = 'true';
}

function prepareMapReveal() {
  const container = document.getElementById('cesium-container');
  if (!container) return;
  container.classList.remove('map-ready');
  container.classList.add('map-preparing');
}

function revealMapWhenReady() {
  const container = document.getElementById('cesium-container');
  if (!container) return;
  var startedAt = performance.now();
  var maxWaitMs = 1400;
  var revealed = false;

  function reveal() {
    if (revealed) return;
    revealed = true;
    container.classList.remove('map-preparing');
    container.classList.add('map-ready');
  }

  function waitForTiles() {
    var tilesLoaded = !viewer ||
      !viewer.scene ||
      !viewer.scene.globe ||
      viewer.scene.globe.tilesLoaded;

    if (tilesLoaded || performance.now() - startedAt > maxWaitMs) {
      requestAnimationFrame(reveal);
      return;
    }

    viewer.scene.requestRender();
    requestAnimationFrame(waitForTiles);
  }

  requestAnimationFrame(waitForTiles);
}

async function getWorldTerrainProvider() {
  if (!worldTerrainProvider) {
    worldTerrainProvider = await Cesium.CesiumTerrainProvider.fromIonAssetId(1);
  }
  return worldTerrainProvider;
}

async function setWorldTerrainEnabled(visible) {
  if (!viewer) return;
  const requestId = ++terrainRequestId;
  worldTerrainEnabled = visible;

  if (!visible) {
    viewer.terrainProvider = new Cesium.EllipsoidTerrainProvider();
    refreshVisiblePrimitiveTerrainClamps();
    viewer.scene.requestRender();
    return;
  }

  try {
    const provider = await getWorldTerrainProvider();
    if (requestId !== terrainRequestId || !viewer) return;
    viewer.terrainProvider = provider;
    refreshVisiblePrimitiveTerrainClamps();
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('World Terrain failed:', e);
    Toast.warn('World Terrain is unavailable right now.', 4000);
  }
}

function applyBuildingsOpacity(alpha) {
  buildingsOpacity = alpha;
  if (!osmBuildingsTileset || !Cesium.Cesium3DTileStyle) return;
  osmBuildingsTileset.style = new Cesium.Cesium3DTileStyle({
    color: 'color("white", ' + alpha.toFixed(2) + ')'
  });
  viewer && viewer.scene.requestRender();
}

async function setOsmBuildingsVisible(visible) {
  if (!viewer) return;

  if (!visible) {
    if (osmBuildingsTileset) {
      osmBuildingsTileset.show = false;
      viewer.scene.requestRender();
    }
    return;
  }

  try {
    if (!osmBuildingsTileset) {
      osmBuildingsTileset = typeof Cesium.createOsmBuildingsAsync === 'function'
        ? await Cesium.createOsmBuildingsAsync()
        : await Cesium.Cesium3DTileset.fromIonAssetId(96188);
      viewer.scene.primitives.add(osmBuildingsTileset);
      applyBuildingsOpacity(buildingsOpacity);
    }
    osmBuildingsTileset.show = true;
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('OSM Buildings failed:', e);
    Toast.warn('OSM Buildings are unavailable right now.', 4000);
  }
}

function setNightLightsVisible(visible) {
  if (!viewer) return;

  if (!nightLightsLayer) {
    try {
      const provider = new Cesium.WebMapServiceImageryProvider({
        url: 'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi',
        layers: 'VIIRS_CityLights_2012',
        parameters: {
          service: 'WMS',
          version: '1.3.0',
          request: 'GetMap',
          styles: '',
          format: 'image/png',
          transparent: true
        },
        credit: 'NASA GIBS'
      });
      nightLightsLayer = viewer.imageryLayers.addImageryProvider(provider);
      nightLightsLayer.alpha = nightLightsOpacity;
    } catch (e) {
      console.warn('Earth at Night failed:', e);
      Toast.warn('Earth at Night is unavailable right now.', 4000);
      return;
    }
  }

  nightLightsLayer.show = visible;
  viewer.scene.requestRender();
}

function setDataSourceVisible(dataSource, visible) {
  if (!dataSource) return;
  if ('show' in dataSource) dataSource.show = visible;
  if (dataSource.entities && dataSource.entities.values) {
    dataSource.entities.values.forEach(function (entity) {
      entity.show = visible;
    });
  }
}

function setIonLoadedLayerVisible(record, visible) {
  if (!record || !record.item) return;
  if (record.type === 'primitive' || record.type === 'imagery') {
    record.item.show = visible;
  } else if (record.type === 'dataSource') {
    setDataSourceVisible(record.item, visible);
  }
}

function clampDataSourceToGround(dataSource) {
  if (!dataSource || !dataSource.entities || !Cesium.HeightReference) return;

  dataSource.entities.values.forEach(function (entity) {
    if (entity.billboard) entity.billboard.heightReference = Cesium.HeightReference.CLAMP_TO_GROUND;
    if (entity.label) entity.label.heightReference = Cesium.HeightReference.CLAMP_TO_GROUND;
    if (entity.point) entity.point.heightReference = Cesium.HeightReference.CLAMP_TO_GROUND;
    if (entity.model) entity.model.heightReference = Cesium.HeightReference.CLAMP_TO_GROUND;
    if (entity.polyline) entity.polyline.clampToGround = true;
    if (entity.polygon) {
      entity.polygon.heightReference = Cesium.HeightReference.CLAMP_TO_GROUND;
      entity.polygon.perPositionHeight = false;
    }
  });
}

function setSceneModeButtonState(mode) {
  qsa('.scene-btn').forEach(function (btn) {
    var active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
  });
  updateSceneModeLabel(mode);
}

function ensureIonAssetSceneMode(config, record) {
  if (!viewer || !config || !record) return;
  if (record.type !== 'primitive' || !config.force3DForPrimitive) return;
  if (viewer.scene.mode === Cesium.SceneMode.SCENE3D) return;

  setSceneModeButtonState('3D');
  setSceneModeInPlace('3D');
}

function ensurePrimitiveAssetSceneMode(config) {
  if (!viewer || !config || !config.force3DForPrimitive) return;
  if (viewer.scene.mode === Cesium.SceneMode.SCENE3D) return;
  setSceneModeButtonState('3D');
  setSceneModeInPlace('3D');
}

function hasVisible3DOnlyIonAsset() {
  return Object.keys(ionAssetLayers).some(function (id) {
    var config = ION_ASSET_LAYERS[id];
    var record = ionAssetLayers[id];
    return Boolean(
      config &&
      config.force3DForPrimitive &&
      record &&
      record.enabled &&
      record.type === 'primitive' &&
      record.item &&
      record.item.show !== false
    );
  });
}

function flyToIonAssetLayer(config, record) {
  if (!viewer || !config || !config.flyToOnShow || !record || !record.item) return;
  var needsPrimitiveModeSwitch = record.type === 'primitive' &&
    config.force3DForPrimitive &&
    viewer.scene.mode !== Cesium.SceneMode.SCENE3D;

  if (needsPrimitiveModeSwitch) ensureIonAssetSceneMode(config, record);

  setTimeout(function () {
    if (!viewer || !record.item) return;

    try {
      if (record.type === 'imagery' && record.item.imageryProvider && record.item.imageryProvider.rectangle) {
        viewer.camera.flyTo({
          destination: record.item.imageryProvider.rectangle,
          duration: 1.2,
          easingFunction: Cesium.EasingFunction.SINE_IN_OUT
        });
        return;
      }

      if (record.type === 'primitive' && config.flyToAltitudeMeters) {
        var footprintData = getPrimitiveFootprintData(record.item, config);
        var center = footprintData && footprintData.anchor
          ? footprintData.anchor
          : Cesium.Cartographic.fromCartesian(record.item.boundingSphere.center);
        var targetHeight = Math.max(1000, config.flyToAltitudeMeters);

        viewer.camera.flyTo({
          destination: Cesium.Cartesian3.fromRadians(center.longitude, center.latitude, targetHeight),
          orientation: {
            heading: Cesium.Math.toRadians(config.flyToHeadingDegrees || 0),
            pitch: Cesium.Math.toRadians(config.flyToPitchDegrees || -55),
            roll: 0
          },
          duration: 1.2,
          easingFunction: Cesium.EasingFunction.SINE_IN_OUT
        });
        return;
      }

      var flight = viewer.flyTo(record.item, {
        duration: 1.2
      });
      if (flight && typeof flight.catch === 'function') flight.catch(function () {});
    } catch (e) {
      console.warn(config.label + ' fly-to failed:', e);
    }
  }, needsPrimitiveModeSwitch ? 90 : 0);
}

async function getTerrainHeightAtCartographic(carto) {
  if (!viewer || !carto) return NaN;
  var heights = await getTerrainHeightsAtCartographics([carto]);
  return heights.length ? heights[0] : NaN;
}

async function getTerrainHeightsAtCartographics(cartographics) {
  if (!viewer || !cartographics || cartographics.length === 0) return [];

  var samples = cartographics.map(function (carto) {
    return new Cesium.Cartographic(carto.longitude, carto.latitude);
  });

  try {
    var provider = viewer.terrainProvider;
    var isEllipsoid = !worldTerrainEnabled || provider instanceof Cesium.EllipsoidTerrainProvider;
    if (isEllipsoid) {
      return samples.map(function () { return 0; });
    }
    if (provider && !isEllipsoid && typeof Cesium.sampleTerrainMostDetailed === 'function') {
      var sampled = await Cesium.sampleTerrainMostDetailed(provider, samples);
      return sampled.map(function (sample) {
        return sample && Number.isFinite(sample.height) ? sample.height : NaN;
      });
    }
  } catch (e) {
    console.warn('Terrain sampling failed:', e);
  }

  return cartographics.map(function (carto) {
    try {
      var height = viewer.scene.globe.getHeight(carto);
      return Number.isFinite(height) ? height : NaN;
    } catch (_) {
      return NaN;
    }
  });
}

function getPrimitiveRoot(tileset) {
  return tileset && (tileset.root || tileset._root);
}

function getPrimitiveRootHeader(tileset) {
  var root = getPrimitiveRoot(tileset);
  return root && (root._header || root.header);
}

function getPrimitiveRootTransform(tileset) {
  var root = getPrimitiveRoot(tileset);
  return (root && (root.computedTransform || root._computedTransform || root.transform)) ||
    tileset.modelMatrix ||
    Cesium.Matrix4.IDENTITY;
}

function transformPrimitiveLocalPoint(tileset, localPoint) {
  return Cesium.Matrix4.multiplyByPoint(
    getPrimitiveRootTransform(tileset),
    localPoint,
    new Cesium.Cartesian3()
  );
}

function getPrimitiveRootBoxCorners(tileset, bottomOnly) {
  var header = getPrimitiveRootHeader(tileset);
  var box = header && header.boundingVolume && header.boundingVolume.box;
  if (!box || box.length < 12) return [];

  var center = new Cesium.Cartesian3(box[0], box[1], box[2]);
  var axes = [
    new Cesium.Cartesian3(box[3], box[4], box[5]),
    new Cesium.Cartesian3(box[6], box[7], box[8]),
    new Cesium.Cartesian3(box[9], box[10], box[11])
  ];
  var zSigns = bottomOnly ? [-1] : [-1, 1];
  var corners = [];

  [-1, 1].forEach(function (xSign) {
    [-1, 1].forEach(function (ySign) {
      zSigns.forEach(function (zSign) {
        var local = Cesium.Cartesian3.clone(center, new Cesium.Cartesian3());
        Cesium.Cartesian3.add(
          local,
          Cesium.Cartesian3.multiplyByScalar(axes[0], xSign, new Cesium.Cartesian3()),
          local
        );
        Cesium.Cartesian3.add(
          local,
          Cesium.Cartesian3.multiplyByScalar(axes[1], ySign, new Cesium.Cartesian3()),
          local
        );
        Cesium.Cartesian3.add(
          local,
          Cesium.Cartesian3.multiplyByScalar(axes[2], zSign, new Cesium.Cartesian3()),
          local
        );
        corners.push(transformPrimitiveLocalPoint(tileset, local));
      });
    });
  });

  return corners;
}

function getPrimitiveRegionCartographics(tileset, bottomOnly) {
  var header = getPrimitiveRootHeader(tileset);
  var region = header && header.boundingVolume && header.boundingVolume.region;
  if (!region || region.length < 4) return [];

  var minHeight = Number.isFinite(region[4]) ? region[4] : 0;
  var maxHeight = Number.isFinite(region[5]) ? region[5] : minHeight;
  var heights = bottomOnly ? [minHeight] : [minHeight, maxHeight];
  var corners = [];

  heights.forEach(function (height) {
    corners.push(new Cesium.Cartographic(region[0], region[1], height));
    corners.push(new Cesium.Cartographic(region[2], region[1], height));
    corners.push(new Cesium.Cartographic(region[2], region[3], height));
    corners.push(new Cesium.Cartographic(region[0], region[3], height));
  });

  return corners;
}

function cartesianListToCartographics(points) {
  return points.map(function (point) {
    try {
      return Cesium.Cartographic.fromCartesian(point);
    } catch (_) {
      return null;
    }
  }).filter(function (carto) {
    return carto &&
      Number.isFinite(carto.longitude) &&
      Number.isFinite(carto.latitude);
  });
}

function getPrimitiveSphereCartographics(tileset) {
  if (!tileset || !tileset.boundingSphere) return [];
  var center = Cesium.Cartographic.fromCartesian(tileset.boundingSphere.center);
  var radius = Math.max(10, tileset.boundingSphere.radius || 10);
  var cartos = [];
  var count = 20;
  var metersPerRadian = 6378137;
  var cosLat = Math.max(0.2, Math.cos(center.latitude));

  for (var i = 0; i < count; i++) {
    var angle = (Math.PI * 2 * i) / count;
    cartos.push(new Cesium.Cartographic(
      center.longitude + (Math.cos(angle) * radius) / (metersPerRadian * cosLat),
      center.latitude + (Math.sin(angle) * radius) / metersPerRadian,
      center.height - radius
    ));
  }

  return cartos;
}

function getCartographicCenter(cartographics) {
  var longitude = 0;
  var latitude = 0;
  var count = cartographics.length || 1;

  cartographics.forEach(function (carto) {
    longitude += carto.longitude;
    latitude += carto.latitude;
  });

  return {
    longitude: longitude / count,
    latitude: latitude / count
  };
}

function cartographicToLocalMeters(carto, center) {
  var metersPerRadian = 6378137;
  var cosLat = Math.max(0.2, Math.cos(center.latitude));
  return {
    x: (carto.longitude - center.longitude) * metersPerRadian * cosLat,
    y: (carto.latitude - center.latitude) * metersPerRadian,
    height: Number.isFinite(carto.height) ? carto.height : 0
  };
}

function localMetersToCartographic(point, center) {
  var metersPerRadian = 6378137;
  var cosLat = Math.max(0.2, Math.cos(center.latitude));
  return new Cesium.Cartographic(
    center.longitude + point.x / (metersPerRadian * cosLat),
    center.latitude + point.y / metersPerRadian,
    Number.isFinite(point.height) ? point.height : 0
  );
}

function getConvexHull(points) {
  if (points.length <= 3) return points.slice();

  var sorted = points.slice().sort(function (a, b) {
    return a.x === b.x ? a.y - b.y : a.x - b.x;
  });
  var unique = [];
  sorted.forEach(function (point) {
    var last = unique[unique.length - 1];
    if (!last || Math.abs(last.x - point.x) > 0.01 || Math.abs(last.y - point.y) > 0.01) {
      unique.push(point);
    }
  });
  if (unique.length <= 3) return unique;

  function cross(o, a, b) {
    return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  }

  var lower = [];
  unique.forEach(function (point) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) {
      lower.pop();
    }
    lower.push(point);
  });

  var upper = [];
  unique.slice().reverse().forEach(function (point) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) {
      upper.pop();
    }
    upper.push(point);
  });

  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

function expandLocalPolygon(points, paddingMeters) {
  if (!points || points.length === 0 || !paddingMeters) return points || [];
  var center = points.reduce(function (acc, point) {
    acc.x += point.x;
    acc.y += point.y;
    return acc;
  }, { x: 0, y: 0 });
  center.x /= points.length;
  center.y /= points.length;

  return points.map(function (point) {
    var dx = point.x - center.x;
    var dy = point.y - center.y;
    var distance = Math.sqrt(dx * dx + dy * dy);
    if (distance < 0.01) return point;
    var scale = (distance + paddingMeters) / distance;
    return {
      x: center.x + dx * scale,
      y: center.y + dy * scale,
      height: point.height
    };
  });
}

function createFootprintFromCartographics(cartographics, paddingMeters) {
  if (!cartographics || cartographics.length < 3) return [];
  var center = getCartographicCenter(cartographics);
  var localPoints = cartographics.map(function (carto) {
    return cartographicToLocalMeters(carto, center);
  });
  var hull = expandLocalPolygon(getConvexHull(localPoints), paddingMeters || 0);
  if (hull.length < 3) return [];
  return hull.map(function (point) {
    return localMetersToCartographic(point, center);
  });
}

function getPrimitiveFootprintData(tileset, config) {
  if (!tileset) return null;
  if (tileset._seaBreezeFootprintData) return tileset._seaBreezeFootprintData;

  var regionCartos = getPrimitiveRegionCartographics(tileset, false);
  var regionBottomCartos = getPrimitiveRegionCartographics(tileset, true);
  var boxCartos = cartesianListToCartographics(getPrimitiveRootBoxCorners(tileset, false));
  var boxBottomCartos = cartesianListToCartographics(getPrimitiveRootBoxCorners(tileset, true));
  var sourceCartos = regionCartos.length >= 3 ? regionCartos : boxCartos;
  var bottomCartos = regionBottomCartos.length >= 3 ? regionBottomCartos : boxBottomCartos;
  var source = regionCartos.length >= 3 ? 'region' : 'box';

  if (sourceCartos.length < 3) {
    sourceCartos = getPrimitiveSphereCartographics(tileset);
    bottomCartos = sourceCartos.slice();
    source = 'sphere';
  }

  var footprint = createFootprintFromCartographics(
    sourceCartos,
    config && Number.isFinite(config.terrainMaskPaddingMeters) ? config.terrainMaskPaddingMeters : 0
  );
  if (footprint.length < 3) return null;

  var bottomHeights = bottomCartos.map(function (carto) {
    return carto.height;
  }).filter(Number.isFinite);
  var bottomHeight = bottomHeights.length ? Math.min.apply(null, bottomHeights) : 0;
  var center = getCartographicCenter(footprint);

  tileset._seaBreezeFootprintData = {
    source: source,
    footprint: footprint,
    bottomHeight: bottomHeight,
    anchor: new Cesium.Cartographic(center.longitude, center.latitude, bottomHeight)
  };

  return tileset._seaBreezeFootprintData;
}

function getPrimitiveRootBoxBottomCenter(tileset) {
  if (!tileset) return null;
  var header = getPrimitiveRootHeader(tileset);
  var box = header && header.boundingVolume && header.boundingVolume.box;
  if (!box || box.length < 12) return null;

  var center = new Cesium.Cartesian3(box[0], box[1], box[2]);
  var zHalfAxis = new Cesium.Cartesian3(box[9], box[10], box[11]);
  var bottomCenter = Cesium.Cartesian3.subtract(
    center,
    zHalfAxis,
    new Cesium.Cartesian3()
  );
  return transformPrimitiveLocalPoint(tileset, bottomCenter);
}

function getPrimitiveTerrainAnchor(tileset) {
  if (!tileset) return null;
  var rootBoxAnchor = getPrimitiveRootBoxBottomCenter(tileset);

  if (rootBoxAnchor && !tileset._seaBreezeGroundAnchorUsesRootBox) {
    tileset._seaBreezeOriginalGroundAnchor = Cesium.Cartesian3.clone(
      rootBoxAnchor,
      new Cesium.Cartesian3()
    );
    tileset._seaBreezeGroundAnchorUsesRootBox = true;
  }

  if (!tileset._seaBreezeOriginalGroundAnchor && tileset.boundingSphere) {
    tileset._seaBreezeOriginalGroundAnchor = Cesium.Cartesian3.clone(
      tileset.boundingSphere.center,
      new Cesium.Cartesian3()
    );
    tileset._seaBreezeGroundAnchorUsesRootBox = false;
  }

  return tileset._seaBreezeOriginalGroundAnchor || null;
}

function applyPrimitiveHeadingRotation(config, tileset) {
  var headingDegrees = config && config.primitiveHeadingDegrees;
  if (!tileset || !Number.isFinite(headingDegrees) || Math.abs(headingDegrees) < 0.001) return;
  if (tileset._seaBreezePrimitiveHeadingApplied === headingDegrees) return;

  var anchor = getPrimitiveTerrainAnchor(tileset);
  if (!anchor) return;

  var baseMatrix = tileset._seaBreezeOriginalModelMatrix
    ? Cesium.Matrix4.clone(tileset._seaBreezeOriginalModelMatrix, new Cesium.Matrix4())
    : Cesium.Matrix4.clone(tileset.modelMatrix || Cesium.Matrix4.IDENTITY, new Cesium.Matrix4());
  var localFrame = Cesium.Transforms.eastNorthUpToFixedFrame(anchor);
  var inverseLocalFrame = Cesium.Matrix4.inverse(localFrame, new Cesium.Matrix4());
  var localRotation = Cesium.Matrix4.fromRotationTranslation(
    Cesium.Matrix3.fromRotationZ(Cesium.Math.toRadians(headingDegrees))
  );
  var rotationAtAnchor = Cesium.Matrix4.multiply(
    Cesium.Matrix4.multiply(localFrame, localRotation, new Cesium.Matrix4()),
    inverseLocalFrame,
    new Cesium.Matrix4()
  );

  tileset.modelMatrix = Cesium.Matrix4.multiply(rotationAtAnchor, baseMatrix, new Cesium.Matrix4());
  tileset._seaBreezeOriginalModelMatrix = Cesium.Matrix4.clone(tileset.modelMatrix, new Cesium.Matrix4());
  tileset._seaBreezePrimitiveHeadingApplied = headingDegrees;
  tileset._seaBreezeFootprintData = null;
  tileset._seaBreezeLastTerrainDelta = undefined;
}

function getCartographicDistanceMeters(start, end) {
  try {
    var geodesic = new Cesium.EllipsoidGeodesic(start, end);
    return geodesic.surfaceDistance || 0;
  } catch (_) {
    return 0;
  }
}

function getTerrainSamplingCartographics(footprint, spacingMeters) {
  if (!footprint || footprint.length === 0) return [];
  if (footprint.length === 1) return footprint.slice();

  var spacing = Math.max(20, spacingMeters || 55);
  var samples = [];
  var center = getCartographicCenter(footprint);
  samples.push(new Cesium.Cartographic(center.longitude, center.latitude));

  for (var i = 0; i < footprint.length; i++) {
    var start = footprint[i];
    var end = footprint[(i + 1) % footprint.length];
    samples.push(new Cesium.Cartographic(start.longitude, start.latitude));

    var distance = getCartographicDistanceMeters(start, end);
    var steps = Math.min(12, Math.floor(distance / spacing));
    for (var step = 1; step < steps; step++) {
      var t = step / steps;
      samples.push(new Cesium.Cartographic(
        start.longitude + (end.longitude - start.longitude) * t,
        start.latitude + (end.latitude - start.latitude) * t
      ));
    }
  }

  return samples;
}

function terrainMaskKeyForConfig(config) {
  return 'asset-' + (config && config.assetId ? config.assetId : 'project');
}

function getTerrainMaskPositions(config, tileset) {
  var footprintData = getPrimitiveFootprintData(tileset, config);
  if (!footprintData || !footprintData.footprint || footprintData.footprint.length < 3) return [];
  return footprintData.footprint.map(function (carto) {
    return Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, 0);
  });
}

function terrainMaskSupported() {
  return Boolean(
    viewer &&
    Cesium.ClippingPolygon &&
    Cesium.ClippingPolygonCollection &&
    (!Cesium.ClippingPolygonCollection.isSupported ||
      Cesium.ClippingPolygonCollection.isSupported(viewer.scene))
  );
}

function destroyTerrainMaskCollection() {
  if (viewer && viewer.scene && viewer.scene.globe && viewer.scene.globe.clippingPolygons === terrainMaskCollection) {
    viewer.scene.globe.clippingPolygons = undefined;
  }
  if (terrainMaskCollection && (!terrainMaskCollection.isDestroyed || !terrainMaskCollection.isDestroyed())) {
    terrainMaskCollection = terrainMaskCollection.destroy();
  } else {
    terrainMaskCollection = null;
  }
}

function rebuildTerrainMaskCollection() {
  if (!viewer || !viewer.scene || !viewer.scene.globe) return;

  var masks = Object.keys(activeTerrainMasks).map(function (key) {
    return activeTerrainMasks[key];
  }).filter(function (mask) {
    return mask && mask.positions && mask.positions.length >= 3;
  });

  destroyTerrainMaskCollection();
  if (masks.length === 0) {
    viewer.scene.requestRender();
    return;
  }

  if (!terrainMaskSupported()) {
    if (!terrainMaskWarningShown) {
      terrainMaskWarningShown = true;
      Toast.warn('Terrain cutout needs WebGL 2 support in this browser.', 4500);
    }
    return;
  }

  try {
    terrainMaskCollection = new Cesium.ClippingPolygonCollection({
      polygons: masks.map(function (mask) {
        return new Cesium.ClippingPolygon({ positions: mask.positions });
      }),
      inverse: false,
      enabled: true,
      quality: 1.25
    });
    viewer.scene.globe.clippingPolygons = terrainMaskCollection;
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('Terrain mask failed:', e);
  }
}

function removeTerrainMaskPatch(key) {
  var patch = activeTerrainMaskPatches[key];
  if (patch && viewer && viewer.entities) {
    viewer.entities.remove(patch);
  }
  delete activeTerrainMaskPatches[key];
}

function getCartographicBoundsFromPositions(positions, paddingRatio) {
  var west = Infinity;
  var south = Infinity;
  var east = -Infinity;
  var north = -Infinity;

  positions.forEach(function (position) {
    var carto = Cesium.Cartographic.fromCartesian(position);
    west = Math.min(west, carto.longitude);
    south = Math.min(south, carto.latitude);
    east = Math.max(east, carto.longitude);
    north = Math.max(north, carto.latitude);
  });

  var lonPadding = Math.max((east - west) * (paddingRatio || 0), Cesium.Math.toRadians(0.00015));
  var latPadding = Math.max((north - south) * (paddingRatio || 0), Cesium.Math.toRadians(0.00015));
  return {
    west: west - lonPadding,
    south: south - latPadding,
    east: east + lonPadding,
    north: north + latPadding
  };
}

function getTerrainPatchMapTextureUrl(positions, config) {
  var bounds = getCartographicBoundsFromPositions(positions, 0);
  var lon = Cesium.Math.toDegrees((bounds.west + bounds.east) * 0.5);
  var lat = Cesium.Math.toDegrees((bounds.south + bounds.north) * 0.5);
  var zoom = (config && config.terrainPatchTextureZoom) || 17;
  var scale = Math.pow(2, zoom);
  var x = Math.floor((lon + 180) / 360 * scale);
  var sinLat = Math.sin(Cesium.Math.toRadians(lat));
  var y = Math.floor((0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale);

  return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
    zoom + '/' + y + '/' + x;
}

function lonToTileX(lonDegrees, zoom) {
  return (lonDegrees + 180) / 360 * Math.pow(2, zoom);
}

function latToTileY(latDegrees, zoom) {
  var sinLat = Math.sin(Cesium.Math.toRadians(latDegrees));
  return (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * Math.pow(2, zoom);
}

function loadPatchImage(url) {
  return new Promise(function (resolve, reject) {
    var image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = function () { resolve(image); };
    image.onerror = reject;
    image.src = url;
  });
}

async function buildTerrainPatchTexture(positions, config) {
  var bounds = getCartographicBoundsFromPositions(positions, 0.02);
  var west = Cesium.Math.toDegrees(bounds.west);
  var south = Cesium.Math.toDegrees(bounds.south);
  var east = Cesium.Math.toDegrees(bounds.east);
  var north = Cesium.Math.toDegrees(bounds.north);
  var zoom = (config && config.terrainPatchTextureZoom) || 18;
  var size = (config && config.terrainPatchTextureSize) || 1024;
  var canvas = document.createElement('canvas');
  var context = canvas.getContext('2d');
  var westTile = lonToTileX(west, zoom);
  var eastTile = lonToTileX(east, zoom);
  var northTile = latToTileY(north, zoom);
  var southTile = latToTileY(south, zoom);
  var minX = Math.floor(westTile);
  var maxX = Math.floor(eastTile);
  var minY = Math.floor(northTile);
  var maxY = Math.floor(southTile);

  canvas.width = size;
  canvas.height = size;
  context.fillStyle = config.terrainPatchColor || '#b7ad8d';
  context.fillRect(0, 0, size, size);

  for (var x = minX; x <= maxX; x++) {
    for (var y = minY; y <= maxY; y++) {
      var url = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' +
        zoom + '/' + y + '/' + x;
      var image = await loadPatchImage(url);
      var dx = ((x - westTile) / (eastTile - westTile)) * size;
      var dy = ((y - northTile) / (southTile - northTile)) * size;
      var dw = size / (eastTile - westTile);
      var dh = size / (southTile - northTile);
      context.drawImage(image, dx, dy, dw, dh);
    }
  }

  return canvas.toDataURL('image/png');
}

function upsertTerrainMaskPatch(key, config, tileset, positions) {
  if (!viewer || !viewer.entities || !positions || positions.length < 3) return;

  removeTerrainMaskPatch(key);
  var baseHeight = Number.isFinite(tileset._seaBreezeTerrainPatchBaseHeight)
    ? tileset._seaBreezeTerrainPatchBaseHeight
    : 0;
  var offset = Number.isFinite(config.terrainPatchHeightOffsetMeters)
    ? config.terrainPatchHeightOffsetMeters
    : 0;
  var height = baseHeight + offset;
  var patchPositions = positions.map(function (position) {
    var carto = Cesium.Cartographic.fromCartesian(position);
    return Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, height);
  });
  var material = Cesium.Color.fromCssColorString(config.terrainPatchColor || '#b7ad8d');

  activeTerrainMaskPatches[key] = viewer.entities.add({
    polygon: {
      hierarchy: new Cesium.PolygonHierarchy(patchPositions),
      perPositionHeight: true,
      material: material,
      outline: false
    }
  });

  if (config.terrainPatchUseMapTexture && Cesium.ImageMaterialProperty) {
    buildTerrainPatchTexture(positions, config).then(function (image) {
      var patch = activeTerrainMaskPatches[key];
      if (!patch || !patch.polygon) return;
      patch.polygon.material = new Cesium.ImageMaterialProperty({
        image: image,
        transparent: false
      });
      viewer.scene.requestRender();
    }).catch(function (e) {
      console.warn('Terrain patch texture failed:', e);
    });
  }
}

function applyPrimitiveTerrainMask(config, tileset, visible) {
  if (!config || !config.terrainMask) return;

  var key = terrainMaskKeyForConfig(config);
  if (!visible) {
    delete activeTerrainMasks[key];
    removeTerrainMaskPatch(key);
    rebuildTerrainMaskCollection();
    return;
  }

  var positions = getTerrainMaskPositions(config, tileset);
  if (positions.length < 3) return;
  activeTerrainMasks[key] = { positions: positions };
  upsertTerrainMaskPatch(key, config, tileset, positions);
  rebuildTerrainMaskCollection();
}

async function clampPrimitiveIonAssetToTerrain(config, tileset) {
  if (!viewer || !config || !config.clampPrimitiveToTerrain || !tileset || !tileset.boundingSphere) return;

  if (!tileset._seaBreezeOriginalModelMatrix) {
    tileset._seaBreezeOriginalModelMatrix = Cesium.Matrix4.clone(
      tileset.modelMatrix || Cesium.Matrix4.IDENTITY,
      new Cesium.Matrix4()
    );
  }

  var clampRequestId = (tileset._seaBreezeClampRequestId || 0) + 1;
  tileset._seaBreezeClampRequestId = clampRequestId;

  try {
    var footprintData = getPrimitiveFootprintData(tileset, config);
    var anchorCarto = footprintData && footprintData.anchor;
    var originalBottomHeight = footprintData && Number.isFinite(footprintData.bottomHeight)
      ? footprintData.bottomHeight
      : NaN;
    var primitiveAnchor = getPrimitiveTerrainAnchor(tileset);
    var primitiveAnchorCarto = primitiveAnchor ? Cesium.Cartographic.fromCartesian(primitiveAnchor) : null;

    if (primitiveAnchorCarto && (config.preferPrimitiveGroundAnchor || tileset._seaBreezeGroundAnchorUsesRootBox)) {
      anchorCarto = primitiveAnchorCarto;
      originalBottomHeight = primitiveAnchorCarto.height;
    }

    if (!anchorCarto || !Number.isFinite(originalBottomHeight)) {
      if (!primitiveAnchorCarto) return;
      anchorCarto = primitiveAnchorCarto;
      originalBottomHeight = anchorCarto.height;
    }

    var samplingCartos = getTerrainSamplingCartographics(
      footprintData ? footprintData.footprint : [anchorCarto],
      config.terrainClampSampleSpacingMeters || 55
    );
    var terrainHeights = await getTerrainHeightsAtCartographics(samplingCartos);
    if (clampRequestId !== tileset._seaBreezeClampRequestId) return;

    var validHeights = terrainHeights.filter(Number.isFinite);
    if (validHeights.length === 0) return;

    var terrainHeight = Math.min.apply(null, validHeights);
    tileset._seaBreezeTerrainPatchBaseHeight = terrainHeight;
    var targetHeight = terrainHeight + (config.primitiveHeightOffset || 0);
    var heightDelta = targetHeight - originalBottomHeight;
    if (Number.isFinite(tileset._seaBreezeLastTerrainDelta) &&
        Math.abs(tileset._seaBreezeLastTerrainDelta - heightDelta) < 0.05) {
      applyPrimitiveTerrainMask(config, tileset, true);
      return;
    }

    var currentAnchor = Cesium.Cartesian3.fromRadians(
      anchorCarto.longitude,
      anchorCarto.latitude,
      anchorCarto.height
    );
    var targetAnchor = Cesium.Cartesian3.fromRadians(
      anchorCarto.longitude,
      anchorCarto.latitude,
      anchorCarto.height + heightDelta
    );
    var translation = Cesium.Cartesian3.subtract(
      targetAnchor,
      currentAnchor,
      new Cesium.Cartesian3()
    );
    var translationMatrix = Cesium.Matrix4.fromTranslation(translation);
    tileset.modelMatrix = Cesium.Matrix4.multiply(
      translationMatrix,
      tileset._seaBreezeOriginalModelMatrix,
      new Cesium.Matrix4()
    );
    tileset._seaBreezeLastTerrainDelta = heightDelta;
    applyPrimitiveTerrainMask(config, tileset, true);
    viewer.scene.requestRender();
  } catch (e) {
    console.warn(config.label + ' terrain clamp failed:', e);
  }
}

function schedulePrimitiveIonAssetTerrainClamp(config, tileset) {
  if (!config || !config.clampPrimitiveToTerrain || !tileset) return;
  var initialClamp = clampPrimitiveIonAssetToTerrain(config, tileset);
  [500, 1800, 4000].forEach(function (delay) {
    setTimeout(function () {
      clampPrimitiveIonAssetToTerrain(config, tileset);
    }, delay);
  });
  return initialClamp;
}

function refreshVisiblePrimitiveTerrainClamps() {
  Object.keys(ionAssetLayers).forEach(function (id) {
    var config = ION_ASSET_LAYERS[id];
    var record = ionAssetLayers[id];
    if (!config || !record || !record.enabled || record.type !== 'primitive' || !record.item) return;
    schedulePrimitiveIonAssetTerrainClamp(config, record.item);
  });
}

async function loadIonAssetAsPrimitive(config) {
  if (!Cesium.Cesium3DTileset || typeof Cesium.Cesium3DTileset.fromIonAssetId !== 'function') {
    throw new Error('3D Tiles loading is unavailable.');
  }
  var tileset = await withIonAccessToken(config, function () {
    return Cesium.Cesium3DTileset.fromIonAssetId(config.assetId, getIonAssetOptions(config));
  });
  applyPrimitiveHeadingRotation(config, tileset);
  viewer.scene.primitives.add(tileset);
  return { type: 'primitive', item: tileset };
}

function getIonAssetOptions(config) {
  return {
    accessToken: (config && config.accessToken) || CESIUM_ION_TOKEN
  };
}

async function withIonAccessToken(config, loader) {
  var previousToken = Cesium.Ion.defaultAccessToken;
  Cesium.Ion.defaultAccessToken = (config && config.accessToken) || CESIUM_ION_TOKEN;
  try {
    return await loader();
  } finally {
    Cesium.Ion.defaultAccessToken = previousToken;
  }
}

async function loadIonAssetAsDataSource(config) {
  var loaderOptions = { camera: viewer.scene.camera, canvas: viewer.scene.canvas };
  var loaders = [
    async function () {
      var resource = await withIonAccessToken(config, function () {
        return Cesium.IonResource.fromAssetId(config.assetId, getIonAssetOptions(config));
      });
      return Cesium.KmlDataSource.load(resource, Object.assign({}, loaderOptions, { clampToGround: true }));
    },
    async function () {
      var resource = await withIonAccessToken(config, function () {
        return Cesium.IonResource.fromAssetId(config.assetId, getIonAssetOptions(config));
      });
      return Cesium.GeoJsonDataSource.load(resource, { clampToGround: true });
    },
    async function () {
      var resource = await withIonAccessToken(config, function () {
        return Cesium.IonResource.fromAssetId(config.assetId, getIonAssetOptions(config));
      });
      return Cesium.CzmlDataSource.load(resource);
    }
  ];

  for (var i = 0; i < loaders.length; i++) {
    try {
      var dataSource = await loaders[i]();
      clampDataSourceToGround(dataSource);
      await viewer.dataSources.add(dataSource);
      return { type: 'dataSource', item: dataSource };
    } catch (e) {
      if (i === loaders.length - 1) throw e;
    }
  }

  throw new Error('Unsupported Cesium Ion data source.');
}

async function loadIonAssetAsImagery(config) {
  if (!Cesium.IonImageryProvider || typeof Cesium.IonImageryProvider.fromAssetId !== 'function') {
    throw new Error('Ion imagery loading is unavailable.');
  }
  var provider = await withIonAccessToken(config, function () {
    return Cesium.IonImageryProvider.fromAssetId(config.assetId, getIonAssetOptions(config));
  });
  var layer = viewer.imageryLayers.addImageryProvider(provider);
  return { type: 'imagery', item: layer };
}

async function createIonAssetLayer(config) {
  var loaderMap = {
    primitive: loadIonAssetAsPrimitive,
    dataSource: loadIonAssetAsDataSource,
    imagery: loadIonAssetAsImagery
  };
  var modes = config.preferredModes || ['primitive', 'dataSource', 'imagery'];
  var loaders = modes.map(function (mode) { return loaderMap[mode]; }).filter(Boolean);

  for (var i = 0; i < loaders.length; i++) {
    try {
      return await loaders[i](config);
    } catch (e) {
      if (i === loaders.length - 1) throw e;
      console.warn(config.label + ' did not load with this Cesium asset mode:', e);
    }
  }

  throw new Error('Unsupported Cesium Ion asset.');
}

async function setIonAssetLayerVisible(id, visible) {
  if (!viewer || !ION_ASSET_LAYERS[id]) return;
  var config = ION_ASSET_LAYERS[id];
  var record = ionAssetLayers[id];

  if (!record) {
    record = {
      enabled: false,
      loading: false,
      requestId: 0,
      type: null,
      item: null
    };
    ionAssetLayers[id] = record;
  }

  record.enabled = visible;

  if (!visible) {
    setIonLoadedLayerVisible(record, false);
    if (record.type === 'primitive') {
      applyPrimitiveTerrainMask(config, record.item, false);
    }
    viewer.scene.requestRender();
    return;
  }

  ensurePrimitiveAssetSceneMode(config);

  if (record.item) {
    setIonLoadedLayerVisible(record, true);
    ensureIonAssetSceneMode(config, record);
    var reclamp = null;
    if (record.type === 'primitive') {
      applyPrimitiveTerrainMask(config, record.item, true);
      reclamp = schedulePrimitiveIonAssetTerrainClamp(config, record.item);
    }
    if (reclamp && typeof reclamp.then === 'function') {
      reclamp.then(function () {
        if (record.enabled) flyToIonAssetLayer(config, record);
      });
    } else {
      flyToIonAssetLayer(config, record);
    }
    viewer.scene.requestRender();
    return;
  }

  if (record.loading) return;

  record.loading = true;
  var requestId = ++record.requestId;

  try {
    var loaded = await createIonAssetLayer(config);
    if (record.requestId !== requestId || !viewer) {
      setIonLoadedLayerVisible(loaded, false);
      return;
    }

    record.type = loaded.type;
    record.item = loaded.item;
    setIonLoadedLayerVisible(record, record.enabled);
    if (record.enabled) {
      Toast.success(config.label + ' loaded.', 2500);
      var clamp = null;
      if (record.type === 'primitive') {
        applyPrimitiveTerrainMask(config, record.item, true);
        clamp = schedulePrimitiveIonAssetTerrainClamp(config, record.item);
      }
      if (clamp && typeof clamp.then === 'function') {
        clamp.then(function () {
          if (record.enabled) flyToIonAssetLayer(config, record);
        });
      } else {
        flyToIonAssetLayer(config, record);
      }
    }
    viewer.scene.requestRender();
  } catch (e) {
    console.warn(config.label + ' failed:', e);
    var message = e && e.message ? e.message : 'Check Cesium Ion token and asset access.';
    Toast.warn(config.label + ' could not load. ' + message, 6500);
  } finally {
    record.loading = false;
  }
}

function normalizeBasemapName(name) {
  if (name === 'google') return 'googleSatellite';
  if (name === 'bing') return 'bingSatellite';
  return BASEMAP_OPTIONS[name] ? name : 'arcgisSatellite';
}

function getBasemapLabel(name) {
  var basemapName = normalizeBasemapName(name);
  return BASEMAP_OPTIONS[basemapName] ? BASEMAP_OPTIONS[basemapName].label : 'ArcGIS Maps Satellite';
}

function tileXYToQuadKey(x, y, level) {
  var quadKey = '';
  for (var i = level; i > 0; i--) {
    var digit = 0;
    var mask = 1 << (i - 1);
    if ((x & mask) !== 0) digit += 1;
    if ((y & mask) !== 0) digit += 2;
    quadKey += digit.toString();
  }
  return quadKey;
}

function getAzureMapsKey() {
  return ((window.AZURE_MAPS_KEY || window.azureMapsKey || '') + '').trim();
}

function getBasemapUrl(option) {
  if (!option) return '';
  if (option.azureTilesetId) {
    var azureKey = getAzureMapsKey();
    if (azureKey) {
      return 'https://atlas.microsoft.com/map/tile?api-version=2024-04-01&tilesetId=' +
        encodeURIComponent(option.azureTilesetId) +
        '&zoom={z}&x={x}&y={y}&tileSize=256&language=en-US&view=Auto&subscription-key=' +
        encodeURIComponent(azureKey);
    }
    return option.fallbackUrl || '';
  }
  return option.url || '';
}

function getOrCreateBasemapLayer(name) {
  if (!viewer) return null;
  var basemapName = normalizeBasemapName(name);
  if (basemapName === 'bingSatellite') return bingImageryLayer;
  if (basemapLayers[basemapName]) return basemapLayers[basemapName];

  var option = BASEMAP_OPTIONS[basemapName];
  if (!option) return null;
  if (option.useDefaultBing) return bingImageryLayer;

  var url = getBasemapUrl(option);
  if (!url) return null;

  try {
    var providerOptions = {
      url: url,
      credit: option.credit || option.label,
      minimumLevel: option.minimumLevel || 0,
      maximumLevel: option.maximumLevel || 19
    };
    if (option.subdomains) providerOptions.subdomains = option.subdomains;
    if (option.usesQuadkey) {
      providerOptions.customTags = {
        quadkey: function (_imageryProvider, x, y, level) {
          return tileXYToQuadKey(x, y, level);
        }
      };
    }

    var provider = new Cesium.UrlTemplateImageryProvider(providerOptions);
    var layer = viewer.imageryLayers.addImageryProvider(provider);
    layer.show = false;
    layer.alpha = imageryOpacity;
    basemapLayers[basemapName] = layer;
    return layer;
  } catch (e) {
    console.warn('Basemap failed:', basemapName, e);
    Toast.warn(option.label + ' is unavailable right now.', 3500);
    return null;
  }
}

function createImageryProviderForBasemap(name) {
  var basemapName = normalizeBasemapName(name);
  var option = BASEMAP_OPTIONS[basemapName];
  if (!option || option.useDefaultBing) return false;

  var url = getBasemapUrl(option);
  if (!url) return false;

  var providerOptions = {
    url: url,
    credit: option.credit || option.label,
    minimumLevel: option.minimumLevel || 0,
    maximumLevel: option.maximumLevel || 19
  };
  if (option.subdomains) providerOptions.subdomains = option.subdomains;
  if (option.usesQuadkey) {
    providerOptions.customTags = {
      quadkey: function (_imageryProvider, x, y, level) {
        return tileXYToQuadKey(x, y, level);
      }
    };
  }

  return new Cesium.UrlTemplateImageryProvider(providerOptions);
}

const BASEMAP_THUMB_CLASSES = {
  arcgisSatellite: 'basemap-thumb-arcgis-satellite',
  googleSatellite: 'basemap-thumb-google-satellite',
  googleRoadmap: 'basemap-thumb-google-roadmap',
  bingSatellite: 'basemap-thumb-bing-satellite',
  bingRoadmap: 'basemap-thumb-bing-roadmap',
  azureSatellite: 'basemap-thumb-azure-satellite',
  azureRoadmap: 'basemap-thumb-azure-roadmap'
};

function syncBasemapTrigger(name) {
  var basemapName = normalizeBasemapName(name);
  var thumb = document.getElementById('basemap-trigger-thumb');
  var trigger = document.getElementById('basemap-trigger');
  if (!thumb) return;

  Object.keys(BASEMAP_THUMB_CLASSES).forEach(function (key) {
    thumb.classList.remove(BASEMAP_THUMB_CLASSES[key]);
  });
  thumb.classList.add(BASEMAP_THUMB_CLASSES[basemapName] || BASEMAP_THUMB_CLASSES.arcgisSatellite);

  if (trigger) {
    trigger.setAttribute('aria-label', 'Choose map: ' + getBasemapLabel(basemapName));
  }
}

function syncBasemapControls(name) {
  var basemapName = normalizeBasemapName(name);
  syncBasemapTrigger(basemapName);

  document.querySelectorAll('.basemap-card[data-basemap]').forEach(function (card) {
    var isActive = normalizeBasemapName(card.dataset.basemap) === basemapName;
    card.classList.toggle('is-active', isActive);
    card.setAttribute('aria-checked', isActive ? 'true' : 'false');
  });

  document.querySelectorAll('input[name="basemap"]').forEach(function (radio) {
    radio.checked = normalizeBasemapName(radio.value) === basemapName;
  });
}

function applyBasemapVisibility() {
  Object.keys(basemapLayers).forEach(function (key) {
    if (basemapLayers[key]) basemapLayers[key].show = false;
  });

  var layer = getOrCreateBasemapLayer(activeBasemap);
  if (layer) {
    layer.alpha = imageryOpacity;
    layer.show = imageryLayerVisible;
  }
}

function stabilizeCameraMovement() {
  if (!viewer || !viewer.scene || !viewer.scene.screenSpaceCameraController) return;
  var controller = viewer.scene.screenSpaceCameraController;
  controller.inertiaSpin = 0;
  controller.inertiaTranslate = 0;
  controller.inertiaZoom = 0;
  controller.maximumMovementRatio = 0.08;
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
    keepLoadingMessageVisible();
    return;
  }

  try {
    setLoadingProgress(10, 'Setting up Cesium Ion...');
    prepareMapReveal();

    if (window.location.protocol === 'file:') {
      const warningMessage = 'Open SeaBreeze through the local server: http://localhost:8080/app.html';
      Toast.error('Open the map with the local server link.', 8000);
      setLoadingProgress(100, warningMessage);
      const status = document.getElementById('loading-status');
      if (status) status.textContent = warningMessage;
      keepLoadingMessageVisible();
      revealMapWhenReady();
      return;
    }

    Cesium.Ion.defaultAccessToken = CESIUM_ION_TOKEN;

    setLoadingProgress(30, 'Creating viewer...');

    // Simple viewer — terrain and optional overlays are managed after startup.
    var startupImageryProvider = createImageryProviderForBasemap(activeBasemap);

    viewer = new Cesium.Viewer('cesium-container', {
      imageryProvider: startupImageryProvider,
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
      selectionIndicator: false,
      sceneMode: Cesium.SceneMode.SCENE2D,
      mapProjection: new Cesium.WebMercatorProjection(),
      requestRenderMode: true,
      maximumRenderTimeChange: Infinity,
      targetFrameRate: 60
    });

    // Keep project/terrain intersections physically stable; markers opt out individually when needed.
    viewer.scene.globe.depthTestAgainstTerrain = true;
    viewer.scene.fxaa = false;
    stabilizeCameraMovement();

    // Hide credits
    viewer.cesiumWidget.creditContainer.style.display = 'none';

    // Grab startup base imagery layer reference.
    var startupImageryLayer = viewer.imageryLayers.get(0);
    if (activeBasemap === 'bingSatellite') {
      bingImageryLayer = startupImageryLayer;
      basemapLayers.bingSatellite = bingImageryLayer;
    } else {
      basemapLayers[activeBasemap] = startupImageryLayer;
    }
    if (startupImageryLayer) startupImageryLayer.alpha = imageryOpacity;
    setWorldTerrainEnabled(true);

    applyBasemapVisibility();
    setSeaBreezeHomeView();

    setLoadingProgress(80, 'Base map ready');

    setLoadingProgress(100, 'Ready');

    // Bind UI
    bindSceneModeButtons();
    bindZoomButtons();
    bindCompass();
    bindMeasurementTools();
    bindMouseCoordinates();
    updateFPSDisplay();
    bindBasemapRadios();
    bindBasemapPicker();

    hideLoadingScreen();
    revealMapWhenReady();
  } catch (err) {
    console.error('Cesium init error:', err);
    setLoadingProgress(100, 'Error: ' + err.message);
    Toast.error('Map failed to load. Check console (F12).', 8000);
    setTimeout(hideLoadingScreen, 3000);
    revealMapWhenReady();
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
  syncBasemapControls(activeBasemap);
}

function bindBasemapPicker() {
  var picker = document.getElementById('basemap-picker');
  var trigger = document.getElementById('basemap-trigger');
  var menu = document.getElementById('basemap-menu');
  if (!picker || !trigger || !menu) return;

  function setOpen(open) {
    picker.classList.toggle('open', open);
    menu.classList.toggle('hidden', !open);
    trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  trigger.addEventListener('click', function (event) {
    event.stopPropagation();
    setOpen(!picker.classList.contains('open'));
  });

  document.querySelectorAll('.basemap-card[data-basemap]').forEach(function (card) {
    card.addEventListener('click', function (event) {
      event.stopPropagation();
      MapController.switchBasemap(card.dataset.basemap);
    });
  });

  document.addEventListener('click', function (event) {
    if (!picker.contains(event.target)) setOpen(false);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') setOpen(false);
  });

  syncBasemapControls(activeBasemap);
}

// ─── Scene Mode Buttons ───────────────────────────────────
function getCameraFocusState() {
  if (!viewer) return null;
  var camera = viewer.camera;
  var scene = viewer.scene;
  var canvas = scene.canvas;
  var center = new Cesium.Cartesian2(canvas.clientWidth / 2, canvas.clientHeight / 2);
  var cartesian = null;
  var rectangle = null;

  try {
    rectangle = camera.computeViewRectangle(scene.globe.ellipsoid);
    if (rectangle) rectangle = Cesium.Rectangle.clone(rectangle);
  } catch (_) {}

  try {
    var ray = camera.getPickRay(center);
    if (ray) cartesian = scene.globe.pick(ray, scene);
  } catch (_) {}

  try {
    if (!cartesian) cartesian = camera.pickEllipsoid(center, scene.globe.ellipsoid);
  } catch (_) {}

  var carto = null;
  try {
    carto = cartesian ? Cesium.Cartographic.fromCartesian(cartesian) : camera.positionCartographic;
  } catch (_) {
    carto = camera.positionCartographic;
  }
  if (!carto && rectangle) {
    carto = Cesium.Rectangle.center(rectangle);
  }
  if (!carto) return null;

  return {
    lon: Cesium.Math.toDegrees(carto.longitude),
    lat: Cesium.Math.toDegrees(carto.latitude),
    height: Math.max(50, camera.positionCartographic ? camera.positionCartographic.height : carto.height || 1000),
    heading: camera.heading || 0,
    pitch: camera.pitch || Cesium.Math.toRadians(-90),
    roll: camera.roll || 0,
    rectangle: rectangle
  };
}

function restoreCameraFocusState(focus, targetMode) {
  if (!viewer || !focus) return;
  var view = focus.rectangle
    ? { destination: Cesium.Rectangle.clone(focus.rectangle) }
    : { destination: Cesium.Cartesian3.fromDegrees(focus.lon, focus.lat, focus.height) };

  if (targetMode === '3D' && !focus.rectangle) {
    view.orientation = {
      heading: focus.heading,
      pitch: Math.min(focus.pitch, -0.35),
      roll: focus.roll
    };
  }
  viewer.camera.setView(view);
  viewer.scene.requestRender();
}

function updateSceneModeLabel(mode) {
  var statEl = document.getElementById('stat-scene-mode');
  if (statEl) statEl.textContent = mode;
}

function setSceneModeInPlace(mode) {
  if (!viewer) return;
  if (mode === '2D' && hasVisible3DOnlyIonAsset()) {
    Toast.info('A visible 3D layer needs 3D mode to stay fixed on the map.', 3500);
    setSceneModeButtonState('3D');
    return;
  }

  var targetSceneMode = mode === '2D' ? Cesium.SceneMode.SCENE2D : Cesium.SceneMode.SCENE3D;
  var focus = getCameraFocusState();

  if (viewer.scene.mode === targetSceneMode) {
    restoreCameraFocusState(focus, mode);
    updateSceneModeLabel(mode);
    return;
  }

  var restored = false;
  var removeMorphListener = null;

  function restoreOnce() {
    if (restored) return;
    restored = true;
    if (removeMorphListener) removeMorphListener();
    restoreCameraFocusState(focus, mode);
    updateSceneModeLabel(mode);
  }

  if (viewer.scene.morphComplete && typeof viewer.scene.morphComplete.addEventListener === 'function') {
    removeMorphListener = viewer.scene.morphComplete.addEventListener(restoreOnce);
  }

  if (mode === '2D') viewer.scene.morphTo2D(0);
  else viewer.scene.morphTo3D(0);

  setTimeout(restoreOnce, 60);
}

function bindSceneModeButtons() {
  var modeButtons = qsa('.scene-btn');
  modeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.dataset.mode;
      setSceneModeButtonState(mode);
      setSceneModeInPlace(mode);
    });
  });
  setSceneModeButtonState('2D');
}

// ─── Navigation Controls ──────────────────────────────────
const ZOOM_MIN_HEIGHT = 80;
const ZOOM_MAX_HEIGHT = 700000;

function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

function getCameraHeight() {
  if (!viewer || !viewer.camera || !viewer.camera.positionCartographic) return 1000;
  return Math.max(1, viewer.camera.positionCartographic.height || 1000);
}

function zoomValueFromHeight(height) {
  var minLog = Math.log(ZOOM_MIN_HEIGHT);
  var maxLog = Math.log(ZOOM_MAX_HEIGHT);
  var clampedHeight = clampNumber(height, ZOOM_MIN_HEIGHT, ZOOM_MAX_HEIGHT);
  return Math.round(100 - ((Math.log(clampedHeight) - minLog) / (maxLog - minLog)) * 100);
}

function heightFromZoomValue(value) {
  var minLog = Math.log(ZOOM_MIN_HEIGHT);
  var maxLog = Math.log(ZOOM_MAX_HEIGHT);
  var pct = clampNumber(Number(value), 0, 100) / 100;
  return Math.exp(maxLog - pct * (maxLog - minLog));
}

function syncZoomSlider(slider) {
  if (!slider) return;
  slider.value = String(zoomValueFromHeight(getCameraHeight()));
}

function zoomToHeight(height) {
  if (!viewer) return;
  var current = getCameraHeight();
  var target = clampNumber(height, ZOOM_MIN_HEIGHT, ZOOM_MAX_HEIGHT);
  var delta = Math.abs(current - target);
  if (delta < 1) return;
  try {
    if (target < current) viewer.camera.zoomIn(delta);
    else viewer.camera.zoomOut(delta);
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('Zoom failed:', e);
  }
}

function zoomCamera(direction) {
  if (!viewer) return;
  var amount = clampNumber(getCameraHeight() * 0.34, 20, 180000);
  try {
    if (direction === 'in') viewer.camera.zoomIn(amount);
    else viewer.camera.zoomOut(amount);
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('Zoom control failed:', e);
  }
}

function panCamera(direction) {
  if (!viewer) return;
  var amount = clampNumber(getCameraHeight() * 0.16, 25, 90000);
  try {
    if (direction === 'up') viewer.camera.moveUp(amount);
    else if (direction === 'down') viewer.camera.moveDown(amount);
    else if (direction === 'left') viewer.camera.moveLeft(amount);
    else if (direction === 'right') viewer.camera.moveRight(amount);
    viewer.scene.requestRender();
  } catch (e) {
    console.warn('Pan control failed:', e);
  }
}

function bindPressAndHold(button, action) {
  if (!button || typeof action !== 'function') return;
  var repeatTimer = null;

  function stopRepeat() {
    if (!repeatTimer) return;
    clearInterval(repeatTimer);
    repeatTimer = null;
  }

  button.addEventListener('pointerdown', function (event) {
    event.preventDefault();
    action();
    stopRepeat();
    repeatTimer = setInterval(action, 90);
    if (button.setPointerCapture && event.pointerId !== undefined) {
      try { button.setPointerCapture(event.pointerId); } catch (_) {}
    }
  });

  button.addEventListener('pointerup', stopRepeat);
  button.addEventListener('pointercancel', stopRepeat);
  button.addEventListener('pointerleave', stopRepeat);
  button.addEventListener('lostpointercapture', stopRepeat);
  button.addEventListener('blur', stopRepeat);

  button.addEventListener('click', function (event) {
    if (event.detail === 0) action();
  });
}

function bindZoomButtons() {
  var zoomIn = document.getElementById('map-zoom-in');
  var zoomOut = document.getElementById('map-zoom-out');
  var zoomSlider = document.getElementById('map-zoom-slider');
  var homeBtn = document.getElementById('map-home');
  var fullBtn = document.getElementById('map-fullscreen');

  bindPressAndHold(zoomIn, function () {
    zoomCamera('in');
    syncZoomSlider(zoomSlider);
  });

  bindPressAndHold(zoomOut, function () {
    zoomCamera('out');
    syncZoomSlider(zoomSlider);
  });

  if (zoomSlider) {
    var zoomSliderActive = false;

    function releaseZoomSlider() {
      zoomSliderActive = false;
      syncZoomSlider(zoomSlider);
    }

    zoomSlider.addEventListener('pointerdown', function () {
      zoomSliderActive = true;
    });
    zoomSlider.addEventListener('pointerup', releaseZoomSlider);
    zoomSlider.addEventListener('pointercancel', releaseZoomSlider);
    zoomSlider.addEventListener('lostpointercapture', releaseZoomSlider);
    zoomSlider.addEventListener('blur', releaseZoomSlider);

    zoomSlider.addEventListener('input', function () {
      zoomToHeight(heightFromZoomValue(zoomSlider.value));
    });
    syncZoomSlider(zoomSlider);
    viewer.scene.postRender.addEventListener(function () {
      if (!zoomSliderActive) syncZoomSlider(zoomSlider);
    });
  }

  document.querySelectorAll('.map-pan-btn[data-pan]').forEach(function (btn) {
    bindPressAndHold(btn, function () {
      panCamera(btn.dataset.pan);
    });
  });

  if (homeBtn) homeBtn.addEventListener('click', function () {
    if (viewer) {
      viewer.camera.flyTo({
        destination: getSeaBreezeHomePosition(),
        duration: 1.2,
        easingFunction: Cesium.EasingFunction.SINE_IN_OUT
      });
    }
  });
  if (fullBtn) fullBtn.addEventListener('click', function () {
    try {
      if (!document.fullscreenElement) {
        var fullscreenTarget = document.getElementById('app-page') || document.documentElement;
        var request = fullscreenTarget.requestFullscreen && fullscreenTarget.requestFullscreen();
        if (request && typeof request.catch === 'function') request.catch(function () {});
      } else if (document.exitFullscreen) {
        var exit = document.exitFullscreen();
        if (exit && typeof exit.catch === 'function') exit.catch(function () {});
      }
    } catch (e) {
      console.warn('Fullscreen failed:', e);
    }
  });
}

// ─── Compass ──────────────────────────────────────────────
// Measurement tools
function formatOneDecimal(value) {
  if (!Number.isFinite(value)) value = 0;
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  });
}

function formatDistanceMeters(value) {
  return formatOneDecimal(value) + ' m';
}

function formatAreaHectares(squareMeters) {
  return formatOneDecimal(squareMeters / 10000) + ' ha';
}

function getMeasurementDrawingPositions() {
  var positions = measurementState.points.slice();
  if (measurementState.hoverPoint) positions.push(measurementState.hoverPoint);
  return positions;
}

function getMeasurementLinePositions() {
  var positions = getMeasurementDrawingPositions();
  if (measurementState.shapeMode === 'area' && positions.length > 2) {
    positions = positions.concat([positions[0]]);
  }
  return positions;
}

function getMeasurementPolygonHierarchy() {
  var positions = getMeasurementDrawingPositions();
  if (measurementState.shapeMode !== 'area' || positions.length < 3) return null;
  return new Cesium.PolygonHierarchy(positions);
}

function getMeasurementPickPosition(screenPosition) {
  if (!viewer || !screenPosition) return null;
  var scene = viewer.scene;
  var ray = viewer.camera.getPickRay(screenPosition);
  var cartesian = ray ? scene.globe.pick(ray, scene) : null;
  if (!cartesian) cartesian = viewer.camera.pickEllipsoid(screenPosition, scene.globe.ellipsoid);
  return cartesian || null;
}

function computeDistanceMeters(positions) {
  if (!positions || positions.length < 2) return 0;
  var total = 0;
  var geodesic = new Cesium.EllipsoidGeodesic();

  for (var i = 1; i < positions.length; i++) {
    var start = Cesium.Cartographic.fromCartesian(positions[i - 1]);
    var end = Cesium.Cartographic.fromCartesian(positions[i]);
    geodesic.setEndPoints(start, end);
    var surfaceDistance = geodesic.surfaceDistance || 0;
    var heightDelta = (end.height || 0) - (start.height || 0);
    total += Math.sqrt(surfaceDistance * surfaceDistance + heightDelta * heightDelta);
  }

  return total;
}

function computeAreaSquareMeters(positions) {
  if (!positions || positions.length < 3) return 0;

  try {
    var transform = Cesium.Transforms.eastNorthUpToFixedFrame(positions[0]);
    var inverse = Cesium.Matrix4.inverse(transform, new Cesium.Matrix4());
    var area = 0;
    var previous = Cesium.Matrix4.multiplyByPoint(
      inverse,
      positions[positions.length - 1],
      new Cesium.Cartesian3()
    );

    for (var i = 0; i < positions.length; i++) {
      var current = Cesium.Matrix4.multiplyByPoint(
        inverse,
        positions[i],
        new Cesium.Cartesian3()
      );
      area += previous.x * current.y - current.x * previous.y;
      previous = current;
    }

    return Math.abs(area) * 0.5;
  } catch (e) {
    console.warn('Area measurement failed:', e);
    return 0;
  }
}

function getMeasurementCentroid(positions) {
  if (!positions || positions.length === 0) return null;
  var longitude = 0;
  var latitude = 0;
  var height = 0;

  positions.forEach(function (position) {
    var carto = Cesium.Cartographic.fromCartesian(position);
    longitude += carto.longitude;
    latitude += carto.latitude;
    height += carto.height || 0;
  });

  var count = positions.length;
  return Cesium.Cartesian3.fromRadians(
    longitude / count,
    latitude / count,
    height / count + 2
  );
}

function getMeasurementLabelPosition(positions, mode) {
  if (!positions || positions.length === 0) return null;
  if (mode === 'area' && positions.length >= 3) return getMeasurementCentroid(positions);
  return positions[positions.length - 1];
}

function setMeasurementButtons() {
  var distanceBtn = document.getElementById('measure-distance');
  var areaBtn = document.getElementById('measure-area');
  var isDistance = measurementState.activeMode === 'distance';
  var isArea = measurementState.activeMode === 'area';

  if (distanceBtn) {
    distanceBtn.classList.toggle('active', isDistance);
    distanceBtn.setAttribute('aria-pressed', isDistance ? 'true' : 'false');
  }
  if (areaBtn) {
    areaBtn.classList.toggle('active', isArea);
    areaBtn.setAttribute('aria-pressed', isArea ? 'true' : 'false');
  }
}

function setMeasurementCursor() {
  var container = document.getElementById('cesium-container');
  if (container) container.classList.toggle('map-measuring', Boolean(measurementState.activeMode));
}

function positionMeasurementReadout(readout) {
  if (!viewer || !readout || !measurementState.screenPosition) return false;
  var rect = viewer.canvas.getBoundingClientRect();
  var x = rect.left + measurementState.screenPosition.x;
  var y = rect.top + measurementState.screenPosition.y;
  readout.style.left = Math.round(x) + 'px';
  readout.style.top = Math.round(y) + 'px';
  return true;
}

function updateMeasurementReadout() {
  var readout = document.getElementById('measure-readout');
  var labelEl = document.getElementById('measure-label');
  var valueEl = document.getElementById('measure-value');
  var mode = measurementState.shapeMode;
  if (!readout || !labelEl || !valueEl || !mode) return;

  var positions = getMeasurementDrawingPositions();
  var text = '0.0 m';

  if (mode === 'area') {
    labelEl.textContent = 'Area';
    text = formatAreaHectares(computeAreaSquareMeters(positions));
  } else {
    labelEl.textContent = 'Distance';
    text = formatDistanceMeters(computeDistanceMeters(positions));
  }

  measurementState.labelText = text;
  measurementState.labelPosition = null;
  valueEl.textContent = text;
  if (positionMeasurementReadout(readout)) show(readout);
}

function scheduleMeasurementUpdate() {
  if (measurementRafId) return;
  measurementRafId = requestAnimationFrame(function () {
    measurementRafId = null;
    updateMeasurementReadout();
    if (viewer) viewer.scene.requestRender();
  });
}

function addMeasurementPoint(cartesian) {
  if (!cartesian) return;
  var last = measurementState.points[measurementState.points.length - 1];
  if (last && Cesium.Cartesian3.distance(last, cartesian) < 0.05) return;

  var point = Cesium.Cartesian3.clone(cartesian);
  measurementState.points.push(point);

  var color = measurementState.shapeMode === 'area'
    ? Cesium.Color.fromCssColorString('#7de8ff')
    : Cesium.Color.fromCssColorString('#ffffff');

  var entity = viewer.entities.add({
    position: point,
    point: {
      pixelSize: 8,
      color: color,
      outlineColor: Cesium.Color.fromCssColorString('#061522'),
      outlineWidth: 2,
      disableDepthTestDistance: Number.POSITIVE_INFINITY
    }
  });
  measurementState.entities.push(entity);
  scheduleMeasurementUpdate();
}

function createMeasurementEntities(mode) {
  var lineColor = Cesium.Color.fromCssColorString(mode === 'area' ? '#7de8ff' : '#ffffff');
  var fillColor = Cesium.Color.fromCssColorString('#1ca6c3').withAlpha(0.24);

  var lineEntity = viewer.entities.add({
    polyline: {
      positions: new Cesium.CallbackProperty(getMeasurementLinePositions, false),
      width: 3,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.16,
        color: lineColor
      }),
      depthFailMaterial: lineColor.withAlpha(0.55)
    }
  });
  measurementState.entities.push(lineEntity);

  if (mode === 'area') {
    var polygonEntity = viewer.entities.add({
      polygon: {
        hierarchy: new Cesium.CallbackProperty(getMeasurementPolygonHierarchy, false),
        material: fillColor,
        perPositionHeight: true
      }
    });
    measurementState.entities.push(polygonEntity);
  }
}

function clearMeasurement() {
  if (viewer) {
    measurementState.entities.forEach(function (entity) {
      viewer.entities.remove(entity);
    });
  }

  measurementState.activeMode = null;
  measurementState.shapeMode = null;
  measurementState.points = [];
  measurementState.hoverPoint = null;
  measurementState.screenPosition = null;
  measurementState.entities = [];
  measurementState.labelText = '';
  measurementState.labelPosition = null;

  var readout = document.getElementById('measure-readout');
  if (readout) {
    hide(readout);
    readout.removeAttribute('style');
  }
  setMeasurementButtons();
  setMeasurementCursor();
  if (viewer) viewer.scene.requestRender();
}

function beginMeasurement(mode) {
  if (!viewer) return;
  if (measurementState.activeMode === mode) {
    clearMeasurement();
    return;
  }

  clearMeasurement();
  measurementState.activeMode = mode;
  measurementState.shapeMode = mode;
  createMeasurementEntities(mode);
  updateMeasurementReadout();
  setMeasurementButtons();
  setMeasurementCursor();
  viewer.scene.requestRender();
}

function finishMeasurement() {
  var mode = measurementState.shapeMode;
  var requiredPoints = mode === 'area' ? 3 : 2;
  if (!mode) return;
  if (measurementState.points.length < requiredPoints) {
    clearMeasurement();
    return;
  }

  measurementState.activeMode = null;
  measurementState.hoverPoint = null;
  setMeasurementButtons();
  setMeasurementCursor();
  updateMeasurementReadout();
  if (viewer) viewer.scene.requestRender();
}

function bindMeasurementTools() {
  if (!viewer) return;
  var distanceBtn = document.getElementById('measure-distance');
  var areaBtn = document.getElementById('measure-area');
  if (!distanceBtn || !areaBtn) return;

  if (measurementHandler) measurementHandler.destroy();
  measurementHandler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);

  distanceBtn.addEventListener('click', function () {
    beginMeasurement('distance');
  });

  areaBtn.addEventListener('click', function () {
    beginMeasurement('area');
  });

  measurementHandler.setInputAction(function (click) {
    if (!measurementState.activeMode) return;
    measurementState.screenPosition = Cesium.Cartesian2.clone(click.position);
    addMeasurementPoint(getMeasurementPickPosition(click.position));
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  measurementHandler.setInputAction(function (movement) {
    if (!measurementState.activeMode) return;
    measurementState.screenPosition = Cesium.Cartesian2.clone(movement.endPosition);
    var cartesian = getMeasurementPickPosition(movement.endPosition);
    measurementState.hoverPoint = cartesian ? Cesium.Cartesian3.clone(cartesian) : null;
    scheduleMeasurementUpdate();
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  measurementHandler.setInputAction(function () {
    if (measurementState.activeMode) finishMeasurement();
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);

  measurementHandler.setInputAction(function () {
    if (measurementState.activeMode) finishMeasurement();
  }, Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);

  viewer.canvas.addEventListener('contextmenu', function (event) {
    if (measurementState.activeMode) event.preventDefault();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && measurementState.activeMode) clearMeasurement();
  });

  try {
    viewer.cesiumWidget.screenSpaceEventHandler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_DOUBLE_CLICK);
  } catch (_) {}
}

function bindCompass() {
  var compass = document.getElementById('map-compass');
  if (!compass || !viewer) return;

  compass.addEventListener('click', function () {
    try {
      viewer.camera.setView({ orientation: { heading: 0, pitch: viewer.camera.pitch, roll: 0 } });
      viewer.scene.requestRender();
    } catch (e) {
      console.warn('Compass reset failed:', e);
    }
  });

  viewer.scene.postRender.addEventListener(function () {
    var heading = Cesium.Math.toDegrees(viewer.camera.heading);
    var rose = compass.querySelector('.compass-rose') || compass.querySelector('svg');
    if (rose) rose.style.transform = 'rotate(' + heading + 'deg)';
  });
}

// ─── Mouse Coordinates ────────────────────────────────────
function formatMeters(value) {
  if (!Number.isFinite(value)) return '-- m';
  return Math.round(value).toLocaleString('en-US') + ' m';
}

function setStatusText(id, value) {
  var el = document.getElementById(id);
  if (el) el.textContent = value;
}

function updateImageryStatus() {
  var label = imageryLayerVisible
    ? getBasemapLabel(activeBasemap)
    : 'Hidden';
  setStatusText('status-imagery', label);
}

function bindMouseCoordinates() {
  if (!viewer) return;
  var latEl = document.getElementById('coord-lat');
  var lonEl = document.getElementById('coord-lon');
  var elevEl = document.getElementById('coord-elev');
  var eyeAltEl = document.getElementById('coord-eye-alt');
  if (!latEl || !lonEl || !elevEl || !eyeAltEl) return;

  function updateEyeAltitude() {
    var height = viewer.camera.positionCartographic && viewer.camera.positionCartographic.height;
    eyeAltEl.textContent = formatMeters(Math.max(0, height || 0));
  }

  function clearGroundReadout() {
    latEl.textContent = '--';
    lonEl.textContent = '--';
    elevEl.textContent = '-- m';
  }

  function updateGroundReadout(screenPosition) {
    if (!screenPosition) return;
    var ray = viewer.camera.getPickRay(screenPosition);
    if (!ray) return;
    var cartesian = viewer.scene.globe.pick(ray, viewer.scene);
    if (!cartesian) {
      clearGroundReadout();
      updateEyeAltitude();
      return;
    }
    var carto = Cesium.Cartographic.fromCartesian(cartesian);
    var lat = Cesium.Math.toDegrees(carto.latitude);
    var lon = Cesium.Math.toDegrees(carto.longitude);
    var elevation = viewer.scene.globe.getHeight(carto);
    if (!Number.isFinite(elevation)) elevation = carto.height;

    latEl.textContent = lat.toFixed(6) + '\u00b0';
    lonEl.textContent = lon.toFixed(6) + '\u00b0';
    elevEl.textContent = formatMeters(elevation);
    updateEyeAltitude();
  }

  var pendingPosition = null;
  var coordinateRaf = null;

  var handler = new Cesium.ScreenSpaceEventHandler(viewer.canvas);
  handler.setInputAction(function (movement) {
    pendingPosition = movement.endPosition;
    if (!coordinateRaf) {
      coordinateRaf = requestAnimationFrame(function () {
        coordinateRaf = null;
        updateGroundReadout(pendingPosition);
      });
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  updateImageryStatus();
  updateEyeAltitude();
  viewer.scene.postRender.addEventListener(updateEyeAltitude);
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
    var nextBasemap = normalizeBasemapName(name);
    if (!getOrCreateBasemapLayer(nextBasemap)) nextBasemap = 'arcgisSatellite';
    activeBasemap = nextBasemap;
    applyBasemapVisibility();
    syncBasemapControls(activeBasemap);
    updateImageryStatus();
    viewer.scene.requestRender();
  },

  setLayerVisible: function (id, visible) {
    if (!viewer) return;
    if (id === 'imagery') {
      imageryLayerVisible = visible;
      applyBasemapVisibility();
      updateImageryStatus();
    } else if (id === 'terrain') {
      setWorldTerrainEnabled(visible);
    } else if (id === 'buildings') {
      setOsmBuildingsVisible(visible);
    } else if (id === 'nightlights') {
      setNightLightsVisible(visible);
    } else if (ION_ASSET_LAYERS[id]) {
      setIonAssetLayerVisible(id, visible);
    }
    viewer.scene.requestRender();
  },

  setLayerOpacity: function (id, alpha) {
    if (!viewer) return;
    if (id === 'imagery') {
      imageryOpacity = alpha;
      Object.keys(basemapLayers).forEach(function (key) {
        if (basemapLayers[key]) basemapLayers[key].alpha = alpha;
      });
    } else if (id === 'buildings') {
      applyBuildingsOpacity(alpha);
    } else if (id === 'nightlights') {
      nightLightsOpacity = alpha;
      if (nightLightsLayer) nightLightsLayer.alpha = alpha;
    }
    viewer.scene.requestRender();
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

  // Never let the loading screen block the map if external imagery is slow.
  setTimeout(hideLoadingScreen, 4000);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCesium);
  } else {
    initCesium();
  }
})();
