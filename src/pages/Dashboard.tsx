import {
  useState,
} from "react";

import PotholeMap, {
  type PotholeMarker,
  type Severity,
} from "./PotholeMap";


// ============================================================
// DASHBOARD
// ============================================================

export default function Dashboard() {

  // ==========================================================
  // FILTER
  // ==========================================================

  const [
    filter,
    setFilter,
  ] = useState<
    Severity | "all"
  >("all");


  // ==========================================================
  // SELECTED POTHOLE
  // ==========================================================

  const [
    selected,
    setSelected,
  ] = useState<
    PotholeMarker | null
  >(null);


  // ==========================================================
  // UI
  // ==========================================================

  return (

    <div
      className="
        min-h-screen
        bg-black
        text-white
        p-6
        pt-24
      "
    >

      {/* ================================================== */}
      {/* HEADER */}
      {/* ================================================== */}

      <div
        className="
          max-w-7xl
          mx-auto
          mb-6
        "
      >

        <h1
          className="
            text-3xl
            font-bold
            text-cyan-400
          "
        >

          INFRASCAN Dashboard

        </h1>


        <p
          className="
            text-gray-400
            mt-2
          "
        >

          AI-powered pothole detection and road health monitoring

        </p>

      </div>


      {/* ================================================== */}
      {/* FILTER BUTTONS */}
      {/* ================================================== */}

      <div
        className="
          max-w-7xl
          mx-auto
          mb-6
          flex
          flex-wrap
          gap-3
        "
      >

        <button

          onClick={() =>
            setFilter("all")
          }

          className={`

            px-4
            py-2
            rounded-lg
            font-semibold
            transition

            ${
              filter === "all"

                ?

              "bg-cyan-600 text-white"

                :

              "bg-gray-800 text-gray-300 hover:bg-gray-700"

            }

          `}
        >

          All

        </button>


        <button

          onClick={() =>
            setFilter("minor")
          }

          className={`

            px-4
            py-2
            rounded-lg
            font-semibold
            transition

            ${
              filter === "minor"

                ?

              "bg-green-600 text-white"

                :

              "bg-gray-800 text-gray-300 hover:bg-gray-700"

            }

          `}
        >

          Minor

        </button>


        <button

          onClick={() =>
            setFilter("moderate")
          }

          className={`

            px-4
            py-2
            rounded-lg
            font-semibold
            transition

            ${
              filter === "moderate"

                ?

              "bg-orange-600 text-white"

                :

              "bg-gray-800 text-gray-300 hover:bg-gray-700"

            }

          `}
        >

          Moderate

        </button>


        <button

          onClick={() =>
            setFilter("severe")
          }

          className={`

            px-4
            py-2
            rounded-lg
            font-semibold
            transition

            ${
              filter === "severe"

                ?

              "bg-red-600 text-white"

                :

              "bg-gray-800 text-gray-300 hover:bg-gray-700"

            }

          `}
        >

          Severe

        </button>

      </div>


      {/* ================================================== */}
      {/* MAP */}
      {/* ================================================== */}

      <div
        className="
          max-w-7xl
          mx-auto
        "
      >

        <div
          className="
            w-full
            h-[600px]
            bg-gray-900
            rounded-xl
            overflow-hidden
            border
            border-gray-800
          "
        >

          <PotholeMap

            filter={
              filter
            }

            selected={
              selected
            }

            onSelect={(
              pothole
            ) => {

              setSelected(
                pothole
              );

            }}

          />

        </div>

      </div>


      {/* ================================================== */}
      {/* SELECTED POTHOLE DETAILS */}
      {/* ================================================== */}

      {selected && (

        <div
          className="
            max-w-7xl
            mx-auto
            mt-6
            bg-gray-900
            border
            border-gray-700
            rounded-xl
            p-5
          "
        >

          <div
            className="
              flex
              justify-between
              items-start
            "
          >

            <div>

              <h2
                className="
                  text-xl
                  font-bold
                  text-cyan-400
                "
              >

                Selected Pothole

              </h2>


              <p
                className="
                  text-gray-400
                  mt-2
                "
              >

                ID: {selected.id}

              </p>

            </div>


            <button

              onClick={() =>
                setSelected(null)
              }

              className="
                text-gray-400
                hover:text-white
                px-3
                py-1
                rounded
                bg-gray-800
              "
            >

              Close

            </button>

          </div>


          <div
            className="
              grid
              grid-cols-1
              md:grid-cols-2
              lg:grid-cols-4
              gap-4
              mt-5
            "
          >

            {/* SEVERITY */}

            <div
              className="
                bg-black
                rounded-lg
                p-4
              "
            >

              <p
                className="
                  text-gray-400
                  text-sm
                "
              >

                Severity

              </p>


              <p
                className="
                  font-bold
                  mt-1
                  uppercase
                "
              >

                {selected.severity}

              </p>

            </div>


            {/* CONFIDENCE */}

            <div
              className="
                bg-black
                rounded-lg
                p-4
              "
            >

              <p
                className="
                  text-gray-400
                  text-sm
                "
              >

                Confidence

              </p>


              <p
                className="
                  font-bold
                  mt-1
                "
              >

                {(
                  selected.confidence * 100
                ).toFixed(1)}

                %

              </p>

            </div>


            {/* LATITUDE */}

            <div
              className="
                bg-black
                rounded-lg
                p-4
              "
            >

              <p
                className="
                  text-gray-400
                  text-sm
                "
              >

                Latitude

              </p>


              <p
                className="
                  font-bold
                  mt-1
                "
              >

                {selected.latitude.toFixed(
                  6
                )}

              </p>

            </div>


            {/* LONGITUDE */}

            <div
              className="
                bg-black
                rounded-lg
                p-4
              "
            >

              <p
                className="
                  text-gray-400
                  text-sm
                "
              >

                Longitude

              </p>


              <p
                className="
                  font-bold
                  mt-1
                "
              >

                {selected.longitude.toFixed(
                  6
                )}

              </p>

            </div>

          </div>

        </div>

      )}

    </div>

  );

}