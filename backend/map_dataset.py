from pathlib import Path
import csv
import json
from datetime import datetime

from ultralytics import YOLO


# ============================================================
# PATHS
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

# ------------------------------------------------------------
# Global Potholes Dataset
# ------------------------------------------------------------

DATASET_DIR = Path(
    r"D:\MNS major project\pave-pilot-pro\mapdataset"
)

CSV_PATH = (
    DATASET_DIR
    / "Global_Potholes_Dataset.csv"
)

IMAGE_DIR = (
    DATASET_DIR
    / "Global_Potholes_Dataset-image"
    / "images"
)

# ------------------------------------------------------------
# Your existing YOLO model
# ------------------------------------------------------------

MODEL_PATH = (
    BASE_DIR
    / "models"
    / "best.pt"
)

# ------------------------------------------------------------
# Output JSON
#
# This is the ONLY dataset-related file that needs to
# remain after the dataset is deleted.
# ------------------------------------------------------------

OUTPUT_JSON = (
    BASE_DIR
    / "india_potholes.json"
)


# ============================================================
# YOLO SETTINGS
# ============================================================

IMAGE_SIZE = 512

CONFIDENCE_THRESHOLD = 0.25

IOU_THRESHOLD = 0.50

DEVICE = "cpu"


# ============================================================
# SEVERITY SETTINGS
# ============================================================

# Relative bounding-box area:
#
# < 3%       -> minor
# 3% - <10%  -> moderate
# >= 10%     -> severe
#
# IMPORTANT:
# This is an approximate visual severity estimate.
# It does NOT measure physical pothole depth.
# ============================================================

MINOR_AREA_THRESHOLD = 0.03

MODERATE_AREA_THRESHOLD = 0.10


# ============================================================
# SEVERITY RANK
# ============================================================

SEVERITY_RANK = {
    "minor": 1,
    "moderate": 2,
    "severe": 3,
}


# ============================================================
# HELPER - FIND CSV COLUMN
# ============================================================

def find_column(fieldnames, possible_names):

    normalized = {
        str(name).strip().lower(): name
        for name in fieldnames
    }

    for possible_name in possible_names:

        key = possible_name.strip().lower()

        if key in normalized:
            return normalized[key]

    return None


# ============================================================
# HELPER - FIND IMAGE
# ============================================================

def find_image(image_name):

    if not image_name:
        return None

    image_name = str(image_name).strip()

    # --------------------------------------------------------
    # Try direct path
    # --------------------------------------------------------

    direct_path = IMAGE_DIR / image_name

    if direct_path.exists():
        return direct_path

    # --------------------------------------------------------
    # Sometimes CSV may contain a full path.
    # Use only filename portion.
    # --------------------------------------------------------

    filename = Path(image_name).name

    direct_path = IMAGE_DIR / filename

    if direct_path.exists():
        return direct_path

    return None


# ============================================================
# HELPER - CALCULATE SEVERITY
# ============================================================

def calculate_severity(
    box_width,
    box_height,
    image_width,
    image_height
):

    image_area = image_width * image_height

    if image_area <= 0:
        return "minor"

    box_area = box_width * box_height

    area_ratio = box_area / image_area

    if area_ratio >= MODERATE_AREA_THRESHOLD:
        return "severe"

    if area_ratio >= MINOR_AREA_THRESHOLD:
        return "moderate"

    return "minor"


# ============================================================
# START
# ============================================================

print()
print("=" * 70)
print("INFRASCAN - GLOBAL POTHOLES DATASET MAPPING")
print("=" * 70)

print()

print("Dataset CSV:")
print(CSV_PATH)

print()

print("Image directory:")
print(IMAGE_DIR)

print()

print("YOLO model:")
print(MODEL_PATH)

print()

print("Output JSON:")
print(OUTPUT_JSON)


# ============================================================
# CHECK FILES AND DIRECTORIES
# ============================================================

if not CSV_PATH.exists():

    raise FileNotFoundError(
        f"\nCSV file not found:\n{CSV_PATH}"
    )


if not IMAGE_DIR.exists():

    raise FileNotFoundError(
        f"\nImage directory not found:\n{IMAGE_DIR}"
    )


if not MODEL_PATH.exists():

    raise FileNotFoundError(
        f"\nYOLO model not found:\n{MODEL_PATH}\n\n"
        "Please make sure best.pt is inside:\n"
        f"{BASE_DIR / 'models'}"
    )


# ============================================================
# LOAD YOLO MODEL
# ============================================================

print()
print("Loading YOLO model...")

model = YOLO(
    str(MODEL_PATH)
)

print("Model loaded successfully.")


# ============================================================
# READ CSV
# ============================================================

print()
print("Reading CSV...")


with open(
    CSV_PATH,
    "r",
    encoding="utf-8-sig",
    newline=""
) as file:

    reader = csv.DictReader(file)

    fieldnames = reader.fieldnames

    if not fieldnames:

        raise ValueError(
            "CSV does not contain column names."
        )


    # ========================================================
    # SHOW CSV COLUMNS
    # ========================================================

    print()
    print("CSV columns:")

    for field in fieldnames:

        print(
            "  -",
            field
        )


    # ========================================================
    # IDENTIFY REQUIRED COLUMNS
    # ========================================================

    latitude_column = find_column(
        fieldnames,
        [
            "latitude",
            "lat"
        ]
    )


    longitude_column = find_column(
        fieldnames,
        [
            "longitude",
            "lon",
            "lng"
        ]
    )


    # --------------------------------------------------------
    # IMPORTANT:
    #
    # Your CSV does NOT contain "country".
    #
    # The screenshot shows that "region" contains values
    # such as:
    #
    # Afghanistan
    # Albania
    # India
    #
    # Therefore we use "region" to identify India.
    # --------------------------------------------------------

    country_column = find_column(
        fieldnames,
        [
            "country",
            "region"
        ]
    )


    image_column = find_column(
        fieldnames,
        [
            "image",
            "image_name",
            "filename",
            "file_name",
            "image_filename"
        ]
    )


    id_column = find_column(
        fieldnames,
        [
            "id",
            "image_id"
        ]
    )


    # ========================================================
    # CHECK REQUIRED COLUMNS
    # ========================================================

    missing = []


    if latitude_column is None:

        missing.append(
            "latitude"
        )


    if longitude_column is None:

        missing.append(
            "longitude"
        )


    if country_column is None:

        missing.append(
            "country/region"
        )


    if image_column is None:

        missing.append(
            "filename/image"
        )


    if missing:

        raise ValueError(
            "\nCould not identify these required CSV columns:\n"
            +
            "\n".join(
                f"  - {column}"
                for column in missing
            )
            +
            "\n\nPlease check the CSV column names."
        )


    # ========================================================
    # DISPLAY DETECTED COLUMNS
    # ========================================================

    print()

    print(
        "Detected CSV columns:"
    )

    print(
        "  Latitude :",
        latitude_column
    )

    print(
        "  Longitude:",
        longitude_column
    )

    print(
        "  Country  :",
        country_column
    )

    print(
        "  Image    :",
        image_column
    )

    print(
        "  ID       :",
        id_column
    )


    # ========================================================
    # PROCESS DATASET
    # ========================================================

    potholes = []


    total_india_images = 0

    processed_images = 0

    detected_images = 0

    no_detection_images = 0

    missing_images = 0

    invalid_gps = 0

    detection_errors = 0


    # ========================================================
    # START PROCESSING
    # ========================================================

    print()

    print("=" * 70)

    print(
        "PROCESSING INDIA IMAGES"
    )

    print("=" * 70)


    # ========================================================
    # LOOP THROUGH CSV
    # ========================================================

    for row_number, row in enumerate(
        reader,
        start=2
    ):

        # ----------------------------------------------------
        # COUNTRY / REGION
        # ----------------------------------------------------

        country = str(
            row.get(
                country_column,
                ""
            )
        ).strip()


        # ----------------------------------------------------
        # ONLY PROCESS INDIA
        # ----------------------------------------------------

        if country.lower() != "india":

            continue


        total_india_images += 1


        # ----------------------------------------------------
        # GPS
        # ----------------------------------------------------

        try:

            latitude = float(
                row.get(
                    latitude_column,
                    ""
                )
            )

            longitude = float(
                row.get(
                    longitude_column,
                    ""
                )
            )

        except (
            ValueError,
            TypeError
        ):

            invalid_gps += 1

            print(
                f"[{total_india_images}] "
                "Invalid GPS - skipped"
            )

            continue


        # ----------------------------------------------------
        # VALIDATE GPS RANGE
        # ----------------------------------------------------

        if not (
            -90 <= latitude <= 90
            and
            -180 <= longitude <= 180
        ):

            invalid_gps += 1

            print(
                f"[{total_india_images}] "
                "Invalid GPS - skipped"
            )

            continue


        # ----------------------------------------------------
        # IMAGE NAME
        # ----------------------------------------------------

        image_name = str(
            row.get(
                image_column,
                ""
            )
        ).strip()


        # ----------------------------------------------------
        # FIND IMAGE
        # ----------------------------------------------------

        image_path = find_image(
            image_name
        )


        if image_path is None:

            missing_images += 1

            print(
                f"[{total_india_images}] "
                f"Image not found: {image_name}"
            )

            continue


        processed_images += 1


        # ====================================================
        # YOLO DETECTION
        # ====================================================

        try:

            results = model.predict(

                source=str(
                    image_path
                ),

                conf=CONFIDENCE_THRESHOLD,

                iou=IOU_THRESHOLD,

                imgsz=IMAGE_SIZE,

                device=DEVICE,

                verbose=False
            )


            result = results[0]


        except Exception as error:

            detection_errors += 1

            print()

            print(
                f"ERROR processing: "
                f"{image_name}"
            )

            print(
                "Error:",
                error
            )

            print()

            continue


        # ====================================================
        # NO DETECTIONS
        # ====================================================

        if (
            result.boxes is None
            or
            len(result.boxes) == 0
        ):

            no_detection_images += 1

            print(
                f"[{processed_images}] "
                f"No pothole: "
                f"{image_name}"
            )

            continue


        # ====================================================
        # POTHOLE DETECTED
        # ====================================================

        detected_images += 1


        detections = []


        # ----------------------------------------------------
        # IMAGE DIMENSIONS
        # ----------------------------------------------------

        image_height, image_width = (
            result.orig_shape
        )


        image_width = float(
            image_width
        )

        image_height = float(
            image_height
        )


        # ====================================================
        # PROCESS EVERY YOLO DETECTION
        # ====================================================

        for box in result.boxes:


            # ------------------------------------------------
            # CONFIDENCE
            # ------------------------------------------------

            confidence = float(
                box.conf[0]
                .cpu()
                .numpy()
            )


            # ------------------------------------------------
            # BOUNDING BOX
            # ------------------------------------------------

            x1, y1, x2, y2 = (

                box.xyxy[0]
                .cpu()
                .numpy()

            )


            box_width = max(
                0.0,
                float(
                    x2 - x1
                )
            )


            box_height = max(
                0.0,
                float(
                    y2 - y1
                )
            )


            # ------------------------------------------------
            # SEVERITY
            # ------------------------------------------------

            severity = calculate_severity(

                box_width,

                box_height,

                image_width,

                image_height

            )


            # ------------------------------------------------
            # AREA RATIO
            # ------------------------------------------------

            image_area = (
                image_width
                *
                image_height
            )


            box_area = (
                box_width
                *
                box_height
            )


            area_ratio = (
                box_area
                /
                image_area
                if image_area > 0
                else 0
            )


            # ------------------------------------------------
            # STORE DETECTION
            # ------------------------------------------------

            detections.append(

                {
                    "confidence":
                        round(
                            confidence,
                            4
                        ),

                    "severity":
                        severity,

                    "area_ratio":
                        round(
                            area_ratio,
                            6
                        )
                }

            )


        # ====================================================
        # SAFETY CHECK
        # ====================================================

        if not detections:

            no_detection_images += 1

            print(
                f"[{processed_images}] "
                f"No valid pothole detections: "
                f"{image_name}"
            )

            continue


        # ====================================================
        # SELECT HIGHEST SEVERITY
        # ====================================================

        highest_severity = max(

            detections,

            key=lambda detection:
                SEVERITY_RANK[
                    detection["severity"]
                ]

        )


        # ====================================================
        # SELECT HIGHEST CONFIDENCE
        # ====================================================

        highest_confidence = max(

            detection["confidence"]

            for detection in detections

        )


        # ====================================================
        # IMAGE ID
        # ====================================================

        if id_column:

            image_id = str(
                row.get(
                    id_column,
                    ""
                )
            ).strip()

        else:

            image_id = Path(
                image_name
            ).stem


        if not image_id:

            image_id = Path(
                image_name
            ).stem


        # ====================================================
        # CREATE MAP RECORD
        # ====================================================
        #
        # IMPORTANT:
        #
        # GPS belongs to the IMAGE.
        #
        # Therefore:
        #
        # 1 image + multiple YOLO detections
        #
        # =
        #
        # 1 map marker.
        #
        # ====================================================

        pothole_record = {

            "id":
                f"global-india-{image_id}",


            "latitude":
                latitude,


            "longitude":
                longitude,


            "severity":
                highest_severity[
                    "severity"
                ],


            "confidence":
                highest_confidence,


            "reported":
                "Global Potholes Dataset",


            "depth":
                "Not available",


            "street":
                "GPS detected location",


            "source":
                "Global Potholes Dataset + YOLOv8",


            "image":
                image_name,


            "detections":
                len(
                    detections
                ),


            "detection_details":
                detections

        }


        # ----------------------------------------------------
        # ADD TO POTHOLE LIST
        # ----------------------------------------------------

        potholes.append(
            pothole_record
        )


        # ====================================================
        # PRINT RESULT
        # ====================================================

        print(

            f"[{processed_images}] "
            f"POTHOLE DETECTED | "
            f"{image_name} | "
            f"Lat: {latitude:.6f} | "
            f"Lng: {longitude:.6f} | "
            f"Severity: "
            f"{highest_severity['severity']} | "
            f"Confidence: "
            f"{highest_confidence:.2f} | "
            f"Detections: "
            f"{len(detections)}"

        )


# ============================================================
# SAVE RESULTS
# ============================================================

output_data = {

    "success":
        True,


    "generated_at":
        datetime.now().isoformat(),


    "source":
        "Global Potholes Dataset",


    "country":
        "India",


    "total_india_images":
        total_india_images,


    "processed_images":
        processed_images,


    "detected_images":
        detected_images,


    "no_detection_images":
        no_detection_images,


    "missing_images":
        missing_images,


    "invalid_gps":
        invalid_gps,


    "detection_errors":
        detection_errors,


    "map_locations_generated":
        len(
            potholes
        ),


    "potholes":
        potholes

}


# ============================================================
# WRITE JSON
# ============================================================

with open(

    OUTPUT_JSON,

    "w",

    encoding="utf-8"

) as file:

    json.dump(

        output_data,

        file,

        indent=2

    )


# ============================================================
# FINAL SUMMARY
# ============================================================

print()

print("=" * 70)

print(
    "DATASET PROCESSING COMPLETED"
)

print("=" * 70)

print()

print(
    f"Total India images:       "
    f"{total_india_images}"
)

print(
    f"Images processed:         "
    f"{processed_images}"
)

print(
    f"Pothole images detected:  "
    f"{detected_images}"
)

print(
    f"No pothole detected:      "
    f"{no_detection_images}"
)

print(
    f"Missing images:           "
    f"{missing_images}"
)

print(
    f"Invalid GPS:              "
    f"{invalid_gps}"
)

print(
    f"Detection errors:         "
    f"{detection_errors}"
)

print()

print(
    f"Map locations generated:  "
    f"{len(potholes)}"
)

print()

print(
    "Output saved to:"
)

print(
    OUTPUT_JSON
)

print()

print("=" * 70)

print(
    "The generated india_potholes.json can now be used"
)

print(
    "by your React map."
)

print("=" * 70)