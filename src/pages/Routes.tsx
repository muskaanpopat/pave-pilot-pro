import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  Navigation,
  AlertTriangle,
  Route as RouteIcon,
  MapPin,
  Zap,
  LocateFixed,
  RefreshCw,
  Search,
  ShieldCheck,
} from "lucide-react";

import {
  MapContainer,
  TileLayer,
  Polyline,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import SeverityBadge from "@/components/SeverityBadge";
import LocationAutocomplete from "@/components/LocationAutocomplete";

// ============================================================
// TYPES
// ============================================================

type Severity =
  | "minor"
  | "moderate"
  | "severe"
  | "none";

type RouteStatus =
  | "recommended"
  | "alternate"
  | "avoid";

export type DataConfidence =
  | "HIGH"
  | "MEDIUM"
  | "LOW"
  | "INSUFFICIENT DATA";

interface Pothole {
  id?: string | number;

  latitude: number;
  longitude: number;

  severity?: Severity;

  confidence?: number;

  depth?: string;

  street?: string;

  reported?: string;

  source?: string;

  image_url?: string | null;

  result_image_url?: string | null;
}

interface SeverityBreakdown {
  minor: number;
  moderate: number;
  severe: number;
}

interface RouteOption {
  id: string;

  name: string;

  distance: string;

  distance_km?: number;

  time: string;

  potholes: number;

  healthScore: number | null;

  roadHealth?: string;

  healthLabel?: string;

  dataConfidence: DataConfidence;

  potholeDensity?: number;

  status: RouteStatus;

  path: [number, number][];

  color: string;

  description: string;

  severityBreakdown: SeverityBreakdown;
}

interface GeocodedLocation {
  displayName: string;

  latitude: number;

  longitude: number;
}

import { BACKEND_URL as API_BASE } from "@/lib/apiConfig";

// ============================================================
// DEFAULT MAP
// ============================================================

const DEFAULT_CENTER: [number, number] = [
  20.5937,
  78.9629,
];

const DEFAULT_ZOOM = 5;

// ============================================================
// HELPERS
// ============================================================

function calculateRoadHealthAndConfidence(
  distanceKm: number | undefined,
  potholesCount: number,
  severityBreakdown: SeverityBreakdown
): {
  healthScore: number | null;
  roadHealth: string;
  healthLabel: string;
  dataConfidence: DataConfidence;
  potholeDensity: number;
} {
  if (!distanceKm || distanceKm <= 0) {
    return {
      healthScore: null,
      roadHealth: "Insufficient Data",
      healthLabel: "INSUFFICIENT DATA",
      dataConfidence: "INSUFFICIENT DATA",
      potholeDensity: 0,
    };
  }

  const density = Number((potholesCount / distanceKm).toFixed(2));

  // Case 3 & Case 4: Zero known potholes -> DO NOT give 100/100 score.
  if (potholesCount === 0) {
    return {
      healthScore: null,
      roadHealth: "Insufficient Data",
      healthLabel: "INSUFFICIENT DATA",
      dataConfidence: "LOW",
      potholeDensity: 0,
    };
  }

  const minor = severityBreakdown?.minor || 0;
  const moderate = severityBreakdown?.moderate || 0;
  const severe = severityBreakdown?.severe || 0;

  const weightedPotholes = minor * 1 + moderate * 2 + severe * 3;

  // 1. Normalized Pothole Density Penalty (0 - 100)
  const densityPenalty = 100.0 * (1.0 - Math.exp(-density / 3.5));

  // 2. Normalized Severity Penalty (0 - 100) based on average severity (1.0 to 3.0)
  const avgSeverity = weightedPotholes / potholesCount;
  const severityPenalty = 100.0 * Math.max(0.0, Math.min(1.0, (avgSeverity - 1.0) / 2.0));

  // 3. Weighted combined penalty and score
  const combinedPenalty = (densityPenalty * 0.60) + (severityPenalty * 0.40);
  const healthScore = Math.max(0, Math.min(100, Math.round(100.0 - combinedPenalty)));

  let healthLabel = "POOR";
  if (healthScore >= 60) {
    healthLabel = "GOOD";
  } else if (healthScore >= 40) {
    healthLabel = "FAIR";
  } else {
    healthLabel = "POOR";
  }

  let dataConfidence: DataConfidence = "LOW";
  if (potholesCount >= 5) {
    dataConfidence = "HIGH";
  } else if (potholesCount >= 2) {
    dataConfidence = "MEDIUM";
  } else {
    dataConfidence = "LOW";
  }

  return {
    healthScore,
    roadHealth: `${healthScore} / 100`,
    healthLabel,
    dataConfidence,
    potholeDensity: density,
  };
}

function severityColor(
  severity?: Severity
) {
  if (severity === "severe") {
    return "#ef4444";
  }

  if (severity === "moderate") {
    return "#f59e0b";
  }

  return "#22c55e";
}

function healthColor(
  score: number | null | undefined
) {
  if (score === null || score === undefined) {
    return "text-muted-foreground";
  }

  if (score >= 60) {
    return "text-emerald-400";
  }

  if (score >= 40) {
    return "text-amber-400";
  }

  return "text-severity-severe";
}

function confidenceBadgeColor(confidence: DataConfidence) {
  if (confidence === "HIGH") {
    return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
  }

  if (confidence === "MEDIUM") {
    return "bg-amber-500/10 text-amber-400 border-amber-500/20";
  }

  if (confidence === "LOW") {
    return "bg-orange-500/10 text-orange-400 border-orange-500/20";
  }

  return "bg-surface-2 text-muted-foreground border-border";
}

function potholeColor(
  count: number
) {
  if (count === 0) {
    return "text-severity-minor";
  }

  if (count <= 4) {
    return "text-severity-minor";
  }

  if (count <= 8) {
    return "text-severity-moderate";
  }

  return "text-severity-severe";
}

function routeColor(
  status: RouteStatus
) {
  if (status === "recommended") {
    return "#22c55e";
  }

  if (status === "alternate") {
    return "#f59e0b";
  }

  return "#ef4444";
}

// ============================================================
// NORMALIZE SEVERITY
// ============================================================

function normalizeSeverity(
  severity: any
): Severity {

  if (
    typeof severity !== "string"
  ) {
    return "minor";
  }

  const value =
    severity
      .toLowerCase()
      .trim();

  if (
    value === "severe" ||
    value === "high"
  ) {
    return "severe";
  }

  if (
    value === "moderate" ||
    value === "medium"
  ) {
    return "moderate";
  }

  if (
    value === "none"
  ) {
    return "none";
  }

  return "minor";
}

// ============================================================
// NORMALIZE POTHOLE
// ============================================================

function normalizePothole(
  pothole: any,
  index: number,
  sourcePrefix: string = "pothole"
): Pothole | null {

  if (
    !pothole ||
    typeof pothole !== "object"
  ) {
    return null;
  }

  const latitude =
    Number(
      pothole.latitude ??
      pothole.lat ??
      pothole.y
    );

  const longitude =
    Number(
      pothole.longitude ??
      pothole.lng ??
      pothole.lon ??
      pothole.long ??
      pothole.x
    );

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude)
  ) {
    console.warn(
      "Invalid pothole coordinates:",
      pothole
    );

    return null;
  }

  const originalId =
    pothole.id ??
    pothole.pothole_id ??
    pothole.detection_id ??
    index;

  return {

    ...pothole,

    // Prefix IDs so that global and user potholes
    // can never collide.
    id:
      `${sourcePrefix}-${String(
        originalId
      )}`,

    latitude,

    longitude,

    severity:
      normalizeSeverity(
        pothole.severity ??
        pothole.severity_level ??
        pothole.classification
      ),

    confidence:
      pothole.confidence !== undefined
        ? Number(
            pothole.confidence
          )
        : undefined,

    source:
      pothole.source ??
      sourcePrefix,

  };
}

// ============================================================
// EXTRACT POTHOLES
// ============================================================

function extractPotholes(
  data: any
): any[] {

  if (
    Array.isArray(data)
  ) {
    return data;
  }

  if (
    data &&
    Array.isArray(
      data.potholes
    )
  ) {
    return data.potholes;
  }

  if (
    data &&
    Array.isArray(
      data.data
    )
  ) {
    return data.data;
  }

  if (
    data &&
    Array.isArray(
      data.results
    )
  ) {
    return data.results;
  }

  return [];
}

// ============================================================
// POTHOLE UNIQUE KEY
// ============================================================

function potholeKey(
  pothole: Pothole
) {

  if (
    pothole.id !== undefined &&
    pothole.id !== null
  ) {
    return `id-${pothole.id}`;
  }

  return [
    pothole.latitude.toFixed(7),
    pothole.longitude.toFixed(7),
    pothole.severity ?? "minor",
    pothole.source ?? "",
  ].join("-");
}

// ============================================================
// ROUTE STATUS
// ============================================================

function getRouteStatus(
  route: any,
  index: number
): RouteStatus {

  if (
    route.status === "recommended" ||
    route.status === "alternate" ||
    route.status === "avoid"
  ) {
    return route.status;
  }

  if (
    index === 0
  ) {
    return "recommended";
  }

  if (
    index === 1
  ) {
    return "alternate";
  }

  return "avoid";
}

// ============================================================
// NORMALIZE ROUTE
// ============================================================

function normalizeRoute(
  route: any,
  index: number
): RouteOption {

  const status =
    getRouteStatus(
      route,
      index
    );

  let path:
    [number, number][] = [];

  // ----------------------------------------------------------
  // PATH
  // ----------------------------------------------------------

  if (
    Array.isArray(
      route.path
    )
  ) {

    path =
      route.path
        .map(
          (
            point: any
          ) => {

            if (
              Array.isArray(
                point
              ) &&
              point.length >= 2
            ) {

              return [
                Number(
                  point[0]
                ),
                Number(
                  point[1]
                ),
              ] as [
                number,
                number
              ];
            }

            if (
              point &&
              point.lat !== undefined &&
              point.lng !== undefined
            ) {

              return [
                Number(
                  point.lat
                ),
                Number(
                  point.lng
                ),
              ] as [
                number,
                number
              ];
            }

            if (
              point &&
              point.latitude !== undefined &&
              point.longitude !== undefined
            ) {

              return [
                Number(
                  point.latitude
                ),
                Number(
                  point.longitude
                ),
              ] as [
                number,
                number
              ];
            }

            return null;
          }
        )
        .filter(
          (
            point:
              | [number, number]
              | null
          ): point is [
            number,
            number
          ] =>
            point !== null &&
            Number.isFinite(
              point[0]
            ) &&
            Number.isFinite(
              point[1]
            )
        );
  }

  // ----------------------------------------------------------
  // COORDINATES
  //
  // Some APIs return [lng, lat].
  // ----------------------------------------------------------

  if (
    path.length === 0 &&
    Array.isArray(
      route.coordinates
    )
  ) {

    path =
      route.coordinates
        .map(
          (
            point: any
          ) => {

            if (
              Array.isArray(
                point
              ) &&
              point.length >= 2
            ) {

              return [
                Number(
                  point[1]
                ),
                Number(
                  point[0]
                ),
              ] as [
                number,
                number
              ];
            }

            return null;
          }
        )
        .filter(
          (
            point:
              | [number, number]
              | null
          ): point is [
            number,
            number
          ] =>
            point !== null &&
            Number.isFinite(
              point[0]
            ) &&
            Number.isFinite(
              point[1]
            )
        );
  }

  // ----------------------------------------------------------
  // POTHOLES
  // ----------------------------------------------------------

  const potholes =
    Number(
      route.potholes ??
      route.pothole_count ??
      route.potholes_count ??
      0
    );

  // ----------------------------------------------------------
  // SEVERITY
  // ----------------------------------------------------------

  const severityBreakdown:
    SeverityBreakdown = {

    minor:
      Number(
        route.severityBreakdown?.minor ??
        route.severity_breakdown?.minor ??
        route.minor ??
        0
      ),

    moderate:
      Number(
        route.severityBreakdown?.moderate ??
        route.severity_breakdown?.moderate ??
        route.moderate ??
        0
      ),

    severe:
      Number(
        route.severityBreakdown?.severe ??
        route.severity_breakdown?.severe ??
        route.severe ??
        0
      ),

  };

  // ----------------------------------------------------------
  // DISTANCE
  // ----------------------------------------------------------

  const distanceValue =
    route.distance_km ??
    route.distance ??
    0;

  let distanceKm = 0;
  let distance =
    "—";

  if (
    typeof distanceValue ===
    "number"
  ) {

    distanceKm = distanceValue;
    distance =
      `${distanceValue.toFixed(
        1
      )} km`;

  } else if (
    typeof distanceValue ===
    "string"
  ) {

    const parsed = parseFloat(distanceValue.replace(/[^0-9.]/g, ""));
    if (Number.isFinite(parsed)) {
      distanceKm = parsed;
    }

    distance =
      distanceValue
        .toLowerCase()
        .includes("km")
        ? distanceValue
        : `${distanceValue} km`;
  }

  // ----------------------------------------------------------
  // TIME
  // ----------------------------------------------------------

  const timeValue =
    route.duration_min ??
    route.time_minutes ??
    route.time ??
    0;

  let time =
    "—";

  if (
    typeof timeValue ===
    "number"
  ) {

    time =
      `${Math.round(
        timeValue
      )} min`;

  } else if (
    typeof timeValue ===
    "string"
  ) {

    time =
      timeValue;
  }

  // ----------------------------------------------------------
  // HEALTH & DATA CONFIDENCE
  // ----------------------------------------------------------

  const healthEval = calculateRoadHealthAndConfidence(
    distanceKm,
    potholes,
    severityBreakdown
  );

  const rawScore =
    route.healthScore ??
    route.health_score ??
    route.road_health_score;

  const healthScore =
    rawScore !== undefined && rawScore !== null
      ? Number(rawScore)
      : healthEval.healthScore;

  const roadHealth =
    route.roadHealth ??
    route.road_health ??
    healthEval.roadHealth;

  let healthLabel =
    route.healthLabel ??
    route.health_label ??
    route.road_health_label ??
    healthEval.healthLabel;

  if (healthScore !== null && healthScore !== undefined && Number.isFinite(healthScore)) {
    if (healthScore >= 60) {
      healthLabel = "GOOD";
    } else if (healthScore >= 40) {
      healthLabel = "FAIR";
    } else {
      healthLabel = "POOR";
    }
  }

  const dataConfidence =
    route.dataConfidence ??
    route.data_confidence ??
    healthEval.dataConfidence;

  const potholeDensity =
    route.potholeDensity ??
    route.pothole_density ??
    healthEval.potholeDensity;

  // ----------------------------------------------------------
  // RETURN
  // ----------------------------------------------------------

  return {

    id:
      String(
        route.id ??
        `R${index + 1}`
      ),

    name:
      route.name ??
      (
        index === 0
          ? "Recommended Route"
          : index === 1
            ? "Alternate Route"
            : "Avoid Route"
      ),

    distance,

    distance_km: distanceKm,

    time,

    potholes,

    healthScore:
      healthScore !== null && Number.isFinite(healthScore)
        ? Math.max(0, Math.min(100, healthScore))
        : null,

    roadHealth,

    healthLabel,

    dataConfidence,

    potholeDensity,

    status,

    path,

    color:
      route.color ??
      routeColor(
        status
      ),

    description:
      route.description ??
      (
        status ===
        "recommended"

          ? `Lowest pothole exposure with ${potholes} known pothole${
              potholes === 1 ? "" : "s"
            } on the route.`

          : status ===
            "alternate"

            ? `Alternative route with ${potholes} known potholes.`

            : `Higher pothole exposure with ${potholes} known potholes.`
      ),

    severityBreakdown,

  };
}

// ============================================================
// STATUS BADGE
// ============================================================

function StatusBadge({
  status,
}: {
  status: RouteStatus;
}) {

  if (
    status ===
    "recommended"
  ) {

    return (

      <span
        className="
          text-xs
          font-semibold
          px-2
          py-0.5
          rounded-full
          bg-severity-minor/10
          text-severity-minor
          border
          border-severity-minor/20
          whitespace-nowrap
        "
      >
        ✓ Recommended
      </span>

    );
  }

  if (
    status ===
    "alternate"
  ) {

    return (

      <span
        className="
          text-xs
          font-semibold
          px-2
          py-0.5
          rounded-full
          bg-severity-moderate/10
          text-severity-moderate
          border
          border-severity-moderate/20
          whitespace-nowrap
        "
      >
        Alternate
      </span>

    );
  }

  return (

    <span
      className="
        text-xs
        font-semibold
        px-2
        py-0.5
        rounded-full
        bg-severity-severe/10
        text-severity-severe
        border
        border-severity-severe/20
        whitespace-nowrap
      "
    >
      ⚠ Avoid
    </span>

  );
}

// ============================================================
// GEOCODING
// ============================================================

async function geocodePlace(
  place: string
): Promise<GeocodedLocation> {

  const query =
    place
      .toLowerCase()
      .includes("india")
      ? place
      : `${place}, India`;

  const url =
    `https://nominatim.openstreetmap.org/search?` +
    new URLSearchParams({

      q: query,

      format: "json",

      limit: "1",

      addressdetails: "1",

    }).toString();

  const response =
    await fetch(
      url,
      {
        headers: {
          Accept:
            "application/json",
        },
      }
    );

  if (
    !response.ok
  ) {

    throw new Error(
      `Unable to find "${place}".`
    );
  }

  const results =
    await response.json();

  if (
    !Array.isArray(
      results
    ) ||
    results.length === 0
  ) {

    throw new Error(
      `Location "${place}" could not be found.`
    );
  }

  const result =
    results[0];

  const latitude =
    Number(
      result.lat
    );

  const longitude =
    Number(
      result.lon
    );

  if (
    !Number.isFinite(
      latitude
    ) ||
    !Number.isFinite(
      longitude
    )
  ) {

    throw new Error(
      `Invalid coordinates returned for "${place}".`
    );
  }

  return {

    displayName:
      result.display_name ??
      place,

    latitude,

    longitude,

  };
}

// ============================================================
// MAP CONTROLLER
//
// IMPORTANT:
//
// Dashboard fits the map to the entire pothole dataset.
// Routes should behave the same way.
//
// When all potholes are loaded:
//     fit map to all potholes.
//
// When a route is generated:
//     keep India-wide pothole visibility.
// ============================================================

function MapController({
  potholes,
  activeRoute,
}: {
  potholes: Pothole[];
  activeRoute: RouteOption | null;
}) {
  const map = useMap();

  useEffect(
    () => {
      // ========================================================
      // ROUTE EXISTS
      //
      // Once a route has been generated/selected, zoom to the
      // complete route instead of fitting the entire pothole
      // dataset. This keeps both origin and destination visible.
      // ========================================================
      if (
        activeRoute &&
        activeRoute.path &&
        activeRoute.path.length >= 2
      ) {
        const routeCoordinates =
          activeRoute.path.filter(
            ([latitude, longitude]) =>
              Number.isFinite(latitude) &&
              Number.isFinite(longitude)
          );

        if (routeCoordinates.length >= 2) {
          map.fitBounds(
            routeCoordinates,
            {
              padding: [60, 60],
              maxZoom: 15,
              animate: true,
              duration: 0.8,
            }
          );

          return;
        }
      }

      // ========================================================
      // NO ROUTE YET
      //
      // Keep the original India-wide pothole view.
      // ========================================================
      if (potholes.length === 0) {
        map.setView(
          DEFAULT_CENTER,
          DEFAULT_ZOOM
        );

        return;
      }

      const coordinates =
        potholes
          .map(
            pothole =>
              [
                pothole.latitude,
                pothole.longitude,
              ] as [number, number]
          )
          .filter(
            point =>
              Number.isFinite(point[0]) &&
              Number.isFinite(point[1])
          );

      if (coordinates.length === 0) {
        map.setView(
          DEFAULT_CENTER,
          DEFAULT_ZOOM
        );

        return;
      }

      map.fitBounds(
        coordinates,
        {
          padding: [40, 40],
          maxZoom: 6,
          animate: false,
        }
      );
    },
    [
      map,
      potholes,
      activeRoute?.id,
    ]
  );

  return null;
}

// ============================================================
// ROUTES PAGE
// ============================================================

export default function Routes() {

  // ==========================================================
  // INPUTS
  // ==========================================================

  const [
    origin,
    setOrigin,
  ] = useState(
    "Dadar Station"
  );

  const [
    destination,
    setDestination,
  ] = useState(
    "Kohinoor Square Dadar"
  );

  // ==========================================================
  // ALL POTHOLES
  // ==========================================================

  const [
    potholes,
    setPotholes,
  ] = useState<Pothole[]>(
    []
  );

  const [
    potholesLoading,
    setPotholesLoading,
  ] = useState(
    true
  );

  // ==========================================================
  // ROUTES
  // ==========================================================

  const [
    routes,
    setRoutes,
  ] = useState<RouteOption[]>(
    []
  );

  const [
    selected,
    setSelected,
  ] = useState<
    string | null
  >(null);

  // ==========================================================
  // STATES
  // ==========================================================

  const [
    loading,
    setLoading,
  ] = useState(
    false
  );

  const [
    error,
    setError,
  ] = useState<
    string | null
  >(null);

  const [
    lastUpdated,
    setLastUpdated,
  ] = useState<
    string | null
  >(null);

  // ==========================================================
  // GEOCODED LOCATIONS
  // ==========================================================

  const [
    originLocation,
    setOriginLocation,
  ] =
    useState<
      GeocodedLocation | null
    >(null);

  const [
    destinationLocation,
    setDestinationLocation,
  ] =
    useState<
      GeocodedLocation | null
    >(null);

  // ==========================================================
  // LOAD ALL POTHOLES
  //
  // THIS IS THE IMPORTANT FIX.
  //
  // Dashboard:
  //
  //     /global-potholes -> 336
  //     /potholes        -> 21
  //
  // Total:
  //
  //     336 + 21 = 357
  //
  // Routes now uses the exact same two sources.
  // ==========================================================

  const loadPotholes =
    async () => {

      try {

        setPotholesLoading(
          true
        );

        setError(
          null
        );

        console.log(
          "=========================================="
        );

        console.log(
          "LOADING COMPLETE POTHOLE DATASET"
        );

        console.log(
          "=========================================="
        );

        // ======================================================
        // LOAD BOTH DATASETS AT THE SAME TIME
        // ======================================================

        const [
          globalResponse,
          userResponse,
        ] =
          await Promise.all([
            fetch(
              `${API_BASE}/global-potholes`,
              {
                cache:
                  "no-store",
              }
            ),

            fetch(
              `${API_BASE}/potholes`,
              {
                cache:
                  "no-store",
              }
            ),
          ]);

        // ======================================================
        // CHECK GLOBAL RESPONSE
        // ======================================================

        if (
          !globalResponse.ok
        ) {

          throw new Error(
            `Global pothole API returned HTTP ${globalResponse.status}.`
          );
        }

        // ======================================================
        // CHECK USER RESPONSE
        // ======================================================

        if (
          !userResponse.ok
        ) {

          throw new Error(
            `User pothole API returned HTTP ${userResponse.status}.`
          );
        }

        // ======================================================
        // PARSE RESPONSES
        // ======================================================

        const globalData =
          await globalResponse.json();

        const userData =
          await userResponse.json();

        // ======================================================
        // DEBUG RAW COUNTS
        // ======================================================

        const rawGlobal =
          extractPotholes(
            globalData
          );

        const rawUser =
          extractPotholes(
            userData
          );

        console.log(
          "Global API raw count:",
          rawGlobal.length
        );

        console.log(
          "User API raw count:",
          rawUser.length
        );

        // ======================================================
        // NORMALIZE GLOBAL POTHOLES
        //
        // DO NOT DEDUP GLOBAL + USER DATASETS.
        //
        // Dashboard displays them as separate sources.
        // Therefore Routes should also display both.
        // ======================================================

        const globalPotholes =
          rawGlobal
            .map(
              (
                pothole,
                index
              ) =>
                normalizePothole(
                  {
                    ...pothole,

                    source:
                      pothole.source ??
                      "Global Potholes Dataset + YOLOv8",
                  },

                  index,

                  "global"
                )
            )
            .filter(
              (
                pothole
              ): pothole is Pothole =>
                pothole !== null
            );

        // ======================================================
        // NORMALIZE USER POTHOLES
        // ======================================================

        const userPotholes =
          rawUser
            .map(
              (
                pothole,
                index
              ) =>
                normalizePothole(
                  {
                    ...pothole,

                    source:
                      pothole.source ??
                      "User Detection / YOLOv8",
                  },

                  index,

                  "user"
                )
            )
            .filter(
              (
                pothole
              ): pothole is Pothole =>
                pothole !== null
            );

        // ======================================================
        // COMBINE
        //
        // 336 + 21 = 357
        // ======================================================

        const combinedPotholes =
          [
            ...globalPotholes,
            ...userPotholes,
          ];

        // ======================================================
        // DEBUG
        // ======================================================

        console.log(
          "=========================================="
        );

        console.log(
          "GLOBAL POTHOLES:",
          globalPotholes.length
        );

        console.log(
          "USER POTHOLES:",
          userPotholes.length
        );

        console.log(
          "TOTAL POTHOLES:",
          combinedPotholes.length
        );

        console.log(
          "=========================================="
        );

        // ======================================================
        // SAVE
        // ======================================================

        setPotholes(
          combinedPotholes
        );

        // ======================================================
        // EXPECTED COUNT
        // ======================================================

        if (
          combinedPotholes.length ===
          357
        ) {

          console.log(
            "SUCCESS: 357 potholes loaded."
          );

        } else {

          console.warn(
            `Expected approximately 357 potholes but received ${combinedPotholes.length}.`
          );

        }

      } catch (
        err
      ) {

        console.error(
          "Complete pothole loading error:",
          err
        );

        setPotholes(
          []
        );

        setError(
          "Unable to load complete pothole map data."
        );

      } finally {

        setPotholesLoading(
          false
        );

      }
    };

  // ==========================================================
  // LOAD POTHOLES ONCE
  // ==========================================================

  useEffect(
    () => {

      loadPotholes();

    },
    []
  );

  // ==========================================================
  // SUGGEST ROUTES
  // ==========================================================

  const suggestRoutes =
    async () => {

      if (
        !origin.trim()
      ) {

        setError(
          "Please enter a starting point."
        );

        return;
      }

      if (
        !destination.trim()
      ) {

        setError(
          "Please enter a destination."
        );

        return;
      }

      setLoading(
        true
      );

      setError(
        null
      );

      try {

        // ====================================================
        // GEOCODE ORIGIN
        // ====================================================

        const originResult =
          originLocation ??
          await geocodePlace(
            origin.trim()
          );

        // ====================================================
        // GEOCODE DESTINATION
        // ====================================================

        const destinationResult =
          destinationLocation ??
          await geocodePlace(
            destination.trim()
          );

        setOriginLocation(
          originResult
        );

        setDestinationLocation(
          destinationResult
        );

        // ====================================================
        // REQUEST BODY
        // ====================================================

        const requestBody = {

          origin:
            origin.trim(),

          destination:
            destination.trim(),

          origin_lat:
            originResult.latitude,

          origin_lng:
            originResult.longitude,

          destination_lat:
            destinationResult.latitude,

          destination_lng:
            destinationResult.longitude,

          origin_latitude:
            originResult.latitude,

          origin_longitude:
            originResult.longitude,

          destination_latitude:
            destinationResult.latitude,

          destination_longitude:
            destinationResult.longitude,

          origin_coordinates: {

            latitude:
              originResult.latitude,

            longitude:
              originResult.longitude,

          },

          destination_coordinates: {

            latitude:
              destinationResult.latitude,

            longitude:
              destinationResult.longitude,

          },

        };

        console.log(
          "Route request:",
          requestBody
        );

        // ====================================================
        // CALL FLASK
        // ====================================================

        const response =
          await fetch(
            `${API_BASE}/suggest-routes`,
            {

              method:
                "POST",

              headers: {

                "Content-Type":
                  "application/json",

              },

              body:
                JSON.stringify(
                  requestBody
                ),

            }
          );

        const data =
          await response.json();

        if (
          !response.ok ||
          !data.success
        ) {

          throw new Error(
            data.error ??
            data.message ??
            "Unable to generate routes."
          );
        }

        // ====================================================
        // NORMALIZE ROUTES
        // ====================================================

        const backendRoutes =
          Array.isArray(
            data.routes
          )
            ? data.routes
            : [];

        let normalizedRoutes =
          backendRoutes
            .map(
              (
                route: any,
                index: number
              ) =>
                normalizeRoute(
                  route,
                  index
                )
            )
            .filter(
              route =>
                route.path.length >=
                2
            );

        if (
          normalizedRoutes.length ===
          0
        ) {

          throw new Error(
            "No valid routes were returned for these locations."
          );
        }

        // ====================================================
        // PRESERVE BACKEND ROUTE RANKING
        //
        // Backend ranks routes by Route Optimization Score
        // (60% distance cost + 40% pothole risk).
        // ====================================================

        const statusOrder: Record<RouteStatus, number> = {
          recommended: 0,
          alternate: 1,
          avoid: 2,
        };

        normalizedRoutes = [...normalizedRoutes].sort(
          (a, b) => (statusOrder[a.status] ?? 99) - (statusOrder[b.status] ?? 99)
        );

        // ====================================================
        // SAVE
        // ====================================================

        setRoutes(
          normalizedRoutes
        );

        // ====================================================
        // SELECT RECOMMENDED ROUTE
        // ====================================================

        setSelected(
          normalizedRoutes[0].id
        );

        // ====================================================
        // TIMESTAMP
        // ====================================================

        setLastUpdated(
          new Date().toLocaleTimeString(
            [],
            {
              hour:
                "numeric",

              minute:
                "2-digit",

              second:
                "2-digit",
            }
          )
        );

      } catch (
        err: any
      ) {

        console.error(
          "Route suggestion error:",
          err
        );

        setRoutes(
          []
        );

        setSelected(
          null
        );

        setError(
          err?.message ??
          "Unable to generate route suggestions."
        );

      } finally {

        setLoading(
          false
        );

      }
    };

  // ==========================================================
  // ACTIVE ROUTE
  // ==========================================================

  const activeRoute =
    routes.find(
      route =>
        route.id ===
        selected
    ) ??
    routes[0] ??
    null;

  // ==========================================================
  // TOTAL POTHOLES
  // ==========================================================

  const totalPotholes =
    potholes.length;

  // ==========================================================
  // ROUTE LEGEND
  // ==========================================================

  const routeLegend =
    useMemo(
      () =>
        routes.map(
          route => ({

            id:
              route.id,

            name:
              route.name,

            color:
              route.color,

            status:
              route.status,

          })
        ),

      [
        routes,
      ]
    );

  // ==========================================================
  // UI
  // ==========================================================

  return (

    <div
      className="
        min-h-screen
        bg-background
        pt-16
      "
    >

      <div
        className="
          container
          py-6
        "
      >

        {/* ==================================================
            HEADER
        ================================================== */}

        <div
          className="
            mb-6
          "
        >

          <h1
            className="
              text-2xl
              font-bold
              text-foreground
              flex
              items-center
              gap-2
            "
          >

            <Navigation
              className="
                w-5
                h-5
                text-primary
              "
            />

            AI Route Suggestions

          </h1>

          <p
            className="
              text-sm
              text-muted-foreground
              mt-1
            "
          >

            Pothole-aware routing using
            the potholes detected and
            mapped by INFRASCAN.

          </p>

        </div>

        {/* ==================================================
            ORIGIN / DESTINATION
        ================================================== */}

        <div
          className="
            rounded-xl
            border
            border-border
            bg-surface-1
            p-4
            mb-5
          "
        >

          <div
            className="
              grid
              lg:grid-cols-[1fr_auto_1fr_auto]
              gap-3
              items-end
            "
          >

            {/* ORIGIN */}

            <div>

              <label
                className="
                  block
                  text-xs
                  text-muted-foreground
                  mb-1.5
                "
              >
                Starting Point
              </label>

              <LocationAutocomplete
                value={origin}
                onChange={(val) => {
                  setOrigin(val);
                  setOriginLocation(null);
                }}
                onSelect={(location) => {
                  setOrigin(location.displayName);
                  setOriginLocation(location);
                }}
                onClear={() => {
                  setOrigin("");
                  setOriginLocation(null);
                }}
                placeholder="Enter starting point"
                icon={<MapPin className="w-4 h-4 text-primary" />}
                onKeyDownEnter={suggestRoutes}
              />

            </div>

            {/* ARROW */}

            <div
              className="
                hidden
                lg:flex
                items-center
                justify-center
                pb-2
              "
            >

              <span
                className="
                  text-xl
                  text-muted-foreground
                "
              >
                →
              </span>

            </div>

            {/* DESTINATION */}

            <div>

              <label
                className="
                  block
                  text-xs
                  text-muted-foreground
                  mb-1.5
                "
              >
                Destination
              </label>

              <LocationAutocomplete
                value={destination}
                onChange={(val) => {
                  setDestination(val);
                  setDestinationLocation(null);
                }}
                onSelect={(location) => {
                  setDestination(location.displayName);
                  setDestinationLocation(location);
                }}
                onClear={() => {
                  setDestination("");
                  setDestinationLocation(null);
                }}
                placeholder="Enter destination"
                icon={<Navigation className="w-4 h-4 text-primary" />}
                onKeyDownEnter={suggestRoutes}
              />

            </div>

            {/* BUTTON */}

            <button
              onClick={
                suggestRoutes
              }

              disabled={
                loading
              }

              className="
                h-10
                px-5
                rounded-lg
                bg-primary
                text-primary-foreground
                font-semibold
                text-sm
                flex
                items-center
                justify-center
                gap-2
                hover:opacity-90
                transition-opacity
                disabled:opacity-60
              "
            >

              {loading ? (

                <>

                  <RefreshCw
                    className="
                      w-4
                      h-4
                      animate-spin
                    "
                  />

                  Finding recommended route...

                </>

              ) : (

                <>

                  <Zap
                    className="
                      w-4
                      h-4
                    "
                  />

                  Suggest Routes

                </>

              )}

            </button>

          </div>

          <div
            className="
              mt-3
              flex
              items-center
              justify-between
              gap-4
            "
          >

            <p
              className="
                text-xs
                text-muted-foreground
              "
            >

              {lastUpdated
                ? `Route analysis updated ${lastUpdated}`
                : "Enter locations and generate a pothole-aware route."}

            </p>

            <p
              className="
                text-xs
                text-muted-foreground
                whitespace-nowrap
              "
            >

              {potholesLoading
                ? "Loading potholes..."
                : `${totalPotholes} potholes currently mapped`}

            </p>

          </div>

        </div>

        {/* ==================================================
            ERROR
        ================================================== */}

        {error && (

          <div
            className="
              mb-5
              rounded-xl
              border
              border-severity-severe/30
              bg-severity-severe/5
              px-4
              py-3
              flex
              items-center
              gap-2
            "
          >

            <AlertTriangle
              className="
                w-4
                h-4
                text-severity-severe
                flex-shrink-0
              "
            />

            <p
              className="
                text-sm
                text-severity-severe
              "
            >
              {error}
            </p>

          </div>

        )}

        {/* ==================================================
            GEOCODED LOCATION INFORMATION
        ================================================== */}

        {(originLocation ||
          destinationLocation) && (

          <div
            className="
              mb-5
              rounded-xl
              border
              border-primary/20
              bg-primary/5
              px-4
              py-3
            "
          >

            <div
              className="
                grid
                md:grid-cols-2
                gap-3
              "
            >

              {originLocation && (

                <div
                  className="
                    flex
                    items-start
                    gap-2
                  "
                >

                  <MapPin
                    className="
                      w-4
                      h-4
                      text-primary
                      mt-0.5
                      flex-shrink-0
                    "
                  />

                  <div
                    className="
                      min-w-0
                    "
                  >

                    <p
                      className="
                        text-xs
                        text-muted-foreground
                      "
                    >
                      Starting point found
                    </p>

                    <p
                      className="
                        text-xs
                        text-foreground
                        truncate
                      "
                    >
                      {
                        originLocation.displayName
                      }
                    </p>

                  </div>

                </div>

              )}

              {destinationLocation && (

                <div
                  className="
                    flex
                    items-start
                    gap-2
                  "
                >

                  <Navigation
                    className="
                      w-4
                      h-4
                      text-primary
                      mt-0.5
                      flex-shrink-0
                    "
                  />

                  <div
                    className="
                      min-w-0
                    "
                  >

                    <p
                      className="
                        text-xs
                        text-muted-foreground
                      "
                    >
                      Destination found
                    </p>

                    <p
                      className="
                        text-xs
                        text-foreground
                        truncate
                      "
                    >
                      {
                        destinationLocation.displayName
                      }
                    </p>

                  </div>

                </div>

              )}

            </div>

          </div>

        )}

        {/* ==================================================
            SUMMARY CARDS
        ================================================== */}

        <div
          className="
            grid
            grid-cols-2
            md:grid-cols-3
            lg:grid-cols-5
            gap-4
            mb-5
          "
        >

          {/* ORIGIN */}

          <div
            className="
              rounded-xl
              border
              border-border
              bg-surface-1
              p-4
              flex
              items-center
              gap-3
            "
          >

            <MapPin
              className="
                w-4
                h-4
                text-primary
                flex-shrink-0
              "
            />

            <div
              className="
                min-w-0
              "
            >

              <p
                className="
                  text-xs
                  text-muted-foreground
                "
              >
                Origin
              </p>

              <p
                className="
                  text-sm
                  font-semibold
                  text-foreground
                  truncate
                "
              >
                {origin || "—"}
              </p>

            </div>

          </div>

          {/* DESTINATION */}

          <div
            className="
              rounded-xl
              border
              border-border
              bg-surface-1
              p-4
              flex
              items-center
              gap-3
            "
          >

            <RouteIcon
              className="
                w-4
                h-4
                text-primary
                flex-shrink-0
              "
            />

            <div
              className="
                min-w-0
              "
            >

              <p
                className="
                  text-xs
                  text-muted-foreground
                "
              >
                Destination
              </p>

              <p
                className="
                  text-sm
                  font-semibold
                  text-foreground
                  truncate
                "
              >
                {
                  destination ||
                  "—"
                }
              </p>

            </div>

          </div>

          {/* POTHOLES */}

          <div
            className="
              rounded-xl
              border
              border-border
              bg-surface-1
              p-4
              flex
              items-center
              gap-3
            "
          >

            <AlertTriangle
              className={`
                w-4
                h-4
                flex-shrink-0
                ${
                  activeRoute
                    ? potholeColor(
                        activeRoute.potholes
                      )
                    : "text-primary"
                }
              `}
            />

            <div>

              <p
                className="
                  text-xs
                  text-muted-foreground
                "
              >
                Potholes on Route
              </p>

              <p
                className={`
                  text-sm
                  font-semibold
                  ${
                    activeRoute
                      ? potholeColor(
                          activeRoute.potholes
                        )
                      : "text-foreground"
                  }
                `}
              >

                {activeRoute
                  ? `${activeRoute.potholes} known pothole${activeRoute.potholes === 1 ? "" : "s"}`
                  : "—"}

              </p>

            </div>

          </div>

          {/* ROAD HEALTH */}

          <div
            className="
              rounded-xl
              border
              border-border
              bg-surface-1
              p-4
              flex
              items-center
              gap-3
            "
          >

            <Zap
              className="
                w-4
                h-4
                text-primary
                flex-shrink-0
              "
            />

            <div>

              <p
                className="
                  text-xs
                  text-muted-foreground
                "
              >
                Road Health
              </p>

              <div className="flex items-center gap-1.5 flex-wrap">

                <p
                  className={`
                    text-sm
                    font-semibold
                    ${
                      activeRoute
                        ? healthColor(
                            activeRoute.healthScore
                          )
                        : "text-foreground"
                    }
                  `}
                >

                  {activeRoute
                    ? (activeRoute.healthScore !== null && activeRoute.healthScore !== undefined
                        ? `${activeRoute.healthScore} / 100`
                        : "INSUFFICIENT DATA")
                    : "—"}

                </p>

                {activeRoute && activeRoute.healthLabel && activeRoute.healthScore !== null && (
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${healthColor(activeRoute.healthScore)} bg-surface-2`}>
                    {activeRoute.healthLabel}
                  </span>
                )}

              </div>

            </div>

          </div>

          {/* DATA CONFIDENCE */}

          <div
            className="
              rounded-xl
              border
              border-border
              bg-surface-1
              p-4
              flex
              items-center
              gap-3
            "
          >

            <ShieldCheck
              className="
                w-4
                h-4
                text-primary
                flex-shrink-0
              "
            />

            <div>

              <p
                className="
                  text-xs
                  text-muted-foreground
                "
              >
                Data Confidence
              </p>

              <p className="text-sm font-semibold text-foreground mt-0.5">

                {activeRoute ? (
                  <span className={`inline-block px-2 py-0.5 text-xs font-mono font-bold rounded-full border ${confidenceBadgeColor(activeRoute.dataConfidence)}`}>
                    {activeRoute.dataConfidence}
                  </span>
                ) : "—"}

              </p>

            </div>

          </div>

        </div>

        {/* ==================================================
            MAIN CONTENT
        ================================================== */}

        <div
          className="
            grid
            lg:grid-cols-3
            gap-5
          "
        >

          {/* =================================================
              ROUTE CARDS
          ================================================= */}

          <div
            className="
              flex
              flex-col
              gap-3
            "
          >

            <div
              className="
                flex
                items-center
                justify-between
              "
            >

              <h2
                className="
                  text-sm
                  font-semibold
                  text-muted-foreground
                  uppercase
                  tracking-wider
                "
              >
                Available Routes
              </h2>

              <span
                className="
                  text-xs
                  text-muted-foreground
                "
              >

                {routes.length}{" "}

                {
                  routes.length ===
                  1
                    ? "option"
                    : "options"
                }

              </span>

            </div>

            {/* NO ROUTES */}

            {routes.length ===
              0 && (

              <div
                className="
                  rounded-xl
                  border
                  border-border
                  bg-surface-1
                  p-5
                "
              >

                <LocateFixed
                  className="
                    w-5
                    h-5
                    text-primary
                    mb-3
                  "
                />

                <p
                  className="
                    text-sm
                    font-medium
                    text-foreground
                  "
                >
                  No routes generated yet
                </p>

                <p
                  className="
                    text-xs
                    text-muted-foreground
                    mt-1
                    leading-relaxed
                  "
                >

                  Enter a starting point
                  and destination, then
                  click Suggest Routes.
                  The route with the
                  fewest known potholes
                  will be recommended.

                </p>

              </div>

            )}

            {/* ROUTES */}

            {routes.map(
              route => (

                <button
                  key={
                    route.id
                  }

                  onClick={() =>
                    setSelected(
                      route.id
                    )
                  }

                  className={`
                    rounded-xl
                    border
                    p-4
                    text-left
                    transition-all
                    duration-200

                    ${
                      selected ===
                      route.id
                        ? "ring-1 ring-primary"
                        : "hover:bg-surface-2"
                    }

                    ${
                      route.status ===
                      "recommended"

                        ? "border-severity-minor/30 bg-severity-minor/5"

                        : route.status ===
                          "alternate"

                          ? "border-severity-moderate/30 bg-severity-moderate/5"

                          : "border-severity-severe/30 bg-severity-severe/5"
                    }
                  `}
                >

                  <div
                    className="
                      flex
                      items-center
                      justify-between
                      gap-2
                      mb-2
                    "
                  >

                    <div
                      className="
                        flex
                        items-center
                        gap-2
                        min-w-0
                      "
                    >

                      <div
                        className="
                          w-3
                          h-3
                          rounded-full
                          flex-shrink-0
                        "
                        style={{
                          backgroundColor:
                            route.color,
                        }}
                      />

                      <span
                        className="
                          font-semibold
                          text-foreground
                          text-sm
                          truncate
                        "
                      >
                        {
                          route.name
                        }
                      </span>

                    </div>

                    <StatusBadge
                      status={
                        route.status
                      }
                    />

                  </div>

                  <div
                    className="
                      grid
                      grid-cols-3
                      gap-2
                      mt-3
                      text-xs
                    "
                  >

                    <div>

                      <p
                        className="
                          text-muted-foreground
                        "
                      >
                        Distance
                      </p>

                      <p
                        className="
                          font-mono
                          text-foreground
                          font-medium
                        "
                      >
                        {
                          route.distance
                        }
                      </p>

                    </div>

                    <div>

                      <p
                        className="
                          text-muted-foreground
                        "
                      >
                        Est. Time
                      </p>

                      <p
                        className="
                          font-mono
                          text-foreground
                          font-medium
                        "
                      >
                        {
                          route.time
                        }
                      </p>

                    </div>

                    <div>

                      <p
                        className="
                          text-muted-foreground
                        "
                      >
                        Potholes
                      </p>

                      <p
                        className={`
                          font-mono
                          font-bold
                          ${potholeColor(
                            route.potholes
                          )}
                        `}
                      >
                        {
                          route.potholes
                        }
                      </p>

                    </div>

                  </div>

                  <div
                    className="
                      mt-3
                    "
                  >

                    <div
                      className="
                        flex
                        justify-between
                        text-xs
                        mb-1
                      "
                    >

                      <span
                        className="
                          text-muted-foreground
                        "
                      >
                        Road Health
                      </span>

                      <span
                        className={`
                          font-mono
                          font-bold
                          ${healthColor(
                            route.healthScore
                          )}
                        `}
                      >
                        {route.healthScore !== null && route.healthScore !== undefined
                          ? `${route.healthScore}/100 ${route.healthLabel ? `(${route.healthLabel})` : ""}`
                          : "INSUFFICIENT DATA"}
                      </span>

                    </div>

                    <div
                      className="
                        h-1.5
                        bg-surface-3
                        rounded-full
                        overflow-hidden
                      "
                    >

                      <div
                        className={`
                          h-full
                          rounded-full

                          ${
                            route.healthScore !== null && route.healthScore !== undefined
                              ? (route.healthScore >= 75
                                  ? "bg-severity-minor"
                                  : route.healthScore >= 60
                                    ? "bg-severity-moderate"
                                    : "bg-severity-severe")
                              : "bg-surface-3"
                          }
                        `}

                        style={{
                          width:
                            route.healthScore !== null && route.healthScore !== undefined
                              ? `${route.healthScore}%`
                              : "0%",
                        }}
                      />

                    </div>

                  </div>

                  <div
                    className="
                      flex
                      items-center
                      justify-between
                      mt-3
                      gap-2
                      text-[10px]
                    "
                  >

                    <div className="flex items-center gap-2">

                      <span
                        className="
                          text-severity-minor
                        "
                      >
                        Minor{" "}
                        {
                          route
                            .severityBreakdown
                            .minor
                        }
                      </span>

                      <span
                        className="
                          text-severity-moderate
                        "
                      >
                        Moderate{" "}
                        {
                          route
                            .severityBreakdown
                            .moderate
                        }
                      </span>

                      <span
                        className="
                          text-severity-severe
                        "
                      >
                        Severe{" "}
                        {
                          route
                            .severityBreakdown
                            .severe
                        }
                      </span>

                    </div>

                    <span
                      className={`
                        font-mono
                        font-bold
                        px-1.5
                        py-0.5
                        rounded-full
                        border
                        ${confidenceBadgeColor(
                          route.dataConfidence
                        )}
                      `}
                    >
                      {route.dataConfidence}
                    </span>

                  </div>

                  <p
                    className="
                      text-xs
                      text-muted-foreground
                      mt-3
                      leading-relaxed
                    "
                  >
                    {
                      route.description
                    }
                  </p>

                  {route.status ===
                    "recommended" && (

                    <div
                      className="
                        mt-3
                        pt-3
                        border-t
                        border-severity-minor/20
                      "
                    >

                      <p
                        className="
                          text-[11px]
                          text-severity-minor
                          font-medium
                        "
                      >
                        ✓ Minimum pothole
                        route selected
                      </p>

                    </div>

                  )}

                </button>

              )
            )}

            {/* =================================================
                AI INTELLIGENCE
            ================================================= */}

            <div
              className="
                rounded-xl
                border
                border-primary/20
                bg-primary/5
                p-4
                text-xs
                text-muted-foreground
              "
            >

              <p
                className="
                  text-primary
                  font-semibold
                  mb-1.5
                  flex
                  items-center
                  gap-1.5
                "
              >

                <Zap
                  className="
                    w-3.5
                    h-3.5
                  "
                />

                AI Route Intelligence

              </p>

              <p
                className="
                  leading-relaxed
                "
              >

                The route suggestion uses
                the complete pothole dataset
                already mapped by INFRASCAN.
                Routes are ranked primarily
                by the number of known
                potholes. The route with the
                minimum pothole count is
                recommended.

              </p>

            </div>

          </div>

          {/* =================================================
              MAP
          ================================================= */}

          <div
            className="
              lg:col-span-2
            "
          >

            <div
              className="
                rounded-xl
                overflow-hidden
                border
                border-border
                relative
              "
              style={{
                height: 520,
              }}
            >

              <MapContainer

                center={
                  DEFAULT_CENTER
                }

                zoom={
                  DEFAULT_ZOOM
                }

                style={{
                  height:
                    "100%",

                  width:
                    "100%",
                }}
              >

                <TileLayer

                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'

                  url="
                    https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
                  "
                />

                {/* ==========================================
                    AUTO FIT ALL POTHOLES
                ========================================== */}

                <MapController
                  potholes={potholes}
                  activeRoute={activeRoute}
                />

                {/* ==========================================
                    ALL ROUTES
                ========================================== */}

                {routes.map(
                  route => (

                    <Polyline

                      key={
                        `route-${route.id}`
                      }

                      positions={
                        route.path
                      }

                      pathOptions={{

                        color:
                          route.color,

                        weight:
                          selected ===
                          route.id
                            ? 6
                            : 3,

                        opacity:
                          selected ===
                          route.id
                            ? 1
                            : 0.30,

                        dashArray:
                          route.status ===
                          "avoid"
                            ? "8 6"
                            : undefined,

                      }}
                    />

                  )
                )}

                {/* ==========================================
                    ALL 357 POTHOLES
                ========================================== */}

                {potholes.map(
                  (
                    pothole,
                    index
                  ) => (

                    <CircleMarker

                      key={
                        `${potholeKey(
                          pothole
                        )}-${index}`
                      }

                      center={[
                        pothole.latitude,
                        pothole.longitude,
                      ]}

                      radius={
                        pothole.severity ===
                        "severe"

                          ? 8

                          : pothole.severity ===
                            "moderate"

                            ? 7

                            : 6
                      }

                      pathOptions={{

                        color:
                          severityColor(
                            pothole.severity
                          ),

                        fillColor:
                          severityColor(
                            pothole.severity
                          ),

                        fillOpacity:
                          0.85,

                        weight:
                          2,

                      }}
                    >

                      <Popup>

                        <div
                          className="
                            text-sm
                          "
                        >

                          <p
                            className="
                              font-semibold
                              mb-1
                            "
                          >
                            Pothole
                          </p>

                          <p>
                            Severity:{" "}
                            <strong>
                              {
                                pothole.severity ??
                                "minor"
                              }
                            </strong>
                          </p>

                          {pothole.confidence !==
                            undefined && (

                            <p>

                              Confidence:{" "}

                              {(
                                Number(
                                  pothole.confidence
                                ) *
                                100
                              ).toFixed(
                                1
                              )}

                              %

                            </p>

                          )}

                          {pothole.street && (

                            <p>

                              Location:{" "}

                              {
                                pothole.street
                              }

                            </p>

                          )}

                          {pothole.depth && (

                            <p>

                              Depth:{" "}

                              {
                                pothole.depth
                              }

                            </p>

                          )}

                          {pothole.source && (

                            <p>

                              Source:{" "}

                              {
                                pothole.source
                              }

                            </p>

                          )}

                          <p>

                            Latitude:{" "}

                            {
                              pothole.latitude.toFixed(
                                6
                              )
                            }

                          </p>

                          <p>

                            Longitude:{" "}

                            {
                              pothole.longitude.toFixed(
                                6
                              )
                            }

                          </p>

                        </div>

                      </Popup>

                    </CircleMarker>

                  )
                )}

                {/* ==========================================
                    ORIGIN MARKER
                ========================================== */}

                {activeRoute &&
                  activeRoute.path.length >
                    0 && (

                  <CircleMarker

                    center={
                      activeRoute.path[0]
                    }

                    radius={
                      9
                    }

                    pathOptions={{

                      color:
                        "hsl(186 100% 44%)",

                      fillColor:
                        "hsl(186 100% 44%)",

                      fillOpacity:
                        0.95,

                      weight:
                        3,

                    }}
                  >

                    <Popup>

                      <div>

                        📍{" "}

                        <strong>
                          Origin
                        </strong>

                        <br />

                        {
                          origin
                        }

                      </div>

                    </Popup>

                  </CircleMarker>

                )}

                {/* ==========================================
                    DESTINATION MARKER
                ========================================== */}

                {activeRoute &&
                  activeRoute.path.length >
                    1 && (

                  <CircleMarker

                    center={
                      activeRoute.path[
                        activeRoute.path.length -
                        1
                      ]
                    }

                    radius={
                      9
                    }

                    pathOptions={{

                      color:
                        "#f97316",

                      fillColor:
                        "#f97316",

                      fillOpacity:
                        0.95,

                      weight:
                        3,

                    }}
                  >

                    <Popup>

                      <div>

                        🏁{" "}

                        <strong>
                          Destination
                        </strong>

                        <br />

                        {
                          destination
                        }

                      </div>

                    </Popup>

                  </CircleMarker>

                )}

              </MapContainer>

              {/* ============================================
                  MAP STATUS
              ============================================ */}

              <div
                className="
                  absolute
                  top-3
                  left-3
                  z-[1000]
                "
              >

                <div
                  className="
                    rounded-lg
                    border
                    border-border
                    bg-background/90
                    backdrop-blur-sm
                    px-3
                    py-2
                  "
                >

                  <div
                    className="
                      flex
                      items-center
                      gap-2
                    "
                  >

                    <div
                      className="
                        w-2
                        h-2
                        rounded-full
                        bg-severity-minor
                      "
                    />

                    <span
                      className="
                        text-xs
                        text-foreground
                      "
                    >

                      {potholesLoading
                        ? "Loading all potholes..."
                        : `${potholes.length} potholes mapped`}

                    </span>

                  </div>

                </div>

              </div>

            </div>

            {/* =================================================
                MAP LEGEND
            ================================================= */}

            <div
              className="
                flex
                flex-wrap
                items-center
                gap-4
                mt-3
                text-xs
                text-muted-foreground
              "
            >

              <div
                className="
                  flex
                  items-center
                  gap-1.5
                "
              >

                <div
                  className="
                    w-2.5
                    h-2.5
                    rounded-full
                    bg-severity-minor
                  "
                />

                <span>
                  Minor pothole
                </span>

              </div>

              <div
                className="
                  flex
                  items-center
                  gap-1.5
                "
              >

                <div
                  className="
                    w-2.5
                    h-2.5
                    rounded-full
                    bg-severity-moderate
                  "
                />

                <span>
                  Moderate pothole
                </span>

              </div>

              <div
                className="
                  flex
                  items-center
                  gap-1.5
                "
              >

                <div
                  className="
                    w-2.5
                    h-2.5
                    rounded-full
                    bg-severity-severe
                  "
                />

                <span>
                  Severe pothole
                </span>

              </div>

              {routeLegend.map(
                route => (

                  <div
                    key={
                      route.id
                    }

                    className="
                      flex
                      items-center
                      gap-1.5
                    "
                  >

                    <div
                      className="
                        w-5
                        h-0.5
                      "
                      style={{

                        backgroundColor:
                          route.color,

                        borderStyle:
                          route.status ===
                          "avoid"
                            ? "dashed"
                            : "solid",

                      }}
                    />

                    <span>
                      {
                        route.name
                      }
                    </span>

                  </div>

                )
              )}

            </div>

          </div>

        </div>

        {/* ==================================================
            ROUTE COMPARISON
        ================================================== */}

        {routes.length >
          0 && (

          <div
            className="
              mt-6
              rounded-xl
              border
              border-border
              bg-surface-1
              overflow-hidden
            "
          >

            <div
              className="
                px-5
                py-4
                border-b
                border-border
              "
            >

              <div
                className="
                  flex
                  items-center
                  justify-between
                "
              >

                <div>

                  <h3
                    className="
                      font-semibold
                      text-foreground
                    "
                  >
                    Route Comparison Matrix
                  </h3>

                  <p
                    className="
                      text-xs
                      text-muted-foreground
                      mt-1
                    "
                  >
                    Routes ranked primarily
                    by pothole count
                  </p>

                </div>

                <div
                  className="
                    flex
                    items-center
                    gap-2
                    text-xs
                    text-severity-minor
                  "
                >

                  <Search
                    className="
                      w-3.5
                      h-3.5
                    "
                  />

                  Lowest potholes first

                </div>

              </div>

            </div>

            <div
              className="
                overflow-x-auto
              "
            >

              <table
                className="
                  w-full
                  text-sm
                "
              >

                <thead>

                  <tr
                    className="
                      border-b
                      border-border
                    "
                  >

                    {[
                      "Route",
                      "Distance",
                      "Est. Time",
                      "Potholes",
                      "Road Health",
                      "Data Confidence",
                      "Severity Breakdown",
                      "Recommendation",
                    ].map(
                      heading => (

                        <th
                          key={
                            heading
                          }

                          className="
                            px-4
                            py-3
                            text-left
                            text-xs
                            font-medium
                            text-muted-foreground
                            uppercase
                            tracking-wider
                            whitespace-nowrap
                          "
                        >

                          {
                            heading
                          }

                        </th>

                      )
                    )}

                  </tr>

                </thead>

                <tbody>

                  {routes.map(
                    route => (

                      <tr
                        key={
                          route.id
                        }

                        className={`
                          border-b
                          border-border/50
                          cursor-pointer

                          ${
                            selected ===
                            route.id
                              ? "bg-surface-2"
                              : "hover:bg-surface-2/50"
                          }
                        `}

                        onClick={() =>
                          setSelected(
                            route.id
                          )
                        }
                      >

                        {/* ROUTE */}

                        <td
                          className="
                            px-4
                            py-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-2
                            "
                          >

                            <div
                              className="
                                w-3
                                h-3
                                rounded-full
                              "
                              style={{
                                backgroundColor:
                                  route.color,
                              }}
                            />

                            <span
                              className="
                                font-medium
                                text-foreground
                              "
                            >
                              {
                                route.name
                              }
                            </span>

                          </div>

                        </td>

                        {/* DISTANCE */}

                        <td
                          className="
                            px-4
                            py-3
                            font-mono
                            text-foreground
                          "
                        >
                          {
                            route.distance
                          }
                        </td>

                        {/* TIME */}

                        <td
                          className="
                            px-4
                            py-3
                            font-mono
                            text-foreground
                          "
                        >
                          {
                            route.time
                          }
                        </td>

                        {/* POTHOLES */}

                        <td
                          className={`
                            px-4
                            py-3
                            font-mono
                            font-bold
                            ${potholeColor(
                              route.potholes
                            )}
                          `}
                        >
                          {
                            route.potholes
                          }
                        </td>

                        {/* HEALTH */}

                        <td
                          className={`
                            px-4
                            py-3
                            font-mono
                            font-bold
                            ${healthColor(
                              route.healthScore
                            )}
                          `}
                        >

                          {route.healthScore !== null && route.healthScore !== undefined
                            ? `${route.healthScore}/100 ${route.healthLabel ? `(${route.healthLabel})` : ""}`
                            : "INSUFFICIENT DATA"}

                        </td>

                        {/* DATA CONFIDENCE */}

                        <td
                          className="
                            px-4
                            py-3
                          "
                        >

                          <span
                            className={`
                              px-2
                              py-0.5
                              text-xs
                              font-mono
                              font-bold
                              rounded-full
                              border
                              ${confidenceBadgeColor(
                                route.dataConfidence
                              )}
                            `}
                          >
                            {
                              route.dataConfidence
                            }
                          </span>

                        </td>

                        {/* SEVERITY */}

                        <td
                          className="
                            px-4
                            py-3
                          "
                        >

                          <div
                            className="
                              flex
                              items-center
                              gap-1.5
                            "
                          >

                            <SeverityBadge
                              severity="minor"
                            />

                            <span
                              className="
                                text-xs
                              "
                            >
                              {
                                route
                                  .severityBreakdown
                                  .minor
                              }
                            </span>

                            <SeverityBadge
                              severity="moderate"
                            />

                            <span
                              className="
                                text-xs
                              "
                            >
                              {
                                route
                                  .severityBreakdown
                                  .moderate
                              }
                            </span>

                            <SeverityBadge
                              severity="severe"
                            />

                            <span
                              className="
                                text-xs
                              "
                            >
                              {
                                route
                                  .severityBreakdown
                                  .severe
                              }
                            </span>

                          </div>

                        </td>

                        {/* STATUS */}

                        <td
                          className="
                            px-4
                            py-3
                          "
                        >

                          <StatusBadge
                            status={
                              route.status
                            }
                          />

                        </td>

                      </tr>

                    )
                  )}

                </tbody>

              </table>

            </div>

          </div>

        )}

      </div>

    </div>

  );
}