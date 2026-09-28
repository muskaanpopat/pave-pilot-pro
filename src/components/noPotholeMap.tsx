import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Popup,
  useMap,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

// ============================================================
// TYPES
// ============================================================

export type Severity =
  | "minor"
  | "moderate"
  | "severe";

export interface PotholeMarker {
  id: string;

  lat: number;

  lng: number;

  severity: Severity;

  confidence: number;

  reported: string;

  depth?: string;

  street?: string;
}

// ============================================================
// SEVERITY COLORS
// ============================================================

const SEVERITY_COLOR: Record<Severity, string> = {
  minor: "#22c55e",
  moderate: "#f97316",
  severe: "#ef4444",
};

// ============================================================
// SEVERITY SIZE
// ============================================================

const SEVERITY_RADIUS: Record<Severity, number> = {
  minor: 6,
  moderate: 10,
  severe: 15,
};

// ============================================================
// MAP CONTROLLER
// ============================================================

function MapController({
  center,
}: {
  center: [number, number];
}) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom(), {
      animate: true,
    });
  }, [center, map]);

  return null;
}

// ============================================================
// PROPS
// ============================================================

interface PotholeMapProps {
  filter: Severity | "all";

  onSelect: (
    pothole: PotholeMarker | null
  ) => void;

  selected: PotholeMarker | null;
}

// ============================================================
// COMPONENT
// ============================================================

export default function PotholeMap({
  filter,
  onSelect,
  selected,
}: PotholeMapProps) {
  // ==========================================================
  // STATE
  // ==========================================================

  const [potholes, setPotholes] =
    useState<PotholeMarker[]>([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  // ==========================================================
  // LOAD POTHOLES FROM BACKEND
  // ==========================================================

  useEffect(() => {
    let isMounted = true;

    const loadPotholes = async () => {
      try {
        const backendUrl = import.meta.env.VITE_INFRASCAN_BACKEND_URL || "http://192.168.0.140:5000";
        const response = await fetch(
          `${backendUrl}/potholes`
        );

        if (!response.ok) {
          throw new Error(
            `Backend returned status ${response.status}`
          );
        }

        const data = await response.json();

        console.log(
          "Potholes received from backend:",
          data
        );

        if (!isMounted) {
          return;
        }

        if (
          data.success === true &&
          Array.isArray(data.potholes)
        ) {
          setPotholes(data.potholes);

          setError(null);
        } else {
          throw new Error(
            "Invalid pothole data received from backend."
          );
        }
      } catch (err) {
        console.error(
          "Map loading error:",
          err
        );

        if (!isMounted) {
          return;
        }

        setError(
          "Unable to load pothole locations."
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    // Initial load
    loadPotholes();

    // Refresh every 5 seconds
    const interval = setInterval(
      loadPotholes,
      5000
    );

    return () => {
      isMounted = false;

      clearInterval(interval);
    };
  }, []);

  // ==========================================================
  // FILTER POTHOLES
  // ==========================================================

  const visiblePotholes =
    potholes.filter(
      (pothole) => {
        return (
          filter === "all" ||
          pothole.severity === filter
        );
      }
    );

  // ==========================================================
  // DEFAULT MAP CENTER
  // Mumbai
  // ==========================================================

  const defaultCenter: [
    number,
    number
  ] = [
    19.0760,
    72.8777,
  ];

  // ==========================================================
  // CENTER ON SELECTED POTHOLE
  // ==========================================================

  const center: [
    number,
    number
  ] = selected
    ? [
        selected.lat,
        selected.lng,
      ]
    : defaultCenter;

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div
      className="
        relative
        w-full
        h-full
        min-h-[500px]
      "
    >

      {/* ================================================== */}
      {/* LOADING MESSAGE */}
      {/* ================================================== */}

      {loading && (
        <div
          className="
            absolute
            top-3
            left-3
            z-[1000]
            bg-black
            text-white
            px-3
            py-2
            rounded-lg
            text-sm
            shadow-lg
          "
        >
          Loading pothole locations...
        </div>
      )}

      {/* ================================================== */}
      {/* ERROR MESSAGE */}
      {/* ================================================== */}

      {error && (
        <div
          className="
            absolute
            top-3
            left-3
            z-[1000]
            bg-red-600
            text-white
            px-3
            py-2
            rounded-lg
            text-sm
            shadow-lg
          "
        >
          {error}
        </div>
      )}

      {/* ================================================== */}
      {/* POTHOLE COUNT */}
      {/* ================================================== */}

      {!loading && !error && (
        <div
          className="
            absolute
            top-3
            right-3
            z-[1000]
            bg-white
            text-black
            px-3
            py-2
            rounded-lg
            text-sm
            font-semibold
            shadow-lg
          "
        >
          {visiblePotholes.length} pothole
          {visiblePotholes.length !== 1
            ? "s"
            : ""}{" "}
          shown
        </div>
      )}

      {/* ================================================== */}
      {/* LEAFLET MAP */}
      {/* ================================================== */}

      <MapContainer
        center={defaultCenter}
        zoom={12}
        scrollWheelZoom={true}
        style={{
          height: "100%",
          width: "100%",
          minHeight: "500px",
          borderRadius: "0.75rem",
        }}
      >

        {/* ================================================= */}
        {/* OPENSTREETMAP */}
        {/* ================================================= */}

        <TileLayer
          attribution="
            &copy; OpenStreetMap contributors
          "
          url="
            https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png
          "
        />

        {/* ================================================= */}
        {/* MAP CONTROLLER */}
        {/* ================================================= */}

        <MapController
          center={center}
        />

        {/* ================================================= */}
        {/* POTHOLE MARKERS */}
        {/* ================================================= */}

        {visiblePotholes.map(
          (pothole) => {

            // Safety check
            if (
              typeof pothole.lat !== "number" ||
              typeof pothole.lng !== "number"
            ) {
              console.warn(
                "Invalid pothole coordinates:",
                pothole
              );

              return null;
            }

            return (
              <CircleMarker
                key={pothole.id}
                center={[
                  pothole.lat,
                  pothole.lng,
                ]}
                radius={
                  SEVERITY_RADIUS[
                    pothole.severity
                  ] || 8
                }
                pathOptions={{
                  color:
                    SEVERITY_COLOR[
                      pothole.severity
                    ],

                  fillColor:
                    SEVERITY_COLOR[
                      pothole.severity
                    ],

                  fillOpacity: 0.85,

                  weight:
                    selected?.id ===
                    pothole.id
                      ? 4
                      : 2,
                }}
                eventHandlers={{
                  click: () => {
                    onSelect(pothole);
                  },
                }}
              >
                <Popup>
                  <div
                    className="
                      min-w-[200px]
                    "
                  >

                    {/* ============================== */}
                    {/* TITLE */}
                    {/* ============================== */}

                    <h3
                      className="
                        font-bold
                        text-lg
                        mb-2
                      "
                    >
                      Pothole
                    </h3>

                    {/* ============================== */}
                    {/* SEVERITY */}
                    {/* ============================== */}

                    <p>
                      <strong>
                        Severity:
                      </strong>{" "}
                      <span
                        style={{
                          color:
                            SEVERITY_COLOR[
                              pothole.severity
                            ],
                          fontWeight:
                            "bold",
                        }}
                      >
                        {pothole.severity.toUpperCase()}
                      </span>
                    </p>

                    {/* ============================== */}
                    {/* CONFIDENCE */}
                    {/* ============================== */}

                    <p>
                      <strong>
                        Confidence:
                      </strong>{" "}
                      {(
                        pothole.confidence *
                        100
                      ).toFixed(1)}
                      %
                    </p>

                    {/* ============================== */}
                    {/* LATITUDE */}
                    {/* ============================== */}

                    <p>
                      <strong>
                        Latitude:
                      </strong>{" "}
                      {pothole.lat.toFixed(
                        6
                      )}
                    </p>

                    {/* ============================== */}
                    {/* LONGITUDE */}
                    {/* ============================== */}

                    <p>
                      <strong>
                        Longitude:
                      </strong>{" "}
                      {pothole.lng.toFixed(
                        6
                      )}
                    </p>

                    {/* ============================== */}
                    {/* STREET */}
                    {/* ============================== */}

                    {pothole.street && (
                      <p>
                        <strong>
                          Location:
                        </strong>{" "}
                        {pothole.street}
                      </p>
                    )}

                    {/* ============================== */}
                    {/* REPORTED */}
                    {/* ============================== */}

                    <p>
                      <strong>
                        Reported:
                      </strong>{" "}
                      {pothole.reported}
                    </p>

                  </div>
                </Popup>
              </CircleMarker>
            );
          }
        )}

      </MapContainer>
    </div>
  );
}