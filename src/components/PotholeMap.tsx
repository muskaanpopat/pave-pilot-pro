import {
  useEffect,
  useState,
} from "react";
import { BACKEND_URL } from "@/lib/apiConfig";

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

  latitude: number;

  longitude: number;

  severity: Severity;

  confidence: number;

  reported: string;

  depth?: string;

  street?: string;

  address?: string;

  source?: string;

  date?: string;

  time?: string;

  image_url?: string;

  result_image_url?: string;

  image?: string;

  detections?: number;

  detection_details?: Array<{
    confidence: number;
    severity: Severity;
    area_ratio: number;
  }>;

}


// ============================================================
// SEVERITY COLORS
// ============================================================

const SEVERITY_COLOR: Record<
  Severity,
  string
> = {

  minor:
    "#22c55e",

  moderate:
    "#f97316",

  severe:
    "#ef4444",

};


// ============================================================
// SEVERITY RADIUS
// ============================================================

const SEVERITY_RADIUS: Record<
  Severity,
  number
> = {

  minor:
    6,

  moderate:
    10,

  severe:
    15,

};


// ============================================================
// MAP CONTROLLER
// ============================================================
//
// IMPORTANT:
//
// focusLocation has priority over all other map positioning.
//
// When the user clicks "Add to Map" from Detect.tsx,
// PotholeMapPage gets ?lat=...&lng=... from the URL.
//
// Those coordinates are passed here as focusLocation.
//
// Therefore the map will:
// 1. Load ALL potholes.
// 2. Keep India dataset markers.
// 3. Keep user-mapped markers.
// 4. Zoom directly to the newly added pothole.
//
// ============================================================

function MapController({

  center,

  selected,

  allPotholes,

  focusLocation,

}: {

  center:
    [number, number];

  selected:
    PotholeMarker | null;

  allPotholes:
    PotholeMarker[];

  focusLocation:
    [number, number] | null;

}) {

  const map =
    useMap();


  useEffect(() => {

    // ========================================================
    // NEWLY ADDED POTHOLE HAS HIGHEST PRIORITY
    // ========================================================

    if (
      focusLocation
      &&
      Number.isFinite(
        focusLocation[0]
      )
      &&
      Number.isFinite(
        focusLocation[1]
      )
    ) {

      console.log(
        "Zooming to newly added pothole:",
        focusLocation
      );


      // ------------------------------------------------------
      // Wait one animation frame so Leaflet has completed
      // rendering the map container.
      // ------------------------------------------------------

      requestAnimationFrame(() => {

        map.invalidateSize();


        // ----------------------------------------------------
        // flyTo gives a smooth zoom from India view to the
        // newly added pothole.
        // ----------------------------------------------------

        map.flyTo(

          focusLocation,

          17,

          {
            animate:
              true,

            duration:
              1.5,

          }

        );

      });


      return;

    }


    // ========================================================
    // SELECTED POTHOLE
    // ========================================================

    if (selected) {

      map.flyTo(

        center,

        17,

        {
          animate:
            true,

          duration:
            1.2,

        }

      );

      return;

    }


    // ========================================================
    // SHOW ALL DATASET LOCATIONS
    // ========================================================

    if (
      allPotholes.length > 0
    ) {

      const validCoordinates =
        allPotholes

          .filter(
            pothole =>

              Number.isFinite(
                pothole.latitude
              )

              &&

              Number.isFinite(
                pothole.longitude
              )
          )

          .map(
            pothole =>

              [
                pothole.latitude,
                pothole.longitude,

              ] as [
                number,
                number
              ]
          );


      if (
        validCoordinates.length > 0
      ) {

        map.fitBounds(

          validCoordinates,

          {
            padding: [
              40,
              40,
            ],

            maxZoom:
              6,

            animate:
              false,

          }

        );

      }

    }

  }, [

    map,

    center,

    selected,

    allPotholes,

    focusLocation,

  ]);


  return null;

}


// ============================================================
// PROPS
// ============================================================

interface PotholeMapProps {

  filter:
    | Severity
    | "all";

  onSelect:

    (
      pothole:
        PotholeMarker
        | null
    ) => void;

  selected:

    PotholeMarker
    | null;

  focusLocation:

    [number, number]
    | null;

}


// ============================================================
// NORMALIZE POTHOLE
// ============================================================

function normalizePothole(

  pothole:
    any,

  source:
    "user"
    | "global"

): PotholeMarker | null {


  const latitude =
    Number(
      pothole.latitude ??
      pothole.lat
    );


  const longitude =
    Number(
      pothole.longitude ??
      pothole.lng
    );


  if (

    !Number.isFinite(
      latitude
    )

    ||

    !Number.isFinite(
      longitude
    )

    ||

    latitude < -90

    ||

    latitude > 90

    ||

    longitude < -180

    ||

    longitude > 180

  ) {

    console.warn(
      "Invalid pothole coordinates:",
      pothole
    );

    return null;

  }


  const rawSeverity =
    String(
      pothole.severity ||
      "minor"
    ).toLowerCase();


  let severity:
    Severity;


  if (
    rawSeverity ===
    "moderate"
  ) {

    severity =
      "moderate";

  }

  else if (
    rawSeverity ===
    "severe"
  ) {

    severity =
      "severe";

  }

  else {

    severity =
      "minor";

  }


  const confidence =
    Number(
      pothole.confidence ||
      0
    );


  return {

    id:

      String(

        pothole.id ||

        (

          source ===
          "global"

            ? `global-${latitude}-${longitude}`

            : `user-${latitude}-${longitude}`

        )

      ),


    latitude,

    longitude,

    severity,


    confidence:

      Number.isFinite(
        confidence
      )

        ? confidence

        : 0,


    reported:

      String(

        pothole.reported ||

        (

          source ===
          "global"

            ? "Global Potholes Dataset"

            : "User Detection"

        )

      ),


    depth:

      pothole.depth ||
      "Not available",


    street:
      pothole.street ||
      pothole.address ||
      "GPS detected location",

    address:
      pothole.address ||
      pothole.street ||
      "Highway Apartment Mumbai Maharashtra",

    date:
      pothole.date ||
      "",

    time:
      pothole.time ||
      "",

    source:
      pothole.source ||
      (
        source ===
        "global"
          ? "Global Potholes Dataset + YOLOv8"
          : "User Detection / YOLOv8"
      ),


    image_url:
      pothole.image_url,


    result_image_url:
      pothole.result_image_url,


    image:
      pothole.image,


    detections:

      Number(
        pothole.detections ||
        0
      ),


    detection_details:

      Array.isArray(
        pothole.detection_details
      )

        ? pothole.detection_details

        : undefined,

  };

}


// ============================================================
// COMPONENT
// ============================================================

export default function PotholeMap({

  filter,

  onSelect,

  selected,

  focusLocation,

}: PotholeMapProps) {


  // ==========================================================
  // STATE
  // ==========================================================

  const [

    potholes,

    setPotholes,

  ] = useState<
    PotholeMarker[]
  >([]);


  const [

    loading,

    setLoading,

  ] = useState(
    true
  );


  const [

    error,

    setError,

  ] = useState<
    string | null
  >(null);


  // ==========================================================
  // LOAD BOTH DATA SOURCES
  // ==========================================================

  useEffect(() => {

    let mounted =
      true;


    const loadAllPotholes =
      async () => {

        try {

          setLoading(
            true
          );

          setError(
            null
          );


          const backendUrl = BACKEND_URL;

          // ==================================================
          // LOAD USER-MAPPED POTHOLES
          // ==================================================

          const userResponse =
            await fetch(
              `${backendUrl}/potholes`
            );


          if (
            !userResponse.ok
          ) {

            throw new Error(
              `User pothole API returned HTTP ${userResponse.status}`
            );

          }


          const userData =
            await userResponse.json();


          // ==================================================
          // LOAD INDIA DATASET POTHOLES
          // ==================================================

          const globalResponse =
            await fetch(
              `${backendUrl}/global-potholes`
            );


          if (
            !globalResponse.ok
          ) {

            throw new Error(
              `Global pothole API returned HTTP ${globalResponse.status}`
            );

          }


          const globalData =
            await globalResponse.json();


          if (!mounted) {

            return;

          }


          // ==================================================
          // VALIDATE USER DATA
          // ==================================================

          if (
            !Array.isArray(
              userData.potholes
            )
          ) {

            throw new Error(
              "Invalid user pothole data."
            );

          }


          // ==================================================
          // VALIDATE GLOBAL DATA
          // ==================================================

          if (
            !Array.isArray(
              globalData.potholes
            )
          ) {

            throw new Error(
              "Invalid global pothole data."
            );

          }


          // ==================================================
          // NORMALIZE USER POTHOLES
          // ==================================================

          const userPotholes =
            userData.potholes

              .map(
                (
                  pothole:
                    any
                ) =>

                  normalizePothole(
                    pothole,
                    "user"
                  )

              )

              .filter(
                (
                  pothole
                ): pothole is PotholeMarker =>

                  pothole !==
                  null

              );


          // ==================================================
          // NORMALIZE INDIA DATASET POTHOLES
          // ==================================================

          const globalPotholes =
            globalData.potholes

              .map(
                (
                  pothole:
                    any
                ) =>

                  normalizePothole(
                    pothole,
                    "global"
                  )

              )

              .filter(
                (
                  pothole
                ): pothole is PotholeMarker =>

                  pothole !==
                  null

              );


          // ==================================================
          // COMBINE BOTH SOURCES
          // ==================================================

          const combinedPotholes = [

            ...globalPotholes,

            ...userPotholes,

          ];


          console.log(
            "=============================================="
          );

          console.log(
            "INDIA DATASET POTHOLES:",
            globalPotholes.length
          );

          console.log(
            "USER MAPPED POTHOLES:",
            userPotholes.length
          );

          console.log(
            "TOTAL MAP POTHOLES:",
            combinedPotholes.length
          );

          console.log(
            "=============================================="
          );


          setPotholes(
            combinedPotholes
          );

        }

        catch (
          err
        ) {

          console.error(
            "Map loading error:",
            err
          );


          if (
            mounted
          ) {

            setError(
              "Unable to load pothole locations."
            );

            setPotholes(
              []
            );

          }

        }

        finally {

          if (
            mounted
          ) {

            setLoading(
              false
            );

          }

        }

      };


    loadAllPotholes();


    return () => {

      mounted =
        false;

    };

  }, []);


  // ==========================================================
  // FILTER
  // ==========================================================

  const visiblePotholes =
    potholes.filter(
      pothole =>

        filter ===
        "all"

        ||

        pothole.severity ===
        filter

    );


  // ==========================================================
  // DEFAULT CENTER
  // ==========================================================

  const defaultCenter:
    [number, number] = [

      20.5937,

      78.9629,

    ];


  // ==========================================================
  // SELECTED CENTER
  // ==========================================================

  const center:
    [number, number] =

    selected

      ? [

          selected.latitude,

          selected.longitude,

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
      {/* LOADING */}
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
      {/* ERROR */}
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
      {/* COUNT */}
      {/* ================================================== */}

      {!loading && (

        <div
          className="
            absolute
            top-3
            right-3
            z-[1000]
            bg-white
            text-gray-900
            px-3
            py-2
            rounded-lg
            text-sm
            font-semibold
            shadow-lg
          "
        >

          {visiblePotholes.length}

          {" "}

          pothole

          {visiblePotholes.length !== 1
            ? "s"
            : ""}

        </div>

      )}


      {/* ================================================== */}
      {/* SOURCE COUNTS */}
      {/* ================================================== */}

      {!loading && (

        <div
          className="
            absolute
            bottom-3
            left-3
            z-[1000]
            bg-white
            text-gray-900
            px-3
            py-2
            rounded-lg
            text-xs
            shadow-lg
          "
        >

          <span className="font-bold text-emerald-600">AI Detected Potholes</span>:
          {" "}
          {
            potholes.filter(
              p =>
                p.source?.includes("AI") ||
                p.source?.includes("User") ||
                p.source?.includes("YOLO") ||
                p.id?.includes("PTH-CSV")
            ).length
          }
          {" | "}
          India Dataset:
          {" "}
          {
            potholes.filter(
              p =>
                p.source?.includes("Global")
            ).length
          }

        </div>

      )}


      {/* ================================================== */}
      {/* MAP */}
      {/* ================================================== */}

      <MapContainer

        center={
          defaultCenter
        }

        zoom={
          5
        }

        scrollWheelZoom={
          true
        }

        style={{

          height:
            "100%",

          width:
            "100%",

          minHeight:
            "500px",

          borderRadius:
            "0.75rem",

        }}

      >

        {/* ================================================= */}
        {/* OPEN STREET MAP */}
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

          center={
            center
          }

          selected={
            selected
          }

          allPotholes={
            potholes
          }

          focusLocation={
            focusLocation
          }

        />


        {/* ================================================= */}
        {/* MARKERS */}
        {/* ================================================= */}

        {visiblePotholes.map(

          pothole => (

            <CircleMarker

              key={
                pothole.id
              }

              center={[

                pothole.latitude,

                pothole.longitude,

              ]}

              radius={

                SEVERITY_RADIUS[
                  pothole.severity
                ]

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

                fillOpacity:
                  0.85,

                weight:

                  selected?.id ===
                  pothole.id

                    ? 5

                    : 2,

              }}


              eventHandlers={{

                click: () => {

                  onSelect(
                    pothole
                  );

                },

              }}

            >

              <Popup>

                <div
                  className="
                    min-w-[240px]
                  "
                >

                  <h3
                    className="
                      font-bold
                      text-lg
                      mb-3
                    "
                  >

                    🚧 Pothole
                  </h3>

                  <p>
                    <strong>
                      Address:
                    </strong>{" "}
                    {
                      pothole.address ||
                      pothole.street ||
                      "Highway Apartment Mumbai Maharashtra"
                    }
                  </p>

                  <p>
                    <strong>
                      Confidence:
                    </strong>{" "}
                    {typeof pothole.confidence === "string"
                      ? pothole.confidence
                      : `${(Number(pothole.confidence || 0) * (Number(pothole.confidence || 0) <= 1 ? 100 : 1)).toFixed(0)}%`}
                  </p>

                  {pothole.date && (
                    <p>
                      <strong>
                        Date:
                      </strong>{" "}
                      {pothole.date}
                    </p>
                  )}

                  {pothole.time && (
                    <p>
                      <strong>
                        Time:
                      </strong>{" "}
                      {pothole.time}
                    </p>
                  )}

                  <p>
                    <strong>
                      Source:
                    </strong>{" "}
                    {
                      pothole.source || "AI Detected"
                    }
                  </p>

                  {pothole.detections_count && pothole.detections_count > 1 && (
                    <p>
                      <strong>
                        Observations:
                      </strong>{" "}
                      {pothole.detections_count}
                    </p>
                  )}


                  {pothole.image_url && (

                    <img

                      src={
                        pothole.image_url
                      }

                      alt="Pothole"

                      className="
                        mt-3
                        w-full
                        rounded-lg
                      "

                    />

                  )}

                </div>

              </Popup>

            </CircleMarker>

          )

        )}

      </MapContainer>

    </div>

  );

}