import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Polyline, Marker, Popup, Circle, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import { AlertTriangle, Cpu, MapPin, CheckCircle2 } from 'lucide-react';
import LayerControls from './LayerControls';
import MapLegend from './MapLegend';
import LiveNavHud from './LiveNavHud';
import SegmentModal from './SegmentModal';

function MapController({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, 12, { duration: 1.5 });
    }
  }, [center, map]);
  return null;
}

const createStartPinIcon = () => {
  return L.divIcon({
    className: 'custom-start-pin',
    html: `
      <div style="position: relative; width: 32px; height: 32px; display: flex; items-center; justify-content: center;">
        <div style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background-color: #00D4FF; opacity: 0.35; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="width: 20px; height: 20px; border-radius: 50%; background-color: #00D4FF; border: 3px solid #080B14; box-shadow: 0 0 15px #00D4FF; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; color: #080B14;">📍</div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const createDestPinIcon = () => {
  return L.divIcon({
    className: 'custom-dest-pin',
    html: `
      <div style="position: relative; width: 32px; height: 32px; display: flex; items-center; justify-content: center;">
        <div style="position: absolute; width: 32px; height: 32px; border-radius: 50%; background-color: #FF4D4F; opacity: 0.35; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="width: 20px; height: 20px; border-radius: 50%; background-color: #FF4D4F; border: 3px solid #080B14; box-shadow: 0 0 15px #FF4D4F; display: flex; align-items: center; justify-content: center; font-size: 10px; font-weight: bold; color: #080B14;">📍</div>
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16]
  });
};

const createPotholeIcon = (severity) => {
  const colorMap = {
    minor: '#00FF9C',
    moderate: '#FFA726',
    severe: '#FF4D4F'
  };
  const color = colorMap[severity] || '#FF4D4F';

  return L.divIcon({
    className: 'custom-pothole-marker',
    html: `
      <div style="position: relative; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center;">
        <div style="position: absolute; width: 22px; height: 22px; border-radius: 50%; background-color: ${color}; opacity: 0.35; animation: ping 1.8s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
        <div style="width: 12px; height: 12px; border-radius: 50%; background-color: ${color}; border: 2px solid #080B14; box-shadow: 0 0 10px ${color}; cursor: pointer;"></div>
      </div>
    `,
    iconSize: [22, 22],
    iconAnchor: [11, 11]
  });
};

export default function MapView({
  routeData,
  selectedRouteId,
  setSelectedRouteId,
  potholes,
  heatmapZones,
  onSelectPothole,
  layers,
  setLayers,
  isAnalyzing,
  isLiveNav,
  setIsLiveNav
}) {
  const [selectedSegment, setSelectedSegment] = useState(null);
  const centerCoords = routeData.originCoords || [19.0760, 72.8777];
  const selectedRouteObj = routeData.routes.find(r => r.id === selectedRouteId) || routeData.routes[0];

  return (
    <div className="relative w-full h-[75vh] min-h-[600px] max-h-[820px] overflow-hidden rounded-3xl border border-cyan-500/20 shadow-2xl bg-[#060911]">
      
      {/* LIVE TESLA / WAZE NAVIGATION HUD OVERLAY */}
      {isLiveNav && (
        <LiveNavHud activeRoute={selectedRouteObj} onClose={() => setIsLiveNav(false)} />
      )}

      {/* SCANNING RADAR HUD OVERLAY ANIMATION */}
      {isAnalyzing && (
        <div className="absolute inset-0 z-[1000] pointer-events-none overflow-hidden bg-cyan-950/20 backdrop-blur-[2px]">
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-radar-sweep shadow-[0_0_25px_#00D4FF]"></div>
          
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-cyan-400 flex flex-col items-center gap-2">
            <div className="w-36 h-36 rounded-full border border-cyan-400/40 animate-ping"></div>
            <div className="flex items-center gap-2 bg-slate-900/90 border border-cyan-400/50 px-4 py-2 rounded-xl backdrop-blur-md shadow-[0_0_20px_rgba(0,212,255,0.4)]">
              <Cpu className="w-4 h-4 text-cyan-300 animate-spin" />
              <span className="font-mono text-xs text-cyan-300 font-bold tracking-widest uppercase">
                INFRASCAN AI NEURAL ROAD MATRIX SCANNING...
              </span>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING LAYER CONTROLS */}
      <LayerControls layers={layers} setLayers={setLayers} />

      {/* MAP NAVIGATION LEGEND */}
      <MapLegend />

      {/* LEAFLET INTERACTIVE MUMBAI STREET MAP */}
      <MapContainer
        center={centerCoords}
        zoom={12}
        zoomControl={false}
        className="w-full h-full dark-tiles z-0"
      >
        <MapController center={centerCoords} />

        {/* Real Street Map Tiles with visible street names */}
        <TileLayer
          url={
            layers.satellite
              ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
              : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager_labels_under/{z}/{x}/{y}{r}.png'
          }
          attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; OpenStreetMap &copy; INFRASCAN AI'
        />

        {/* START LOCATION PIN MARKER (BLUE 📍) */}
        {routeData.originCoords && (
          <Marker position={routeData.originCoords} icon={createStartPinIcon()}>
            <Popup>
              <div className="font-mono text-xs p-1 font-bold text-cyan-300">
                📍 Start: {routeData.originName}
              </div>
            </Popup>
          </Marker>
        )}

        {/* DESTINATION LOCATION PIN MARKER (RED 📍) */}
        {routeData.destCoords && (
          <Marker position={routeData.destCoords} icon={createDestPinIcon()}>
            <Popup>
              <div className="font-mono text-xs p-1 font-bold text-rose-400">
                📍 Destination: {routeData.destName}
              </div>
            </Popup>
          </Marker>
        )}

        {/* ROAD HEALTH HEATMAP OVERLAY */}
        {layers.heatmap &&
          heatmapZones.map((zone, idx) => (
            <Circle
              key={`heatmap-${idx}`}
              center={zone.center}
              radius={zone.radius}
              pathOptions={{
                color: zone.color,
                fillColor: zone.color,
                fillOpacity: zone.fillOpacity,
                weight: 1
              }}
            >
              <Tooltip sticky>
                <div className="font-mono text-xs">
                  <strong className="text-white">{zone.status}</strong>
                  <br />
                  Road Health Score: {zone.score}/100
                </div>
              </Tooltip>
            </Circle>
          ))}

        {/* MULTIPLE COLORED ROUTES VISUALIZATION (CLICKABLE SEGMENTS) */}
        {routeData.routes.map((rt) => {
          const isSelected = selectedRouteId === rt.id;
          return (
            <Polyline
              key={rt.id}
              positions={rt.coordinates}
              pathOptions={{
                color: rt.color,
                weight: isSelected ? 9 : 5,
                opacity: isSelected ? 0.95 : 0.45,
                lineCap: 'round',
                lineJoin: 'round',
                dashArray: isSelected ? null : '8, 8'
              }}
              eventHandlers={{
                click: () => {
                  setSelectedRouteId(rt.id);
                  if (rt.segments && rt.segments.length > 0) {
                    setSelectedSegment(rt.segments[0]);
                  }
                }
              }}
            >
              <Tooltip sticky>
                <div className="font-sans text-xs p-1">
                  <strong style={{ color: rt.color }}>{rt.name} ({rt.label})</strong>
                  <div className="text-slate-300 font-mono mt-0.5">
                    Distance: {rt.distance} | ETA: {rt.eta}
                    <br />
                    Health Score: <span className="text-emerald-400 font-bold">{rt.healthScore}%</span>
                    <br />
                    <span className="text-cyan-300 text-[10px]">Click line to inspect road segment ➔</span>
                  </div>
                </div>
              </Tooltip>
            </Polyline>
          );
        })}

        {/* POTHOLE MARKERS */}
        {layers.potholes &&
          potholes.map((pth) => (
            <Marker
              key={pth.id}
              position={pth.coords}
              icon={createPotholeIcon(pth.severity)}
              eventHandlers={{
                click: () => onSelectPothole(pth)
              }}
            >
              <Popup>
                <div className="font-sans p-1 max-w-[210px]">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="flex items-center gap-1 text-rose-400 font-bold uppercase">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      Pothole Alert
                    </span>
                    <span className="font-mono text-[10px] text-amber-300 uppercase">{pth.severity}</span>
                  </div>
                  <div className="text-xs font-semibold text-white truncate">{pth.roadName}</div>
                  <div className="text-[11px] text-slate-300 font-mono mt-1">
                    Depth: <span className="text-rose-400 font-bold">{pth.depthCm} cm</span> | Health: {pth.roadHealthScore}%
                  </div>
                  <button
                    onClick={() => onSelectPothole(pth)}
                    className="mt-2 w-full py-1 text-[11px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 rounded hover:bg-cyan-500/30"
                  >
                    Inspect Telemetry ➔
                  </button>
                </div>
              </Popup>
            </Marker>
          ))}
      </MapContainer>

      {/* ROAD SEGMENT TELEMETRY INSPECTOR MODAL */}
      {selectedSegment && (
        <SegmentModal segment={selectedSegment} onClose={() => setSelectedSegment(null)} />
      )}
    </div>
  );
}
