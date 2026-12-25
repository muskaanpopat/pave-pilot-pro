# from pathlib import Path
# import cv2

# from ultralytics import YOLO


# # ============================================================
# # PATHS
# # ============================================================

# BASE_DIR = Path(__file__).resolve().parent

# MODEL_PATH = (
#     BASE_DIR
#     / "models"
#     / "best.pt"
# )


# # ============================================================
# # MODEL SETTINGS
# # ============================================================

# IMAGE_SIZE = 512

# CONFIDENCE_THRESHOLD = 0.25

# IOU_THRESHOLD = 0.50

# DEVICE = "cpu"


# # ============================================================
# # SEVERITY THRESHOLDS
# # ============================================================
# #
# # Severity is calculated using the pothole bounding-box area
# # relative to the complete image area.
# #
# # LOW:
# #       Area < 1%
# #
# # MEDIUM:
# #       1% <= Area < 4%
# #
# # HIGH:
# #       Area >= 4%
# #
# # ============================================================

# LOW_THRESHOLD = 0.01

# MEDIUM_THRESHOLD = 0.04


# # ============================================================
# # SEVERITY COLORS - BGR FORMAT FOR OPENCV
# # ============================================================

# LOW_COLOR = (0, 255, 0)          # Green

# MEDIUM_COLOR = (0, 255, 255)     # Yellow

# HIGH_COLOR = (0, 0, 255)         # Red


# # ============================================================
# # LOAD MODEL
# # ============================================================

# print("=" * 70)
# print("INFRASCAN - YOLOv8 POTHOLE DETECTION")
# print("=" * 70)

# print()
# print("Loading model:")
# print(MODEL_PATH)


# if not MODEL_PATH.exists():

#     raise FileNotFoundError(
#         f"\nModel not found:\n{MODEL_PATH}\n\n"
#         "Please make sure best.pt is inside:\n"
#         "backend/models/"
#     )


# model = YOLO(
#     str(MODEL_PATH)
# )


# print("Model loaded successfully.")


# # ============================================================
# # GET SEVERITY
# # ============================================================

# def get_severity(
#     box_width,
#     box_height,
#     image_width,
#     image_height
# ):
#     """
#     Calculate pothole severity based on
#     bounding-box area relative to image area.
#     """

#     # Calculate pothole bounding-box area
#     pothole_area = (
#         box_width *
#         box_height
#     )

#     # Calculate complete image area
#     image_area = (
#         image_width *
#         image_height
#     )

#     # Avoid division by zero
#     if image_area <= 0:

#         return (
#             "LOW",
#             LOW_COLOR,
#             0.0
#         )

#     # Calculate relative area
#     area_ratio = (
#         pothole_area /
#         image_area
#     )

#     # Determine severity
#     if area_ratio < LOW_THRESHOLD:

#         severity = "LOW"

#         color = LOW_COLOR

#     elif area_ratio < MEDIUM_THRESHOLD:

#         severity = "MEDIUM"

#         color = MEDIUM_COLOR

#     else:

#         severity = "HIGH"

#         color = HIGH_COLOR


#     return (
#         severity,
#         color,
#         area_ratio
#     )


# # ============================================================
# # DRAW SEVERITY BOX
# # ============================================================

# def draw_severity_box(
#     image,
#     x1,
#     y1,
#     x2,
#     y2,
#     severity,
#     color,
#     confidence
# ):
#     """
#     Draw a colored bounding box and severity label.
#     """

#     # --------------------------------------------------------
#     # DRAW BOUNDING BOX
#     # --------------------------------------------------------

#     cv2.rectangle(

#         image,

#         (x1, y1),

#         (x2, y2),

#         color,

#         3
#     )


#     # --------------------------------------------------------
#     # CREATE LABEL
#     # --------------------------------------------------------

#     label = (
#         f"{severity} "
#         f"{confidence:.2f}"
#     )


#     # --------------------------------------------------------
#     # TEXT SETTINGS
#     # --------------------------------------------------------

#     font = cv2.FONT_HERSHEY_SIMPLEX

#     font_scale = 0.65

#     thickness = 2


#     # Get text size
#     (text_width, text_height), baseline = cv2.getTextSize(

#         label,

#         font,

#         font_scale,

#         thickness
#     )


#     # --------------------------------------------------------
#     # POSITION LABEL
#     # --------------------------------------------------------

#     label_x = x1

#     label_y = y1 - 10


#     # If label goes above image,
#     # place it inside the bounding box

#     if label_y - text_height < 0:

#         label_y = y1 + text_height + 10


#     # --------------------------------------------------------
#     # DRAW LABEL BACKGROUND
#     # --------------------------------------------------------

#     cv2.rectangle(

#         image,

#         (
#             label_x,
#             label_y - text_height - baseline
#         ),

#         (
#             label_x + text_width + 10,
#             label_y + 5
#         ),

#         color,

#         -1
#     )


#     # --------------------------------------------------------
#     # DRAW LABEL TEXT
#     # --------------------------------------------------------

#     cv2.putText(

#         image,

#         label,

#         (
#             label_x + 5,
#             label_y
#         ),

#         font,

#         font_scale,

#         (0, 0, 0),

#         thickness,

#         cv2.LINE_AA
#     )


# # ============================================================
# # PREDICT IMAGE
# # ============================================================

# def predict_image(
#     input_path,
#     output_path
# ):

#     print()
#     print("=" * 70)
#     print("RUNNING POTHOLE DETECTION")
#     print("=" * 70)

#     print()
#     print("Input:")
#     print(input_path)

#     print()
#     print("Output:")
#     print(output_path)


#     # ========================================================
#     # READ ORIGINAL IMAGE
#     # ========================================================

#     image = cv2.imread(
#         str(input_path)
#     )


#     if image is None:

#         raise RuntimeError(
#             f"Failed to read input image:\n{input_path}"
#         )


#     # ========================================================
#     # GET IMAGE DIMENSIONS
#     # ========================================================

#     image_height, image_width = image.shape[:2]


#     print()
#     print(
#         f"Image Size: "
#         f"{image_width} x "
#         f"{image_height}"
#     )


#     # ========================================================
#     # RUN YOLO DETECTION
#     # ========================================================

#     results = model.predict(

#         source=str(input_path),

#         imgsz=IMAGE_SIZE,

#         conf=CONFIDENCE_THRESHOLD,

#         iou=IOU_THRESHOLD,

#         device=DEVICE,

#         verbose=False
#     )


#     # ========================================================
#     # GET FIRST RESULT
#     # ========================================================

#     result = results[0]


#     # ========================================================
#     # CHECK DETECTIONS
#     # ========================================================

#     if (
#         result.boxes is None
#         or
#         len(result.boxes) == 0
#     ):

#         print()
#         print("No potholes detected.")


#         # Save original image
#         success = cv2.imwrite(

#             str(output_path),

#             image
#         )


#         if not success:

#             raise RuntimeError(
#                 "Failed to save prediction image."
#             )


#         print()
#         print(
#             "Original image saved "
#             "because no potholes were detected."
#         )


#         return output_path


#     # ========================================================
#     # DETECTION COUNT
#     # ========================================================

#     detection_count = len(
#         result.boxes
#     )


#     print()
#     print(
#         f"Detections found: "
#         f"{detection_count}"
#     )


#     # ========================================================
#     # PROCESS EACH DETECTION
#     # ========================================================

#     for i, box in enumerate(
#         result.boxes
#     ):

#         # ----------------------------------------------------
#         # GET BOUNDING BOX COORDINATES
#         # ----------------------------------------------------

#         x1, y1, x2, y2 = (

#             box.xyxy[0]
#             .cpu()
#             .numpy()
#             .astype(int)
#         )


#         # ----------------------------------------------------
#         # ENSURE COORDINATES ARE INSIDE IMAGE
#         # ----------------------------------------------------

#         x1 = max(
#             0,
#             min(
#                 x1,
#                 image_width - 1
#             )
#         )

#         y1 = max(
#             0,
#             min(
#                 y1,
#                 image_height - 1
#             )
#         )

#         x2 = max(
#             0,
#             min(
#                 x2,
#                 image_width - 1
#             )
#         )

#         y2 = max(
#             0,
#             min(
#                 y2,
#                 image_height - 1
#             )
#         )


#         # ----------------------------------------------------
#         # GET CONFIDENCE
#         # ----------------------------------------------------

#         confidence = float(
#             box.conf[0]
#         )


#         # ----------------------------------------------------
#         # GET CLASS ID
#         # ----------------------------------------------------

#         class_id = int(
#             box.cls[0]
#         )


#         # ----------------------------------------------------
#         # CALCULATE BOX SIZE
#         # ----------------------------------------------------

#         box_width = max(
#             0,
#             x2 - x1
#         )

#         box_height = max(
#             0,
#             y2 - y1
#         )


#         # ----------------------------------------------------
#         # CALCULATE SEVERITY
#         # ----------------------------------------------------

#         (
#             severity,
#             color,
#             area_ratio
#         ) = get_severity(

#             box_width,

#             box_height,

#             image_width,

#             image_height
#         )


#         # ----------------------------------------------------
#         # PRINT DETECTION INFORMATION
#         # ----------------------------------------------------

#         print()

#         print(
#             f"Detection {i + 1}:"
#         )

#         print(
#             f"  Class ID: "
#             f"{class_id}"
#         )

#         print(
#             f"  Confidence: "
#             f"{confidence:.2f}"
#         )

#         print(
#             f"  Bounding Box: "
#             f"({x1}, {y1}) - "
#             f"({x2}, {y2})"
#         )

#         print(
#             f"  Area Ratio: "
#             f"{area_ratio * 100:.2f}%"
#         )

#         print(
#             f"  Severity: "
#             f"{severity}"
#         )


#         # ----------------------------------------------------
#         # DRAW COLORED SEVERITY BOX
#         # ----------------------------------------------------

#         draw_severity_box(

#             image,

#             x1,

#             y1,

#             x2,

#             y2,

#             severity,

#             color,

#             confidence
#         )


#     # ========================================================
#     # SAVE RESULT
#     # ========================================================

#     success = cv2.imwrite(

#         str(output_path),

#         image
#     )


#     if not success:

#         raise RuntimeError(
#             "Failed to save prediction image."
#         )


#     # ========================================================
#     # FINAL OUTPUT
#     # ========================================================

#     print()

#     print(
#         "=" * 70
#     )

#     print(
#         "PREDICTION COMPLETED"
#     )

#     print(
#         "=" * 70
#     )

#     print()

#     print(
#         f"Total Detections: "
#         f"{detection_count}"
#     )

#     print()

#     print(
#         "Prediction image saved successfully."
#     )

#     print(
#         output_path
#     )

#     print(
#         "=" * 70
#     )


#     return output_path









import os
import tempfile
import threading
import time
from pathlib import Path

import cv2
import numpy as np

BASE_DIR = Path(__file__).resolve().parent

# Ensure Ultralytics writes config to a writable directory in containers/sandboxes
if not os.environ.get("YOLO_CONFIG_DIR"):
    _tmp_yolo_dir = Path(tempfile.gettempdir()) / "infrascan_ultralytics"
    try:
        _tmp_yolo_dir.mkdir(parents=True, exist_ok=True)
        os.environ["YOLO_CONFIG_DIR"] = str(_tmp_yolo_dir)
    except Exception:
        _local_yolo_dir = BASE_DIR / ".ultralytics"
        _local_yolo_dir.mkdir(parents=True, exist_ok=True)
        os.environ["YOLO_CONFIG_DIR"] = str(_local_yolo_dir)

from ultralytics import YOLO


# ============================================================
# PATHS
# ============================================================

MODEL_PATH = (
    BASE_DIR
    / "models"
    / "best.pt"
)


# ============================================================
# MODEL SETTINGS
# ============================================================

IMAGE_SIZE = 512

CONFIDENCE_THRESHOLD = 0.25

IOU_THRESHOLD = 0.50

DEVICE = "cpu"


# ============================================================
# SEVERITY SETTINGS
# ============================================================

# Severity is estimated from the bounding-box area
# relative to the complete image area.
#
# NOTE:
# This is only an approximate severity calculation.
# It does NOT measure actual pothole depth.
#
# SMALL   -> MINOR
# MEDIUM  -> MODERATE
# LARGE   -> SEVERE

MINOR_AREA_THRESHOLD = 0.03

MODERATE_AREA_THRESHOLD = 0.10


# ============================================================
# SEVERITY COLORS
# ============================================================

# OpenCV uses BGR format.

SEVERITY_COLORS = {

    "minor":
        (0, 255, 0),

    "moderate":
        (0, 165, 255),

    "severe":
        (0, 0, 255),

}


# ============================================================
# LOAD YOLO MODEL
# ============================================================

print("=" * 70)

print(
    "INFRASCAN - YOLO POTHOLE DETECTION"
)

print("=" * 70)

print()

print(
    "Loading model:"
)

print(
    MODEL_PATH
)


if not MODEL_PATH.exists():

    raise FileNotFoundError(

        f"\nModel not found:\n"
        f"{MODEL_PATH}\n\n"
        f"Please make sure best.pt is inside:\n"
        f"{BASE_DIR / 'models'}"

    )


model = YOLO(
    str(MODEL_PATH)
)

_MODEL_LOCK = threading.Lock()


def warmup_model():
    """Run a single lightweight warmup pass so the first live request is fast."""
    try:
        dummy = np.zeros((64, 64, 3), dtype=np.uint8)
        with _MODEL_LOCK:
            model.predict(
                source=dummy,
                imgsz=IMAGE_SIZE,
                conf=CONFIDENCE_THRESHOLD,
                iou=IOU_THRESHOLD,
                device=DEVICE,
                verbose=False,
            )
    except Exception as err:
        print(f"Model warmup warning: {err}")


warmup_model()


print()

print(
    "Model loaded successfully."
)

print()


# ============================================================
# CALCULATE SEVERITY
# ============================================================

def calculate_severity(
    box_area,
    image_area
):

    if image_area <= 0:

        return "minor"


    area_ratio = (

        box_area
        /
        image_area

    )


    if (

        area_ratio
        >=
        MODERATE_AREA_THRESHOLD

    ):

        return "severe"


    if (

        area_ratio
        >=
        MINOR_AREA_THRESHOLD

    ):

        return "moderate"


    return "minor"


# ============================================================
# GET OVERALL SEVERITY
# ============================================================

def get_overall_severity(
    detections
):

    if not detections:

        return "none"


    severity_order = {

        "minor":
            1,

        "moderate":
            2,

        "severe":
            3,

    }


    highest_severity = "minor"


    for detection in detections:

        current_severity = (

            detection.get(
                "severity",
                "minor"
            )

        )


        if (

            severity_order.get(
                current_severity,
                1
            )

            >

            severity_order.get(
                highest_severity,
                1
            )

        ):

            highest_severity = (

                current_severity

            )


    return highest_severity


# ============================================================
# DRAW DETECTION
# ============================================================

def draw_detection(

    image,

    x1,

    y1,

    x2,

    y2,

    severity,

    confidence,

    detection_number

):

    color = (

        SEVERITY_COLORS.get(

            severity,

            (255, 255, 255)

        )

    )


    # ========================================================
    # DRAW BOUNDING BOX
    # ========================================================

    cv2.rectangle(

        image,

        (x1, y1),

        (x2, y2),

        color,

        3

    )


    # ========================================================
    # CREATE LABEL
    # ========================================================

    label = (

        f"Pothole {detection_number} | "

        f"{severity.upper()} | "

        f"{confidence * 100:.1f}%"

    )


    # ========================================================
    # TEXT SETTINGS
    # ========================================================

    font = (

        cv2.FONT_HERSHEY_SIMPLEX

    )

    font_scale = 0.6

    thickness = 2


    (

        text_width,

        text_height

    ), baseline = cv2.getTextSize(

        label,

        font,

        font_scale,

        thickness

    )


    # ========================================================
    # LABEL POSITION
    # ========================================================

    label_y1 = max(

        y1
        -
        text_height
        -
        12,

        0

    )


    label_y2 = (

        label_y1

        +

        text_height

        +

        12

    )


    label_x2 = (

        x1

        +

        text_width

        +

        10

    )


    # Prevent label from going outside right edge.

    image_height, image_width = (

        image.shape[:2]

    )


    if label_x2 >= image_width:

        label_x2 = (

            image_width - 1

        )


    # ========================================================
    # DRAW LABEL BACKGROUND
    # ========================================================

    cv2.rectangle(

        image,

        (x1, label_y1),

        (label_x2, label_y2),

        color,

        -1

    )


    # ========================================================
    # DRAW LABEL TEXT
    # ========================================================

    cv2.putText(

        image,

        label,

        (

            x1 + 5,

            label_y2 - 6

        ),

        font,

        font_scale,

        (0, 0, 0),

        thickness,

        cv2.LINE_AA

    )


# ============================================================
# PREDICT IMAGE
# ============================================================

def predict_image(

    input_path,

    output_path

):

    print()

    print("=" * 70)

    print(
        "RUNNING POTHOLE DETECTION"
    )

    print("=" * 70)

    print()

    print(
        "Input:"
    )

    print(
        input_path
    )

    print()

    print(
        "Output:"
    )

    print(
        output_path
    )


    # ========================================================
    # READ IMAGE
    # ========================================================

    image = cv2.imread(

        str(input_path)

    )


    if image is None:

        raise RuntimeError(

            f"Could not read image:\n"
            f"{input_path}"

        )


    image_height, image_width = (

        image.shape[:2]

    )


    image_area = (

        image_width
        *
        image_height

    )


    # ========================================================
    # RUN YOLO
    # ========================================================

    infer_start = time.perf_counter()

    with _MODEL_LOCK:
        results = model.predict(

            source=str(input_path),

            imgsz=IMAGE_SIZE,

            conf=CONFIDENCE_THRESHOLD,

            iou=IOU_THRESHOLD,

            device=DEVICE,

            verbose=False

        )

    inference_time_ms = round((time.perf_counter() - infer_start) * 1000, 2)


    if not results:

        raise RuntimeError(

            "YOLO did not return any prediction result."

        )


    result = results[0]


    # ========================================================
    # STORE DETECTIONS
    # ========================================================

    detections = []


    if (

        result.boxes is not None

        and

        len(result.boxes) > 0

    ):

        for index, box in enumerate(

            result.boxes

        ):

            # =================================================
            # CONFIDENCE
            # =================================================

            confidence = float(

                box.conf[0]

            )


            # =================================================
            # CLASS ID
            # =================================================

            class_id = int(

                box.cls[0]

            )


            # =================================================
            # BOUNDING BOX
            # =================================================

            coordinates = (

                box.xyxy[0]

                .cpu()

                .numpy()

                .astype(int)

            )


            x1, y1, x2, y2 = (

                coordinates

            )


            # =================================================
            # CLAMP COORDINATES
            # =================================================

            x1 = max(

                0,

                min(

                    int(x1),

                    image_width - 1

                )

            )


            y1 = max(

                0,

                min(

                    int(y1),

                    image_height - 1

                )

            )


            x2 = max(

                0,

                min(

                    int(x2),

                    image_width - 1

                )

            )


            y2 = max(

                0,

                min(

                    int(y2),

                    image_height - 1

                )

            )


            # =================================================
            # CALCULATE BOX SIZE
            # =================================================

            box_width = max(

                0,

                x2 - x1

            )


            box_height = max(

                0,

                y2 - y1

            )


            box_area = (

                box_width
                *
                box_height

            )


            # =================================================
            # CALCULATE SEVERITY
            # =================================================

            severity = calculate_severity(

                box_area,

                image_area

            )


            # =================================================
            # AREA RATIO
            # =================================================

            area_ratio = (

                box_area
                /
                image_area

            )


            # =================================================
            # STORE DETECTION
            # =================================================

            detection = {

                "id":
                    index + 1,

                "class_id":
                    class_id,

                "confidence":
                    round(

                        confidence,

                        4

                    ),

                "severity":
                    severity,

                "bbox": {

                    "x1":
                        int(x1),

                    "y1":
                        int(y1),

                    "x2":
                        int(x2),

                    "y2":
                        int(y2),

                },

                "area_ratio":
                    round(

                        area_ratio,

                        4

                    ),

            }


            detections.append(

                detection

            )


            # =================================================
            # PRINT DETECTION
            # =================================================

            print()

            print(

                f"Detection {index + 1}:"

            )

            print(

                f"  Class: {class_id}"

            )

            print(

                f"  Confidence: "
                f"{confidence:.2f}"

            )

            print(

                f"  Severity: "
                f"{severity}"

            )

            print(

                f"  Area ratio: "
                f"{area_ratio:.4f}"

            )


            # =================================================
            # DRAW DETECTION
            # =================================================

            draw_detection(

                image,

                x1,

                y1,

                x2,

                y2,

                severity,

                confidence,

                index + 1

            )


    # ========================================================
    # DETECTION SUMMARY
    # ========================================================

    detection_count = len(

        detections

    )


    has_pothole = (

        detection_count > 0

    )


    overall_severity = (

        get_overall_severity(

            detections

        )

    )


    # ========================================================
    # NO POTHOLE MESSAGE
    # ========================================================

    if not has_pothole:

        print()

        print(

            "No potholes detected."

        )


        message = (

            "NO POTHOLE DETECTED"

        )


        font = (

            cv2.FONT_HERSHEY_SIMPLEX

        )

        font_scale = 1.0

        thickness = 3


        (

            text_width,

            text_height

        ), baseline = cv2.getTextSize(

            message,

            font,

            font_scale,

            thickness

        )


        text_x = (

            image_width
            -
            text_width

        ) // 2


        text_y = (

            image_height
            +
            text_height

        ) // 2


        padding = 25


        overlay = image.copy()


        cv2.rectangle(

            overlay,

            (

                max(

                    0,

                    text_x - padding

                ),

                max(

                    0,

                    text_y
                    -
                    text_height
                    -
                    padding

                )

            ),

            (

                min(

                    image_width - 1,

                    text_x
                    +
                    text_width
                    +
                    padding

                ),

                min(

                    image_height - 1,

                    text_y
                    +
                    padding

                )

            ),

            (0, 0, 0),

            -1

        )


        image = cv2.addWeighted(

            overlay,

            0.65,

            image,

            0.35,

            0

        )


        cv2.putText(

            image,

            message,

            (

                text_x,

                text_y

            ),

            font,

            font_scale,

            (0, 255, 0),

            thickness,

            cv2.LINE_AA

        )


    # ========================================================
    # SAVE RESULT
    # ========================================================

    output_path = Path(

        output_path

    )


    output_path.parent.mkdir(

        parents=True,

        exist_ok=True

    )


    success = cv2.imwrite(

        str(output_path),

        image

    )


    if not success:

        raise RuntimeError(

            "Failed to save prediction image."

        )


    # ========================================================
    # FINAL LOG
    # ========================================================

    print()

    print(

        "Detection count:",

        detection_count

    )

    print(

        "Overall severity:",

        overall_severity

    )

    print()

    print(

        "Prediction image saved successfully."

    )

    print(

        output_path

    )


    # ========================================================
    # RETURN RESULT
    # ========================================================

    return {

        "detection_count":
            detection_count,

        "has_pothole":
            has_pothole,

        "overall_severity":
            overall_severity,

        "inference_time_ms":
            inference_time_ms,

        "detections":
            detections,

    }