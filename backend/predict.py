import gc
import os
import tempfile
import threading
import time
from pathlib import Path

import cv2
import numpy as np

BASE_DIR = Path(__file__).resolve().parent

ONNX_MODEL_PATH = BASE_DIR / "models" / "best.onnx"
PT_MODEL_PATH = BASE_DIR / "models" / "best.pt"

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
# Severity is estimated from bounding-box area relative to image area.
# SMALL -> MINOR (< 3%), MEDIUM -> MODERATE (3% - 10%), LARGE -> SEVERE (>= 10%)

MINOR_AREA_THRESHOLD = 0.03
MODERATE_AREA_THRESHOLD = 0.10

# OpenCV uses BGR format.
SEVERITY_COLORS = {
    "minor": (0, 255, 0),
    "moderate": (0, 165, 255),
    "severe": (0, 0, 255),
}

_MODEL_LOCK = threading.Lock()
_ENGINE = None  # "onnxruntime" or "pytorch"
_ORT_SESSION = None
_ORT_INPUT_NAME = None
_PT_MODEL = None


def _ensure_ultralytics_config_dir() -> None:
    if not os.environ.get("YOLO_CONFIG_DIR"):
        _tmp_yolo_dir = Path(tempfile.gettempdir()) / "infrascan_ultralytics"
        try:
            _tmp_yolo_dir.mkdir(parents=True, exist_ok=True)
            os.environ["YOLO_CONFIG_DIR"] = str(_tmp_yolo_dir)
        except Exception:
            _local_yolo_dir = BASE_DIR / ".ultralytics"
            _local_yolo_dir.mkdir(parents=True, exist_ok=True)
            os.environ["YOLO_CONFIG_DIR"] = str(_local_yolo_dir)


def _load_model() -> None:
    global _ENGINE, _ORT_SESSION, _ORT_INPUT_NAME, _PT_MODEL

    use_pt = os.getenv("USE_PT_MODEL", "false").strip().lower() == "true"

    print("=" * 70)
    print("INFRASCAN - YOLO POTHOLE DETECTION")
    print("=" * 70)

    if not use_pt and ONNX_MODEL_PATH.exists():
        try:
            import onnxruntime as ort

            print(f"Loading ONNX model: {ONNX_MODEL_PATH}")
            sess_opts = ort.SessionOptions()
            sess_opts.intra_op_num_threads = int(os.getenv("ORT_INTRA_THREADS", "1"))
            sess_opts.inter_op_num_threads = 1
            # Disable arena/pattern pre-allocation to minimize RSS within 512 MB containers
            sess_opts.enable_mem_pattern = False
            sess_opts.enable_cpu_mem_arena = False

            _ORT_SESSION = ort.InferenceSession(
                str(ONNX_MODEL_PATH),
                sess_options=sess_opts,
                providers=["CPUExecutionProvider"],
            )
            _ORT_INPUT_NAME = _ORT_SESSION.get_inputs()[0].name
            _ENGINE = "onnxruntime"
            print("ONNX Runtime model loaded successfully.")
            return
        except ImportError:
            print("onnxruntime not installed; falling back to PyTorch model.")
        except Exception as err:
            print(f"ONNX load failed ({err}); falling back to PyTorch model.")

    if not PT_MODEL_PATH.exists():
        raise FileNotFoundError(
            f"\nNo model weights found in {BASE_DIR / 'models'}.\n"
            f"Expected {ONNX_MODEL_PATH.name} or {PT_MODEL_PATH.name}."
        )

    _ensure_ultralytics_config_dir()
    from ultralytics import YOLO

    print(f"Loading PyTorch model: {PT_MODEL_PATH}")
    _PT_MODEL = YOLO(str(PT_MODEL_PATH))
    _ENGINE = "pytorch"
    print("PyTorch model loaded successfully.")


def warmup_model() -> None:
    """Run a single lightweight warmup pass so the first live request is fast."""
    try:
        with _MODEL_LOCK:
            if _ENGINE == "onnxruntime" and _ORT_SESSION is not None:
                dummy = np.zeros((1, 3, IMAGE_SIZE, IMAGE_SIZE), dtype=np.float32)
                _ORT_SESSION.run(None, {_ORT_INPUT_NAME: dummy})
            elif _ENGINE == "pytorch" and _PT_MODEL is not None:
                dummy = np.zeros((64, 64, 3), dtype=np.uint8)
                _PT_MODEL.predict(
                    source=dummy,
                    imgsz=IMAGE_SIZE,
                    conf=CONFIDENCE_THRESHOLD,
                    iou=IOU_THRESHOLD,
                    device=DEVICE,
                    verbose=False,
                )
    except Exception as err:
        print(f"Model warmup warning: {err}")


def get_model_info() -> dict:
    return {
        "engine": _ENGINE,
        "model_file": ONNX_MODEL_PATH.name if _ENGINE == "onnxruntime" else PT_MODEL_PATH.name,
        "loaded": _ENGINE is not None,
    }


_load_model()
warmup_model()


# ============================================================
# CALCULATE SEVERITY
# ============================================================

def calculate_severity(box_area, image_area):
    if image_area <= 0:
        return "minor"
    area_ratio = box_area / image_area
    if area_ratio >= MODERATE_AREA_THRESHOLD:
        return "severe"
    if area_ratio >= MINOR_AREA_THRESHOLD:
        return "moderate"
    return "minor"


def get_overall_severity(detections):
    if not detections:
        return "none"
    severity_order = {"minor": 1, "moderate": 2, "severe": 3}
    highest_severity = "minor"
    for detection in detections:
        current_severity = detection.get("severity", "minor")
        if severity_order.get(current_severity, 1) > severity_order.get(highest_severity, 1):
            highest_severity = current_severity
    return highest_severity


# ============================================================
# DRAW DETECTION
# ============================================================

def draw_detection(image, x1, y1, x2, y2, severity, confidence, detection_number):
    color = SEVERITY_COLORS.get(severity, (255, 255, 255))
    cv2.rectangle(image, (x1, y1), (x2, y2), color, 3)

    label = f"Pothole {detection_number} | {severity.upper()} | {confidence * 100:.1f}%"
    font = cv2.FONT_HERSHEY_SIMPLEX
    font_scale = 0.6
    thickness = 2
    (text_width, text_height), _baseline = cv2.getTextSize(label, font, font_scale, thickness)

    label_y1 = max(y1 - text_height - 12, 0)
    label_y2 = label_y1 + text_height + 12
    label_x2 = x1 + text_width + 10

    _image_height, image_width = image.shape[:2]
    if label_x2 >= image_width:
        label_x2 = image_width - 1

    cv2.rectangle(image, (x1, label_y1), (label_x2, label_y2), color, -1)
    cv2.putText(
        image,
        label,
        (x1 + 5, label_y2 - 6),
        font,
        font_scale,
        (0, 0, 0),
        thickness,
        cv2.LINE_AA,
    )


def _letterbox(image: np.ndarray, new_shape=(IMAGE_SIZE, IMAGE_SIZE), color=(114, 114, 114)):
    h, w = image.shape[:2]
    r = min(new_shape[0] / h, new_shape[1] / w)
    new_unpad = (int(round(w * r)), int(round(h * r)))
    dw = (new_shape[1] - new_unpad[0]) / 2.0
    dh = (new_shape[0] - new_unpad[1]) / 2.0

    if (w, h) != new_unpad:
        image = cv2.resize(image, new_unpad, interpolation=cv2.INTER_LINEAR)

    top, bottom = int(round(dh - 0.1)), int(round(dh + 0.1))
    left, right = int(round(dw - 0.1)), int(round(dw + 0.1))
    image = cv2.copyMakeBorder(image, top, bottom, left, right, cv2.BORDER_CONSTANT, value=color)
    return image, r, (dw, dh)


def _run_onnx_detections(image: np.ndarray, image_width: int, image_height: int, image_area: int):
    lb_img, r, (dw, dh) = _letterbox(image, (IMAGE_SIZE, IMAGE_SIZE))
    rgb = cv2.cvtColor(lb_img, cv2.COLOR_BGR2RGB)
    blob = (np.ascontiguousarray(rgb.transpose(2, 0, 1), dtype=np.float32) / 255.0)[None, ...]

    infer_start = time.perf_counter()
    with _MODEL_LOCK:
        outputs = _ORT_SESSION.run(None, {_ORT_INPUT_NAME: blob})
    inference_time_ms = round((time.perf_counter() - infer_start) * 1000, 2)

    preds = np.squeeze(outputs[0], axis=0).T  # (5376, 4 + num_classes)
    boxes_xywh = preds[:, :4]
    class_scores = preds[:, 4:]
    confidences = np.max(class_scores, axis=1)
    class_ids = np.argmax(class_scores, axis=1)

    mask = confidences >= CONFIDENCE_THRESHOLD
    boxes_xywh = boxes_xywh[mask]
    confidences = confidences[mask]
    class_ids = class_ids[mask]

    detections = []
    if len(boxes_xywh) > 0:
        x1 = boxes_xywh[:, 0] - boxes_xywh[:, 2] / 2.0
        y1 = boxes_xywh[:, 1] - boxes_xywh[:, 3] / 2.0
        x2 = boxes_xywh[:, 0] + boxes_xywh[:, 2] / 2.0
        y2 = boxes_xywh[:, 1] + boxes_xywh[:, 3] / 2.0

        nms_boxes = np.stack([x1, y1, x2 - x1, y2 - y1], axis=1).tolist()
        indices = cv2.dnn.NMSBoxes(nms_boxes, confidences.tolist(), CONFIDENCE_THRESHOLD, IOU_THRESHOLD)
        if len(indices) > 0:
            flat_idx = sorted(
                np.array(indices).flatten().tolist(),
                key=lambda idx: float(confidences[idx]),
                reverse=True,
            )
            for out_idx, idx in enumerate(flat_idx):
                bx1 = max(0, min(int((x1[idx] - dw) / r), image_width - 1))
                by1 = max(0, min(int((y1[idx] - dh) / r), image_height - 1))
                bx2 = max(0, min(int((x2[idx] - dw) / r), image_width - 1))
                by2 = max(0, min(int((y2[idx] - dh) / r), image_height - 1))

                box_width = max(0, bx2 - bx1)
                box_height = max(0, by2 - by1)
                box_area = box_width * box_height
                area_ratio = box_area / image_area if image_area > 0 else 0.0
                severity = calculate_severity(box_area, image_area)
                conf_val = float(confidences[idx])

                detections.append({
                    "id": out_idx + 1,
                    "class_id": int(class_ids[idx]),
                    "confidence": round(conf_val, 4),
                    "severity": severity,
                    "bbox": {"x1": int(bx1), "y1": int(by1), "x2": int(bx2), "y2": int(by2)},
                    "area_ratio": round(area_ratio, 4),
                })

                draw_detection(image, bx1, by1, bx2, by2, severity, conf_val, out_idx + 1)

    del lb_img, rgb, blob, outputs
    return detections, inference_time_ms


def _run_pytorch_detections(input_path, image: np.ndarray, image_width: int, image_height: int, image_area: int):
    infer_start = time.perf_counter()
    with _MODEL_LOCK:
        results = _PT_MODEL.predict(
            source=str(input_path),
            imgsz=IMAGE_SIZE,
            conf=CONFIDENCE_THRESHOLD,
            iou=IOU_THRESHOLD,
            device=DEVICE,
            verbose=False,
        )
    inference_time_ms = round((time.perf_counter() - infer_start) * 1000, 2)

    if not results:
        raise RuntimeError("YOLO did not return any prediction result.")

    result = results[0]
    detections = []

    if result.boxes is not None and len(result.boxes) > 0:
        for index, box in enumerate(result.boxes):
            confidence = float(box.conf[0])
            class_id = int(box.cls[0])
            x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int)

            x1 = max(0, min(int(x1), image_width - 1))
            y1 = max(0, min(int(y1), image_height - 1))
            x2 = max(0, min(int(x2), image_width - 1))
            y2 = max(0, min(int(y2), image_height - 1))

            box_width = max(0, x2 - x1)
            box_height = max(0, y2 - y1)
            box_area = box_width * box_height
            severity = calculate_severity(box_area, image_area)
            area_ratio = box_area / image_area if image_area > 0 else 0.0

            detections.append({
                "id": index + 1,
                "class_id": class_id,
                "confidence": round(confidence, 4),
                "severity": severity,
                "bbox": {"x1": int(x1), "y1": int(y1), "x2": int(x2), "y2": int(y2)},
                "area_ratio": round(area_ratio, 4),
            })

            draw_detection(image, x1, y1, x2, y2, severity, confidence, index + 1)

    return detections, inference_time_ms


# ============================================================
# PREDICT IMAGE
# ============================================================

def predict_image(input_path, output_path):
    image = cv2.imread(str(input_path))
    if image is None:
        raise RuntimeError(f"Could not read image:\n{input_path}")

    image_height, image_width = image.shape[:2]
    image_area = image_width * image_height

    if _ENGINE == "onnxruntime":
        detections, inference_time_ms = _run_onnx_detections(
            image, image_width, image_height, image_area
        )
    else:
        detections, inference_time_ms = _run_pytorch_detections(
            input_path, image, image_width, image_height, image_area
        )

    detection_count = len(detections)
    has_pothole = detection_count > 0
    overall_severity = get_overall_severity(detections)

    if not has_pothole:
        message = "NO POTHOLE DETECTED"
        font = cv2.FONT_HERSHEY_SIMPLEX
        font_scale = 1.0
        thickness = 3
        (text_width, text_height), _baseline = cv2.getTextSize(message, font, font_scale, thickness)
        text_x = (image_width - text_width) // 2
        text_y = (image_height + text_height) // 2
        padding = 25
        overlay = image.copy()
        cv2.rectangle(
            overlay,
            (max(0, text_x - padding), max(0, text_y - text_height - padding)),
            (min(image_width - 1, text_x + text_width + padding), min(image_height - 1, text_y + padding)),
            (0, 0, 0),
            -1,
        )
        image = cv2.addWeighted(overlay, 0.65, image, 0.35, 0)
        cv2.putText(image, message, (text_x, text_y), font, font_scale, (0, 255, 0), thickness, cv2.LINE_AA)

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    if not cv2.imwrite(str(output_path), image):
        raise RuntimeError("Failed to save prediction image.")

    del image
    gc.collect()

    return {
        "detection_count": detection_count,
        "has_pothole": has_pothole,
        "overall_severity": overall_severity,
        "inference_time_ms": inference_time_ms,
        "engine": _ENGINE,
        "detections": detections,
    }
