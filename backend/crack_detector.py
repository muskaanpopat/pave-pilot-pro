"""
INFRASCAN - SEPARATE CRACK DETECTION MODULE
==================================================
This module provides a separate, modular crack detection capability.

IMPORTANT CONSTRAINTS:
- DOES NOT replace, retrain, or modify the existing pothole YOLO model (best.pt).
- Runs as an independent model pipeline (road_damage_model.pt).
- If the crack model file is not present on disk, it reports that training is required
  (e.g., on RDD2022 dataset) and returns 0 detections without faking results.
"""

from pathlib import Path
import json

BASE_DIR = Path(__file__).resolve().parent
CRACK_MODEL_PATH = BASE_DIR / "models" / "road_damage_model.pt"

TARGET_CRACK_CLASSES = [
    "Longitudinal Crack",
    "Transverse Crack",
    "Alligator Crack"
]

class CrackDetector:
    def __init__(self, model_path=CRACK_MODEL_PATH):
        self.model_path = model_path
        self.model = None
        self.is_loaded = False
        self._try_load_model()

    def _try_load_model(self):
        if self.model_path.exists():
            try:
                from ultralytics import YOLO
                self.model = YOLO(str(self.model_path))
                self.is_loaded = True
                print(f"[CrackDetector] Loaded separate crack model: {self.model_path}")
            except Exception as err:
                print(f"[CrackDetector] Error loading crack model: {err}")
                self.is_loaded = False
        else:
            self.is_loaded = False

    def is_available(self):
        return self.is_loaded and self.model_path.exists()

    def predict_cracks(self, image_path):
        """
        Run crack detection on an image.
        If trained crack model file does not exist, returns model_requires_training status.
        """
        if not self.is_available():
            return {
                "available": False,
                "status": "model_requires_training",
                "message": (
                    "Crack detection architecture is prepared. A separate model file "
                    "(road_damage_model.pt) trained on the RDD2022 dataset is required "
                    "to activate live crack detection."
                ),
                "target_classes": TARGET_CRACK_CLASSES,
                "detections": []
            }

        try:
            results = self.model.predict(
                source=str(image_path),
                conf=0.25,
                verbose=False
            )
            crack_detections = []
            if results and len(results) > 0:
                result = results[0]
                if hasattr(result, "boxes") and result.boxes is not None:
                    for box in result.boxes:
                        class_id = int(box.cls[0].item())
                        class_name = self.model.names.get(class_id, f"Crack_{class_id}")
                        confidence = float(box.conf[0].item())
                        coords = box.xyxy[0].tolist()
                        crack_detections.append({
                            "class_id": class_id,
                            "class_name": class_name,
                            "confidence": round(confidence, 4),
                            "bbox": {
                                "x1": int(coords[0]),
                                "y1": int(coords[1]),
                                "x2": int(coords[2]),
                                "y2": int(coords[3])
                            }
                        })
            return {
                "available": True,
                "status": "active",
                "message": f"Detected {len(crack_detections)} crack(s).",
                "target_classes": TARGET_CRACK_CLASSES,
                "detections": crack_detections
            }
        except Exception as err:
            return {
                "available": False,
                "status": "error",
                "message": f"Error running crack model: {str(err)}",
                "target_classes": TARGET_CRACK_CLASSES,
                "detections": []
            }

# Singleton instance for import across backend
crack_detector = CrackDetector()
