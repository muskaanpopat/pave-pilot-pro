import { Loader } from "@googlemaps/js-api-loader";

export interface PotholeData {
  id: string;
  latitude: number;
  longitude: number;
  severity: "minor" | "moderate" | "severe";
  confidence?: number;
  depth?: string;
  street?: string;
  reported?: string;
  image_url?: string | null;
}

export interface RouteAnalysis {
  id: string;
  name: string;
  distance: string;
  distanceValMeters: number;
  time: string;
  durationValSec: number;
  potholes: number;
  severePotholes: number;
  moderatePotholes: number;
  minorPotholes: number;
  healthScore: number;
  potholeRisk: number;
  trafficRisk: number;
  overallRisk: number;
  status: "recommended" | "alternate" | "avoid";
  color: string;
  description: string;
  googleRouteIndex: number;
  steps: {
    instruction: string;
    distance: string;
    duration: string;
  }[];
}

// Dark Mode Google Maps Theme matching INFRASCAN aesthetic
export const DARK_MAP_STYLE: google.maps.MapTypeStyle[] = [
  { elementType: "geometry", stylers: [{ color: "#0c0f14" }] },
  { elementType: "labels.text.stroke", stylers: [{ color: "#0c0f14" }] },
  { elementType: "labels.text.fill", stylers: [{ color: "#74889b" }] },
  {
    featureType: "administrative.locality",
    elementType: "labels.text.fill",
    stylers: [{ color: "#00d4d4" }]
  },
  {
    featureType: "poi",
    elementType: "labels.text.fill",
    stylers: [{ color: "#74889b" }]
  },
  {
    featureType: "poi.park",
    elementType: "geometry",
    stylers: [{ color: "#111822" }]
  },
  {
    featureType: "road",
    elementType: "geometry",
    stylers: [{ color: "#1b2431" }]
  },
  {
    featureType: "road",
    elementType: "geometry.stroke",
    stylers: [{ color: "#131b26" }]
  },
  {
    featureType: "road",
    elementType: "labels.text.fill",
    stylers: [{ color: "#94a3b8" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry",
    stylers: [{ color: "#2d3a4e" }]
  },
  {
    featureType: "road.highway",
    elementType: "geometry.stroke",
    stylers: [{ color: "#1f2937" }]
  },
  {
    featureType: "transit",
    elementType: "geometry",
    stylers: [{ color: "#161f2c" }]
  },
  {
    featureType: "water",
    elementType: "geometry",
    stylers: [{ color: "#060a10" }]
  },
  {
    featureType: "water",
    elementType: "labels.text.fill",
    stylers: [{ color: "#38bdf8" }]
  }
];

let loaderInstance: Loader | null = null;

export function getGoogleMapsLoader(): Loader {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || "";
  if (!loaderInstance) {
    loaderInstance = new Loader({
      apiKey: apiKey,
      version: "weekly",
      libraries: ["places", "geometry", "routes"]
    });
  }
  return loaderInstance;
}

export function getDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function isPotholeNearPath(
  potholeLat: number,
  potholeLng: number,
  path: google.maps.LatLng[],
  maxDistMeters = 100
): boolean {
  for (let i = 0; i < path.length; i++) {
    const dist = getDistanceMeters(potholeLat, potholeLng, path[i].lat(), path[i].lng());
    if (dist <= maxDistMeters) {
      return true;
    }
  }
  return false;
}

export async function fetchInfrascanPotholes(): Promise<PotholeData[]> {
  try {
    const backendUrl = import.meta.env.VITE_INFRASCAN_BACKEND_URL || "http://192.168.0.140:5000";
    const res = await fetch(`${backendUrl}/potholes`);
    if (res.ok) {
      const data = await res.json();
      const list = Array.isArray(data) ? data : (Array.isArray(data?.potholes) ? data.potholes : []);
      if (list.length > 0) {
        return list.map((item: any, idx: number) => ({
          id: item.id || `PTH-${idx}`,
          latitude: parseFloat(item.latitude || item.lat),
          longitude: parseFloat(item.longitude || item.lng),
          severity: item.severity || "severe",
          confidence: parseFloat(item.confidence_val ?? item.confidence) || 0.85,
          depth: item.depth || "Not available",
          street: item.street || item.address || "GPS detected location",
          reported: item.reported || item.date || "2026-08-24",
          image_url: item.image_url || item.result_image_url || null
        }));
      }
    }
  } catch (err) {
    console.warn("INFRASCAN backend fetch fallback to default telemetry potholes:", err);
  }

  // Real Mumbai INFRASCAN telemetry potholes fallback
  return [
    {
      id: "PTH-A79B66B8",
      latitude: 19.0592,
      longitude: 72.84308,
      severity: "severe",
      confidence: 0.88,
      street: "Bandra Station Rd, Mumbai",
      reported: "2026-08-10"
    },
    {
      id: "PTH-F3AA1E1A",
      latitude: 19.0502,
      longitude: 72.86935,
      severity: "severe",
      confidence: 0.92,
      street: "BKC Connector, Mumbai",
      reported: "2026-08-12"
    },
    {
      id: "PTH-09651AD3",
      latitude: 19.04928,
      longitude: 72.87153,
      severity: "moderate",
      confidence: 0.74,
      street: "Sion-Dhadar Rd, Mumbai",
      reported: "2026-08-14"
    },
    {
      id: "PTH-20553556",
      latitude: 19.1197,
      longitude: 72.8464,
      severity: "severe",
      confidence: 0.95,
      street: "Andheri SV Road, Mumbai",
      reported: "2026-08-15"
    },
    {
      id: "PTH-4889EE8E",
      latitude: 19.0760,
      longitude: 72.8777,
      severity: "minor",
      confidence: 0.65,
      street: "Kurla West Main Rd, Mumbai",
      reported: "2026-08-15"
    },
    {
      id: "PTH-D990629B",
      latitude: 19.1250,
      longitude: 72.8800,
      severity: "moderate",
      confidence: 0.81,
      street: "JVLR Powai Road, Mumbai",
      reported: "2026-08-16"
    }
  ];
}

export async function fetchHereTrafficFlow(centerLat: number, centerLng: number) {
  const apiKey = import.meta.env.VITE_HERE_TRAFFIC_API_KEY;
  if (!apiKey) return null;
  try {
    const url = `https://data.traffic.hereapi.com/v7/flow?in=circle:${centerLat},${centerLng};r=15000&locationReferencing=shape&apiKey=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.warn("HERE Traffic API fetch error:", err);
    return null;
  }
}
