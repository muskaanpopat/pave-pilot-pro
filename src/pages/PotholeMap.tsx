import {
  useEffect,
  useState,
} from "react";

import {
  MapPin,
  RefreshCw,
  Camera,
  Layers,
  X,
} from "lucide-react";

import {
  useSearchParams,
} from "react-router-dom";

import PotholeMap, {
  PotholeMarker,
  Severity,
} from "@/components/PotholeMap";


type FilterType =
  | Severity
  | "all";


export default function PotholeMapPage() {

  // ==========================================================
  // URL PARAMETERS
  // ==========================================================

  const [
    searchParams,
    setSearchParams,
  ] = useSearchParams();


  // ==========================================================
  // STATE
  // ==========================================================

  const [
    filter,
    setFilter,
  ] = useState<FilterType>(
    "all"
  );


  const [
    selected,
    setSelected,
  ] = useState<
    PotholeMarker | null
  >(null);


  const [
    refreshKey,
    setRefreshKey,
  ] = useState(0);


  // ==========================================================
  // NEWLY ADDED POTHOLE LOCATION
  // ==========================================================

  const [
    focusLocation,
    setFocusLocation,
  ] = useState<
    [number, number] | null
  >(null);


  // ==========================================================
  // READ NEWLY ADDED POTHOLE FROM URL
  // ==========================================================

  useEffect(() => {

    const id =
      searchParams.get("id");

    const latitude =
      Number(
        searchParams.get("lat")
      );

    const longitude =
      Number(
        searchParams.get("lng")
      );


    // --------------------------------------------------------
    // No newly added pothole
    // --------------------------------------------------------

    if (

      !id

      ||

      !Number.isFinite(
        latitude
      )

      ||

      !Number.isFinite(
        longitude
      )

    ) {

      setFocusLocation(
        null
      );

      return;

    }


    // --------------------------------------------------------
    // Save exact location for map zoom
    // --------------------------------------------------------

    setFocusLocation([
      latitude,
      longitude,
    ]);


    // --------------------------------------------------------
    // Temporary selected marker
    //
    // This is used immediately so the sidebar can show
    // information about the newly mapped pothole even if
    // Flask has not returned the record yet.
    // --------------------------------------------------------

    const temporaryPothole:
      PotholeMarker = {

      id,

      latitude,

      longitude,

      severity:
        "minor",

      confidence:
        0,

      reported:
        "Just added",

      street:
        "GPS detected location",

      source:
        "User Detection / YOLOv8",

    };


    setSelected(
      temporaryPothole
    );


  }, [
    searchParams,
  ]);


  // ==========================================================
  // REFRESH MAP
  // ==========================================================

  const refreshMap = () => {

    setSelected(
      null
    );

    setRefreshKey(
      value =>
        value + 1
    );

  };


  // ==========================================================
  // FILTER BUTTONS
  // ==========================================================

  const filterOptions:
    {
      label: string;
      value: FilterType;
    }[] = [

    {
      label:
        "All",

      value:
        "all",
    },

    {
      label:
        "Severe",

      value:
        "severe",
    },

    {
      label:
        "Moderate",

      value:
        "moderate",
    },

    {
      label:
        "Minor",

      value:
        "minor",
    },

  ];


  // ==========================================================
  // FILTER STYLE
  // ==========================================================

  const filterBtnStyle = (
    value: FilterType
  ) => {

    const base =
      "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all";


    if (
      filter !==
      value
    ) {

      return (
        base +
        " border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
      );

    }


    if (
      value ===
      "severe"
    ) {

      return (
        base +
        " border-red-500/50 bg-red-500/10 text-red-400"
      );

    }


    if (
      value ===
      "moderate"
    ) {

      return (
        base +
        " border-orange-500/50 bg-orange-500/10 text-orange-400"
      );

    }


    if (
      value ===
      "minor"
    ) {

      return (
        base +
        " border-green-500/50 bg-green-500/10 text-green-400"
      );

    }


    return (
      base +
      " border-primary/50 bg-primary/10 text-primary"
    );

  };


  // ==========================================================
  // CLEAR SELECTED
  // ==========================================================

  const clearSelected =
    () => {

      setSelected(
        null
      );

      setFocusLocation(
        null
      );


      const newParams =
        new URLSearchParams(
          searchParams
        );


      newParams.delete(
        "id"
      );

      newParams.delete(
        "lat"
      );

      newParams.delete(
        "lng"
      );


      setSearchParams(
        newParams,
        {
          replace:
            true,
        }
      );

    };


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

        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <div
          className="
            flex
            flex-col
            md:flex-row
            md:items-center
            md:justify-between
            gap-4
            mb-6
          "
        >

          <div>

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

              <MapPin
                className="
                  w-5
                  h-5
                  text-primary
                "
              />

              Pothole Map Dashboard

            </h1>


            <p
              className="
                text-sm
                text-muted-foreground
                mt-1
              "
            >

              India pothole dataset + user-mapped
              YOLOv8 detections

            </p>

          </div>


          <div
            className="
              flex
              items-center
              gap-2
            "
          >

            <div
              className="
                flex
                items-center
                gap-1.5
                px-3
                py-1.5
                rounded-lg
                border
                border-primary/30
                bg-primary/5
                text-xs
                text-primary
                font-mono
              "
            >

              <span
                className="
                  w-1.5
                  h-1.5
                  rounded-full
                  bg-primary
                  animate-pulse
                "
              />

              LIVE MAP

            </div>


            <button

              onClick={
                refreshMap
              }

              className="
                p-2
                rounded-lg
                border
                border-border
                hover:border-primary/40
                text-muted-foreground
                hover:text-primary
                transition-all
              "

              title="Refresh map"

            >

              <RefreshCw
                className="
                  w-4
                  h-4
                "
              />

            </button>

          </div>

        </div>


        {/* ================================================== */}
        {/* FILTER */}
        {/* ================================================== */}

        <div
          className="
            flex
            items-center
            gap-2
            mb-3
            flex-wrap
          "
        >

          <Layers
            className="
              w-4
              h-4
              text-muted-foreground
            "
          />


          <span
            className="
              text-xs
              text-muted-foreground
              mr-1
            "
          >

            Filter:

          </span>


          {filterOptions.map(
            option => (

              <button

                key={
                  option.value
                }

                onClick={() =>
                  setFilter(
                    option.value
                  )
                }

                className={
                  filterBtnStyle(
                    option.value
                  )
                }

              >

                {option.label}

              </button>

            )
          )}

        </div>


        {/* ================================================== */}
        {/* MAIN GRID */}
        {/* ================================================== */}

        <div
          className="
            grid
            lg:grid-cols-3
            gap-4
          "
        >

          {/* ================================================= */}
          {/* MAP */}
          {/* ================================================= */}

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
              "
              style={{
                height:
                  600,
              }}
            >

              <PotholeMap

                key={
                  refreshKey
                }

                filter={
                  filter
                }

                onSelect={
                  setSelected
                }

                selected={
                  selected
                }

                focusLocation={
                  focusLocation
                }

              />

            </div>


            {/* MAP SOURCE */}

            <div
              className="
                flex
                items-center
                gap-4
                mt-3
                text-xs
                text-muted-foreground
              "
            >

              <Camera
                className="
                  w-3.5
                  h-3.5
                "
              />

              <span>
                India Dataset + User YOLOv8 Detection
              </span>

              <span
                className="
                  ml-auto
                "
              >
                Click a marker for details
              </span>

            </div>

          </div>


          {/* ================================================= */}
          {/* SIDEBAR */}
          {/* ================================================= */}

          <div
            className="
              flex
              flex-col
              gap-4
            "
          >

            {/* =============================================== */}
            {/* SELECTED POTHOLE */}
            {/* =============================================== */}

            {selected ? (

              <div
                className="
                  rounded-xl
                  border
                  border-primary/30
                  bg-surface-1
                  p-5
                "
              >

                <div
                  className="
                    flex
                    items-start
                    justify-between
                    mb-4
                  "
                >

                  <div>

                    <p
                      className="
                        font-mono
                        text-xs
                        text-muted-foreground
                      "
                    >

                      {
                        selected.id
                      }

                    </p>


                    <h3
                      className="
                        font-semibold
                        text-foreground
                        mt-0.5
                      "
                    >

                      {
                        selected.street
                      }

                    </h3>

                  </div>


                  <button

                    onClick={
                      clearSelected
                    }

                    className="
                      text-muted-foreground
                      hover:text-foreground
                    "
                  >

                    <X
                      className="
                        w-4
                        h-4
                      "
                    />

                  </button>

                </div>


                {/* SEVERITY */}

                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <span
                    className={`
                      px-2
                      py-1
                      rounded
                      text-xs
                      font-bold
                      ${
                        selected.severity ===
                        "severe"

                          ? "bg-red-500/10 text-red-400"

                          : selected.severity ===
                            "moderate"

                            ? "bg-orange-500/10 text-orange-400"

                            : "bg-green-500/10 text-green-400"
                      }
                    `}
                  >

                    {
                      selected.severity.toUpperCase()
                    }

                  </span>

                </div>


                {/* DETAILS */}

                <div
                  className="
                    mt-4
                    space-y-2.5
                  "
                >

                  <div
                    className="
                      flex
                      justify-between
                      border-b
                      border-border
                      pb-2.5
                    "
                  >

                    <span
                      className="
                        text-muted-foreground
                      "
                    >
                      Confidence
                    </span>

                    <span
                      className="
                        font-mono
                        text-xs
                      "
                    >

                      {(
                        selected.confidence *
                        100
                      ).toFixed(1)}

                      %

                    </span>

                  </div>


                  <div
                    className="
                      flex
                      justify-between
                      border-b
                      border-border
                      pb-2.5
                    "
                  >

                    <span
                      className="
                        text-muted-foreground
                      "
                    >
                      Coordinates
                    </span>

                    <span
                      className="
                        font-mono
                        text-xs
                      "
                    >

                      {
                        selected.latitude.toFixed(
                          6
                        )
                      }

                      {" "}

                      ,

                      {" "}

                      {
                        selected.longitude.toFixed(
                          6
                        )
                      }

                    </span>

                  </div>


                  <div
                    className="
                      flex
                      justify-between
                      border-b
                      border-border
                      pb-2.5
                    "
                  >

                    <span
                      className="
                        text-muted-foreground
                      "
                    >
                      Depth
                    </span>

                    <span
                      className="
                        font-mono
                        text-xs
                      "
                    >

                      {
                        selected.depth ||
                        "Not available"
                      }

                    </span>

                  </div>


                  <div
                    className="
                      flex
                      justify-between
                      border-b
                      border-border
                      pb-2.5
                    "
                  >

                    <span
                      className="
                        text-muted-foreground
                      "
                    >
                      Reported
                    </span>

                    <span
                      className="
                        font-mono
                        text-xs
                      "
                    >

                      {
                        selected.reported
                      }

                    </span>

                  </div>


                  <div
                    className="
                      flex
                      justify-between
                    "
                  >

                    <span
                      className="
                        text-muted-foreground
                      "
                    >
                      Source
                    </span>

                    <span
                      className="
                        font-mono
                        text-xs
                        text-right
                        max-w-[180px]
                      "
                    >

                      {
                        selected.source
                      }

                    </span>

                  </div>

                </div>


                {/* USER IMAGE */}

                {selected.image_url && (

                  <img

                    src={
                      selected.image_url
                    }

                    alt="Mapped pothole"

                    className="
                      mt-4
                      w-full
                      rounded-lg
                      border
                      border-border
                    "

                  />

                )}


                {/* INFORMATION */}

                <div
                  className={`
                    mt-4
                    p-3
                    rounded-lg
                    text-xs
                    border
                    ${
                      selected.severity ===
                      "severe"

                        ? "bg-red-500/10 text-red-400 border-red-500/20"

                        : selected.severity ===
                          "moderate"

                          ? "bg-orange-500/10 text-orange-400 border-orange-500/20"

                          : "bg-green-500/10 text-green-400 border-green-500/20"
                    }
                  `}
                >

                  {selected.severity ===
                    "severe" &&

                    "⚠ Immediate repair required. High risk to vehicle damage."
                  }

                  {selected.severity ===
                    "moderate" &&

                    "Schedule repair and monitor for further deterioration."
                  }

                  {selected.severity ===
                    "minor" &&

                    "Low priority. Continue monitoring road condition."
                  }

                </div>

              </div>

            ) : (

              <div
                className="
                  rounded-xl
                  border
                  border-border
                  bg-surface-1
                  p-5
                  flex
                  flex-col
                  items-center
                  justify-center
                  text-center
                  h-[200px]
                "
              >

                <MapPin
                  className="
                    w-8
                    h-8
                    text-muted-foreground
                    mb-3
                  "
                />

                <p
                  className="
                    text-sm
                    text-muted-foreground
                  "
                >

                  Click a pothole marker
                  <br />
                  to view detailed analysis

                </p>

              </div>

            )}


            {/* ================================================= */}
            {/* INFO CARD */}
            {/* ================================================= */}

            <div
              className="
                rounded-xl
                border
                border-border
                bg-surface-1
                p-4
              "
            >

              <h3
                className="
                  text-sm
                  font-semibold
                  text-foreground
                  mb-3
                "
              >

                Map Data

              </h3>


              <div
                className="
                  space-y-3
                  text-xs
                  text-muted-foreground
                "
              >

                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <span
                    className="
                      w-3
                      h-3
                      rounded-full
                      bg-green-500
                    "
                  />

                  Minor

                </div>


                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <span
                    className="
                      w-3
                      h-3
                      rounded-full
                      bg-orange-500
                    "
                  />

                  Moderate

                </div>


                <div
                  className="
                    flex
                    items-center
                    gap-2
                  "
                >

                  <span
                    className="
                      w-3
                      h-3
                      rounded-full
                      bg-red-500
                    "
                  />

                  Severe

                </div>


                <div
                  className="
                    pt-2
                    border-t
                    border-border
                  "
                >

                  <strong>
                    Global:
                  </strong>

                  {" "}
                  India Potholes Dataset

                  <br />

                  <strong>
                    User:
                  </strong>

                  {" "}
                  YOLOv8 detections added from Detect page

                </div>

              </div>

            </div>

          </div>

        </div>

      </div>

    </div>

  );

}