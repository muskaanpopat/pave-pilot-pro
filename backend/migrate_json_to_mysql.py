import json
from pathlib import Path

from database import get_connection


# ============================================================
# PATH
# ============================================================

BASE_DIR = Path(__file__).resolve().parent

JSON_FILE = BASE_DIR / "india_potholes.json"


# ============================================================
# LOAD JSON
# ============================================================

print("=" * 70)

print("INFRASCAN - JSON TO MYSQL MIGRATION")

print("=" * 70)

print()

print("JSON file:")
print(JSON_FILE)

print()


if not JSON_FILE.exists():

    raise FileNotFoundError(
        f"JSON file not found:\n{JSON_FILE}"
    )


with open(
    JSON_FILE,
    "r",
    encoding="utf-8"
) as file:

    data = json.load(file)


# ============================================================
# VALIDATE JSON
# ============================================================

potholes = data.get(
    "potholes",
    []
)


print(
    "Total potholes in JSON:",
    len(potholes)
)

print()


# ============================================================
# DATABASE CONNECTION
# ============================================================

connection = get_connection()


if connection is None:

    raise RuntimeError(
        "Could not connect to MySQL."
    )


cursor = connection.cursor()


# ============================================================
# SQL
# ============================================================

INSERT_POTHOLE = """
INSERT INTO potholes (
    external_id,
    latitude,
    longitude,
    severity,
    confidence,
    reported,
    depth,
    street,
    source,
    image_url,
    detections_count
)
VALUES (
    %s,
    %s,
    %s,
    %s,
    %s,
    %s,
    %s,
    %s,
    %s,
    %s,
    %s
)
ON DUPLICATE KEY UPDATE
    latitude = VALUES(latitude),
    longitude = VALUES(longitude),
    severity = VALUES(severity),
    confidence = VALUES(confidence),
    reported = VALUES(reported),
    depth = VALUES(depth),
    street = VALUES(street),
    source = VALUES(source),
    image_url = VALUES(image_url),
    detections_count = VALUES(detections_count)
"""


INSERT_DETECTION = """
INSERT INTO detections (
    pothole_id,
    confidence,
    severity,
    area_ratio
)
VALUES (
    %s,
    %s,
    %s,
    %s
)
"""


# ============================================================
# COUNTERS
# ============================================================

inserted_potholes = 0
inserted_detections = 0
failed = 0


# ============================================================
# MIGRATION
# ============================================================

for index, pothole in enumerate(
    potholes,
    start=1
):

    try:

        external_id = pothole.get(
            "id"
        )

        latitude = pothole.get(
            "latitude"
        )

        longitude = pothole.get(
            "longitude"
        )

        severity = pothole.get(
            "severity",
            "minor"
        )

        confidence = pothole.get(
            "confidence",
            0
        )

        reported = pothole.get(
            "reported",
            "Global Potholes Dataset"
        )

        depth = pothole.get(
            "depth",
            "Not available"
        )

        street = pothole.get(
            "street",
            "GPS detected location"
        )

        source = pothole.get(
            "source",
            "Global Potholes Dataset + YOLOv8"
        )

        image = pothole.get(
            "image"
        )

        detections = pothole.get(
            "detections",
            0
        )

        detection_details = pothole.get(
            "detection_details",
            []
        )


        # ====================================================
        # INSERT / UPDATE POTHOLE
        # ====================================================

        cursor.execute(
            INSERT_POTHOLE,
            (
                external_id,
                latitude,
                longitude,
                severity,
                confidence,
                reported,
                depth,
                street,
                source,
                image,
                detections
            )
        )


        # ====================================================
        # GET MYSQL ID
        # ====================================================

        cursor.execute(
            """
            SELECT id
            FROM potholes
            WHERE external_id = %s
            """,
            (external_id,)
        )

        result = cursor.fetchone()


        if result is None:

            raise RuntimeError(
                f"Could not find inserted pothole: {external_id}"
            )


        pothole_id = result[0]


        # ====================================================
        # AVOID DUPLICATE DETECTIONS
        # ====================================================

        cursor.execute(
            """
            DELETE FROM detections
            WHERE pothole_id = %s
            """,
            (pothole_id,)
        )


        # ====================================================
        # INSERT DETECTIONS
        # ====================================================

        for detection in detection_details:

            detection_confidence = detection.get(
                "confidence",
                0
            )

            detection_severity = detection.get(
                "severity",
                "minor"
            )

            area_ratio = detection.get(
                "area_ratio",
                0
            )


            cursor.execute(
                INSERT_DETECTION,
                (
                    pothole_id,
                    detection_confidence,
                    detection_severity,
                    area_ratio
                )
            )


            inserted_detections += 1


        inserted_potholes += 1


        print(
            f"[{index}/{len(potholes)}] "
            f"Migrated: {external_id}"
        )


    except Exception as error:

        failed += 1

        print()

        print(
            f"[ERROR] Pothole {index}"
        )

        print(
            error
        )

        print()


# ============================================================
# COMMIT
# ============================================================

connection.commit()


# ============================================================
# CLOSE
# ============================================================

cursor.close()

connection.close()


# ============================================================
# FINAL RESULT
# ============================================================

print()

print("=" * 70)

print("MIGRATION COMPLETE")

print("=" * 70)

print()

print(
    "Potholes migrated:",
    inserted_potholes
)

print(
    "Detection records migrated:",
    inserted_detections
)

print(
    "Failed:",
    failed
)

print()