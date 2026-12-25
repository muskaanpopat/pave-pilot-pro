# from pathlib import Path
# import uuid
# import json
# import math
# from datetime import datetime

# import requests

# from flask import Flask, request, send_file, jsonify
# from flask_cors import CORS
# from PIL import Image

# from predict import get_model_info, predict_image


# # ============================================================
# # FLASK APPLICATION
# # ============================================================

# app = Flask(__name__)

# CORS(app)


# # ============================================================
# # DIRECTORIES
# # ============================================================

# BASE_DIR = Path(__file__).resolve().parent

# UPLOAD_DIR = BASE_DIR / "uploads"
# OUTPUT_DIR = BASE_DIR / "outputs"
# INFERENCE_DIR = BASE_DIR / "inference"
# DATA_DIR = BASE_DIR / "data"

# POTHOLES_FILE = DATA_DIR / "potholes.json"

# # Indian/global dataset potholes
# GLOBAL_POTHOLES_FILE = BASE_DIR / "india_potholes.json"


# # ============================================================
# # CREATE DIRECTORIES
# # ============================================================

# UPLOAD_DIR.mkdir(
#     parents=True,
#     exist_ok=True
# )

# OUTPUT_DIR.mkdir(
#     parents=True,
#     exist_ok=True
# )

# INFERENCE_DIR.mkdir(
#     parents=True,
#     exist_ok=True
# )

# DATA_DIR.mkdir(
#     parents=True,
#     exist_ok=True
# )


# # ============================================================
# # INITIALIZE USER POTHOLE FILE
# # ============================================================

# if not POTHOLES_FILE.exists():

#     with open(
#         POTHOLES_FILE,
#         "w",
#         encoding="utf-8"
#     ) as f:

#         json.dump(
#             [],
#             f,
#             indent=4
#         )


# # ============================================================
# # NOMINATIM GEOCODING
# # ============================================================
# #
# # We use the place name entered by the user rather than
# # blindly trusting potentially incorrect frontend coordinates.
# #
# # Example:
# #
# # "dadar station"
# # "siddhivinayak temple dadar"
# #
# # The query is restricted toward Mumbai/Maharashtra/India.
# # ============================================================

# NOMINATIM_URL = (
#     "https://nominatim.openstreetmap.org/search"
# )

# GEOCODING_USER_AGENT = (
#     "INFRASCAN-Road-Health-Project/1.0 "
#     "(educational-project)"
# )


# # ============================================================
# # KNOWN MUMBAI PLACE ALIASES
# # ============================================================
# #
# # These help when a short user query produces a poor geocoding
# # result.
# # ============================================================

# KNOWN_PLACE_ALIASES = {

#     "dadar station":
#         "Dadar Railway Station, Mumbai, Maharashtra, India",

#     "dadar railway station":
#         "Dadar Railway Station, Mumbai, Maharashtra, India",

#     "dadar":
#         "Dadar, Mumbai, Maharashtra, India",

#     "siddhivinayak":
#         "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

#     "siddhivinayak temple":
#         "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

#     "siddhivinayak temple dadar":
#         "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

#     "siddhivinayak temple (dadar)":
#         "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

# }


# # ============================================================
# # HAVERSINE DISTANCE
# # ============================================================

# def haversine_distance(
#     lat1,
#     lon1,
#     lat2,
#     lon2
# ):
#     """
#     Distance between two GPS coordinates in meters.
#     """

#     earth_radius = 6371000.0

#     lat1_rad = math.radians(
#         float(lat1)
#     )

#     lat2_rad = math.radians(
#         float(lat2)
#     )

#     delta_lat = math.radians(
#         float(lat2) - float(lat1)
#     )

#     delta_lon = math.radians(
#         float(lon2) - float(lon1)
#     )

#     a = (
#         math.sin(delta_lat / 2) ** 2
#         +
#         math.cos(lat1_rad)
#         *
#         math.cos(lat2_rad)
#         *
#         math.sin(delta_lon / 2) ** 2
#     )

#     c = (
#         2
#         *
#         math.atan2(
#             math.sqrt(a),
#             math.sqrt(
#                 max(
#                     0.0,
#                     1.0 - a
#                 )
#             )
#         )
#     )

#     return earth_radius * c


# # ============================================================
# # GEOCODE PLACE NAME
# # ============================================================

# def geocode_place(
#     place_name
# ):
#     """
#     Convert a user-entered place name into GPS coordinates.

#     Returns:

#         {
#             "latitude": ...,
#             "longitude": ...,
#             "display_name": ...,
#             "source": "Nominatim"
#         }

#     or None if no suitable result is found.
#     """

#     if place_name is None:

#         return None

#     place_name = str(
#         place_name
#     ).strip()

#     if not place_name:

#         return None

#     # --------------------------------------------------------
#     # Normalize query
#     # --------------------------------------------------------

#     normalized_query = (
#         place_name
#         .lower()
#         .strip()
#     )

#     # Remove some punctuation differences.
#     normalized_query = (
#         normalized_query
#         .replace(",", "")
#         .replace("  ", " ")
#     )

#     # --------------------------------------------------------
#     # Use known alias when available.
#     # --------------------------------------------------------

#     query = KNOWN_PLACE_ALIASES.get(
#         normalized_query,
#         None
#     )

#     if query is None:

#         query = (
#             f"{place_name}, "
#             "Mumbai, Maharashtra, India"
#         )

#     print()
#     print(
#         "GEOCODING PLACE:"
#     )

#     print(
#         "User input:",
#         place_name
#     )

#     print(
#         "Geocoding query:",
#         query
#     )

#     params = {

#         "q":
#             query,

#         "format":
#             "json",

#         "limit":
#             5,

#         "addressdetails":
#             1,

#         "countrycodes":
#             "in"

#     }

#     headers = {

#         "User-Agent":
#             GEOCODING_USER_AGENT,

#         "Accept-Language":
#             "en"

#     }

#     try:

#         response = requests.get(
#             NOMINATIM_URL,
#             params=params,
#             headers=headers,
#             timeout=15
#         )

#         response.raise_for_status()

#         results = response.json()

#     except Exception as error:

#         print(
#             "GEOCODING ERROR:",
#             str(error)
#         )

#         return None

#     if not isinstance(
#         results,
#         list
#     ):

#         return None

#     # --------------------------------------------------------
#     # Prefer results that appear to be in Mumbai.
#     # --------------------------------------------------------

#     def result_score(result):

#         display_name = str(
#             result.get(
#                 "display_name",
#                 ""
#             )
#         ).lower()

#         address = result.get(
#             "address",
#             {}
#         )

#         if not isinstance(
#             address,
#             dict
#         ):

#             address = {}

#         score = 0

#         if "mumbai" in display_name:

#             score += 100

#         if "maharashtra" in display_name:

#             score += 50

#         if (
#             str(
#                 address.get(
#                     "city",
#                     ""
#                 )
#             ).lower()
#             == "mumbai"
#         ):

#             score += 100

#         if (
#             "mumbai"
#             in
#             str(
#                 address.get(
#                     "city_district",
#                     ""
#                 )
#             ).lower()
#         ):

#             score += 50

#         if (
#             "mumbai"
#             in
#             str(
#                 address.get(
#                     "state_district",
#                     ""
#                 )
#             ).lower()
#         ):

#             score += 30

#         # Prefer exact/strongly matching text.
#         input_words = set(
#             normalized_query.split()
#         )

#         display_words = set(
#             display_name.split()
#         )

#         matching_words = (
#             input_words
#             &
#             display_words
#         )

#         score += (
#             len(matching_words)
#             *
#             5
#         )

#         return score

#     results = sorted(
#         results,
#         key=result_score,
#         reverse=True
#     )

#     # --------------------------------------------------------
#     # Examine candidates.
#     # --------------------------------------------------------

#     for result in results:

#         try:

#             latitude = float(
#                 result["lat"]
#             )

#             longitude = float(
#                 result["lon"]
#             )

#         except (
#             KeyError,
#             TypeError,
#             ValueError
#         ):

#             continue

#         display_name = result.get(
#             "display_name",
#             place_name
#         )

#         print(
#             "Candidate:",
#             display_name
#         )

#         print(
#             "Coordinates:",
#             latitude,
#             longitude
#         )

#         # Mumbai approximate geographic bounds.
#         #
#         # This prevents a bad search result from sending the
#         # route to Delhi/Bandra/another unrelated location.
#         if not (
#             18.85
#             <=
#             latitude
#             <=
#             19.35
#         ):

#             continue

#         if not (
#             72.70
#             <=
#             longitude
#             <=
#             73.10
#         ):

#             continue

#         return {

#             "latitude":
#                 latitude,

#             "longitude":
#                 longitude,

#             "display_name":
#                 display_name,

#             "source":
#                 "Nominatim"

#         }

#     return None


# # ============================================================
# # RESOLVE LOCATION
# # ============================================================

# def resolve_location(
#     location_name,
#     latitude=None,
#     longitude=None
# ):
#     """
#     Resolve a location.

#     Priority:

#     1. If a valid place name is provided, geocode it.
#     2. Otherwise use supplied coordinates.

#     This is important because a frontend geocoder may return
#     incorrect coordinates for ambiguous names.
#     """

#     if (
#         location_name
#         and
#         str(location_name).strip()
#     ):

#         geocoded = geocode_place(
#             location_name
#         )

#         if geocoded is not None:

#             return geocoded

#     # --------------------------------------------------------
#     # Fall back to supplied coordinates.
#     # --------------------------------------------------------

#     if (
#         latitude is not None
#         and
#         longitude is not None
#     ):

#         try:

#             latitude = float(
#                 latitude
#             )

#             longitude = float(
#                 longitude
#             )

#             if (
#                 -90 <= latitude <= 90
#                 and
#                 -180 <= longitude <= 180
#             ):

#                 return {

#                     "latitude":
#                         latitude,

#                     "longitude":
#                         longitude,

#                     "display_name":
#                         location_name
#                         or
#                         "Coordinate location",

#                     "source":
#                         "Frontend coordinates"

#                 }

#         except (
#             TypeError,
#             ValueError
#         ):

#             pass

#     return None


# # ============================================================
# # LOAD USER POTHOLES
# # ============================================================

# def load_potholes():

#     try:

#         with open(
#             POTHOLES_FILE,
#             "r",
#             encoding="utf-8"
#         ) as f:

#             data = json.load(f)

#         if not isinstance(
#             data,
#             list
#         ):

#             return []

#         return data

#     except (
#         FileNotFoundError,
#         json.JSONDecodeError
#     ):

#         return []


# # ============================================================
# # SAVE USER POTHOLES
# # ============================================================

# def save_potholes(
#     potholes
# ):

#     with open(
#         POTHOLES_FILE,
#         "w",
#         encoding="utf-8"
#     ) as f:

#         json.dump(
#             potholes,
#             f,
#             indent=4
#         )


# # ============================================================
# # CREATE FILE URL
# # ============================================================

# def create_file_url(
#     route,
#     filename
# ):

#     return (
#         "http://127.0.0.1:5000"
#         f"{route}"
#         f"/{filename}"
#     )


# # ============================================================
# # PREPARE IMAGE FOR YOLO
# # ============================================================

# def prepare_image_for_inference(
#     original_path,
#     inference_path
# ):

#     try:

#         print()
#         print(
#             "Preparing image for YOLO inference..."
#         )

#         with Image.open(
#             original_path
#         ) as img:

#             print(
#                 "Original image size:",
#                 img.size
#             )

#             print(
#                 "Original image mode:",
#                 img.mode
#             )

#             if img.mode != "RGB":

#                 img = img.convert(
#                     "RGB"
#                 )

#             max_dimension = 1600

#             width, height = img.size

#             if (
#                 width > max_dimension
#                 or
#                 height > max_dimension
#             ):

#                 scale = min(
#                     max_dimension / width,
#                     max_dimension / height
#                 )

#                 new_width = max(
#                     1,
#                     int(width * scale)
#                 )

#                 new_height = max(
#                     1,
#                     int(height * scale)
#                 )

#                 print(
#                     "Resizing inference image:"
#                 )

#                 print(
#                     f"{width}x{height}"
#                     " -> "
#                     f"{new_width}x{new_height}"
#                 )

#                 img = img.resize(
#                     (
#                         new_width,
#                         new_height
#                     ),
#                     Image.Resampling.LANCZOS
#                 )

#             img.save(
#                 inference_path,
#                 format="JPEG",
#                 quality=85,
#                 optimize=True
#             )

#             print(
#                 "Inference image saved:",
#                 inference_path
#             )

#             print(
#                 "Inference image size:",
#                 img.size
#             )

#         return True

#     except Exception as error:

#         print(
#             "ERROR PREPARING IMAGE:"
#         )

#         print(
#             str(error)
#         )

#         raise


# # ============================================================
# # OSRM CONFIGURATION
# # ============================================================

# OSRM_BASE_URL = (
#     "https://router.project-osrm.org"
# )

# OSRM_ROUTE_URL = (
#     f"{OSRM_BASE_URL}/route/v1/driving"
# )


# # ============================================================
# # ROUTE RISK CONFIGURATION
# # ============================================================

# POTHOLE_CORRIDOR_METERS = 40.0

# SEVERITY_WEIGHTS = {

#     "minor":
#         1.0,

#     "moderate":
#         3.0,

#     "severe":
#         6.0

# }


# # ============================================================
# # POINT TO SEGMENT DISTANCE
# # ============================================================

# def distance_point_to_segment(
#     latitude,
#     longitude,
#     segment_start,
#     segment_end
# ):
#     """
#     Approximate distance between a GPS point and a route
#     segment.

#     Uses a local equirectangular projection, which is much
#     better than checking only route vertices.
#     """

#     try:

#         lat1 = float(
#             segment_start[0]
#         )

#         lon1 = float(
#             segment_start[1]
#         )

#         lat2 = float(
#             segment_end[0]
#         )

#         lon2 = float(
#             segment_end[1]
#         )

#         lat = float(
#             latitude
#         )

#         lon = float(
#             longitude
#         )

#     except (
#         TypeError,
#         ValueError,
#         IndexError
#     ):

#         return float("inf")

#     mean_lat = math.radians(
#         (
#             lat1
#             +
#             lat2
#         )
#         /
#         2
#     )

#     meters_per_degree_lat = 111320.0

#     meters_per_degree_lon = (
#         111320.0
#         *
#         math.cos(
#             mean_lat
#         )
#     )

#     x1 = (
#         lon1
#         *
#         meters_per_degree_lon
#     )

#     y1 = (
#         lat1
#         *
#         meters_per_degree_lat
#     )

#     x2 = (
#         lon2
#         *
#         meters_per_degree_lon
#     )

#     y2 = (
#         lat2
#         *
#         meters_per_degree_lat
#     )

#     px = (
#         lon
#         *
#         meters_per_degree_lon
#     )

#     py = (
#         lat
#         *
#         meters_per_degree_lat
#     )

#     dx = x2 - x1
#     dy = y2 - y1

#     segment_length_squared = (
#         dx * dx
#         +
#         dy * dy
#     )

#     if segment_length_squared == 0:

#         return math.sqrt(
#             (
#                 px - x1
#             ) ** 2
#             +
#             (
#                 py - y1
#             ) ** 2
#         )

#     t = (
#         (
#             (px - x1) * dx
#             +
#             (py - y1) * dy
#         )
#         /
#         segment_length_squared
#     )

#     t = max(
#         0.0,
#         min(
#             1.0,
#             t
#         )
#     )

#     closest_x = (
#         x1
#         +
#         t * dx
#     )

#     closest_y = (
#         y1
#         +
#         t * dy
#     )

#     return math.sqrt(
#         (
#             px - closest_x
#         ) ** 2
#         +
#         (
#             py - closest_y
#         ) ** 2
#     )


# # ============================================================
# # DISTANCE FROM POINT TO ROUTE
# # ============================================================

# def minimum_distance_to_route(
#     latitude,
#     longitude,
#     route_coordinates
# ):
#     """
#     Calculate minimum distance from a pothole to any route
#     segment.
#     """

#     if not route_coordinates:

#         return float("inf")

#     if len(
#         route_coordinates
#     ) == 1:

#         return haversine_distance(
#             latitude,
#             longitude,
#             route_coordinates[0][0],
#             route_coordinates[0][1]
#         )

#     minimum_distance = float(
#         "inf"
#     )

#     for index in range(
#         len(route_coordinates) - 1
#     ):

#         distance = (
#             distance_point_to_segment(
#                 latitude,
#                 longitude,
#                 route_coordinates[index],
#                 route_coordinates[index + 1]
#             )
#         )

#         if distance < minimum_distance:

#             minimum_distance = distance

#     return minimum_distance


# # ============================================================
# # LOAD GLOBAL INDIA POTHOLES
# # ============================================================

# def load_global_potholes():

#     try:

#         if not GLOBAL_POTHOLES_FILE.exists():

#             print(
#                 "Global pothole file NOT FOUND:",
#                 GLOBAL_POTHOLES_FILE
#             )

#             return []

#         with open(
#             GLOBAL_POTHOLES_FILE,
#             "r",
#             encoding="utf-8"
#         ) as file:

#             data = json.load(
#                 file
#             )

#         # ----------------------------------------------------
#         # Expected:
#         #
#         # {
#         #     "potholes": [...]
#         # }
#         # ----------------------------------------------------

#         if isinstance(
#             data,
#             dict
#         ):

#             potholes = data.get(
#                 "potholes",
#                 []
#             )

#         # Also support a direct list just in case.
#         elif isinstance(
#             data,
#             list
#         ):

#             potholes = data

#         else:

#             return []

#         if not isinstance(
#             potholes,
#             list
#         ):

#             return []

#         print(
#             "Global India potholes loaded:",
#             len(potholes)
#         )

#         return potholes

#     except (
#         FileNotFoundError,
#         json.JSONDecodeError
#     ) as error:

#         print(
#             "ERROR LOADING GLOBAL POTHOLES:",
#             str(error)
#         )

#         return []


# # ============================================================
# # NORMALIZE POTHOLE
# # ============================================================

# def normalize_pothole(
#     pothole,
#     source_default
# ):
#     """
#     Normalize different pothole JSON formats into the same
#     structure.
#     """

#     if not isinstance(
#         pothole,
#         dict
#     ):

#         return None

#     normalized = {
#         **pothole
#     }

#     latitude = normalized.get(
#         "latitude",
#         normalized.get(
#             "lat"
#         )
#     )

#     longitude = normalized.get(
#         "longitude",
#         normalized.get(
#             "lng"
#         )
#     )

#     try:

#         latitude = float(
#             latitude
#         )

#         longitude = float(
#             longitude
#         )

#     except (
#         TypeError,
#         ValueError
#     ):

#         return None

#     if not (
#         -90 <= latitude <= 90
#     ):

#         return None

#     if not (
#         -180 <= longitude <= 180
#     ):

#         return None

#     severity = str(
#         normalized.get(
#             "severity",
#             "minor"
#         )
#     ).lower()

#     if severity not in SEVERITY_WEIGHTS:

#         severity = "minor"

#     normalized[
#         "latitude"
#     ] = latitude

#     normalized[
#         "longitude"
#     ] = longitude

#     normalized[
#         "severity"
#     ] = severity

#     normalized[
#         "confidence"
#     ] = normalized.get(
#         "confidence",
#         0
#     )

#     normalized[
#         "depth"
#     ] = normalized.get(
#         "depth",
#         "Not available"
#     )

#     normalized[
#         "street"
#     ] = normalized.get(
#         "street",
#         "GPS detected location"
#     )

#     normalized[
#         "source"
#     ] = normalized.get(
#         "source",
#         source_default
#     )

#     return normalized


# # ============================================================
# # COMBINE USER + INDIA DATASET POTHOLES
# # ============================================================

# def load_all_route_potholes():

#     user_potholes = load_potholes()

#     global_potholes = load_global_potholes()

#     combined = []

#     # --------------------------------------------------------
#     # USER POTHOLES
#     # --------------------------------------------------------

#     for pothole in user_potholes:

#         normalized = normalize_pothole(
#             pothole,
#             "User Detection / YOLOv8"
#         )

#         if normalized is not None:

#             combined.append(
#                 normalized
#             )

#     # --------------------------------------------------------
#     # GLOBAL / INDIA DATASET
#     # --------------------------------------------------------

#     for pothole in global_potholes:

#         normalized = normalize_pothole(
#             pothole,
#             "Indian Pothole Dataset + YOLOv8"
#         )

#         if normalized is not None:

#             combined.append(
#                 normalized
#             )

#     print()
#     print(
#         "USER POTHOLES:",
#         len(user_potholes)
#     )

#     print(
#         "GLOBAL INDIA POTHOLES:",
#         len(global_potholes)
#     )

#     print(
#         "TOTAL VALID POTHOLES:",
#         len(combined)
#     )

#     return combined


# # ============================================================
# # ANALYZE ROUTE POTHOLES
# # ============================================================

# def analyze_route_potholes(
#     route_coordinates,
#     all_potholes
# ):

#     route_potholes = []

#     minor_count = 0
#     moderate_count = 0
#     severe_count = 0

#     total_risk = 0.0

#     for pothole in all_potholes:

#         try:

#             latitude = float(
#                 pothole["latitude"]
#             )

#             longitude = float(
#                 pothole["longitude"]
#             )

#         except (
#             KeyError,
#             TypeError,
#             ValueError
#         ):

#             continue

#         distance = minimum_distance_to_route(
#             latitude,
#             longitude,
#             route_coordinates
#         )

#         if (
#             distance
#             <=
#             POTHOLE_CORRIDOR_METERS
#         ):

#             severity = str(
#                 pothole.get(
#                     "severity",
#                     "minor"
#                 )
#             ).lower()

#             if severity not in SEVERITY_WEIGHTS:

#                 severity = "minor"

#             severity_weight = (
#                 SEVERITY_WEIGHTS[
#                     severity
#                 ]
#             )

#             proximity_factor = max(
#                 0.25,
#                 1.0
#                 -
#                 (
#                     distance
#                     /
#                     POTHOLE_CORRIDOR_METERS
#                 )
#                 *
#                 0.75
#             )

#             pothole_risk = (
#                 severity_weight
#                 *
#                 proximity_factor
#             )

#             normalized = {
#                 **pothole,

#                 "distance_to_route_m":
#                     round(
#                         distance,
#                         2
#                     ),

#                 "risk_weight":
#                     round(
#                         pothole_risk,
#                         3
#                     )

#             }

#             route_potholes.append(
#                 normalized
#             )

#             total_risk += (
#                 pothole_risk
#             )

#             if severity == "minor":

#                 minor_count += 1

#             elif severity == "moderate":

#                 moderate_count += 1

#             elif severity == "severe":

#                 severe_count += 1

#     return {

#         "potholes":
#             route_potholes,

#         "count":
#             len(route_potholes),

#         "risk_score":
#             round(
#                 total_risk,
#                 3
#             ),

#         "minor":
#             minor_count,

#         "moderate":
#             moderate_count,

#         "severe":
#             severe_count

#     }


# # ============================================================
# # NORMALIZE VALUE
# # ============================================================

# def normalize_value(
#     value,
#     minimum,
#     maximum
# ):

#     if maximum == minimum:

#         return 0.0

#     return (
#         (
#             value
#             -
#             minimum
#         )
#         /
#         (
#             maximum
#             -
#             minimum
#         )
#     )


# # ============================================================
# # CALCULATE HEALTH SCORE
# # ============================================================

# def calculate_health_score(
#     distance_km,
#     duration_minutes,
#     pothole_risk,
#     maximum_risk
# ):

#     if maximum_risk <= 0:

#         risk_component = 0.0

#     else:

#         risk_component = (
#             pothole_risk
#             /
#             maximum_risk
#         )

#     risk_component = max(
#         0.0,
#         min(
#             risk_component,
#             1.0
#         )
#     )

#     health_score = (
#         100
#         -
#         (
#             risk_component
#             *
#             100
#         )
#     )

#     # Detour penalty.
#     if distance_km > 20:

#         health_score -= 5

#     elif distance_km > 15:

#         health_score -= 3

#     elif distance_km > 10:

#         health_score -= 1

#     health_score = max(
#         0,
#         min(
#             round(
#                 health_score
#             ),
#             100
#         )
#     )

#     return health_score


# # ============================================================
# # GET ROUTES FROM OSRM
# # ============================================================

# def get_osrm_routes(
#     origin_latitude,
#     origin_longitude,
#     destination_latitude,
#     destination_longitude
# ):

#     coordinates = (
#         f"{origin_longitude},"
#         f"{origin_latitude};"
#         f"{destination_longitude},"
#         f"{destination_latitude}"
#     )

#     params = {

#         "alternatives":
#             "true",

#         "steps":
#             "false",

#         "overview":
#             "full",

#         "geometries":
#             "geojson"

#     }

#     print()
#     print(
#         "OSRM REQUEST:"
#     )

#     print(
#         "Origin:",
#         origin_latitude,
#         origin_longitude
#     )

#     print(
#         "Destination:",
#         destination_latitude,
#         destination_longitude
#     )

#     response = requests.get(
#         f"{OSRM_ROUTE_URL}/{coordinates}",
#         params=params,
#         timeout=20
#     )

#     response.raise_for_status()

#     data = response.json()

#     if data.get(
#         "code"
#     ) != "Ok":

#         raise RuntimeError(
#             "OSRM could not find a route."
#         )

#     routes = data.get(
#         "routes",
#         []
#     )

#     if not routes:

#         raise RuntimeError(
#             "No driving routes were returned."
#         )

#     return routes


# # ============================================================
# # CONVERT OSRM ROUTE
# # ============================================================

# def convert_osrm_route(
#     osrm_route,
#     route_index,
#     all_potholes
# ):

#     geometry = (
#         osrm_route.get(
#             "geometry",
#             {}
#         )
#     )

#     coordinates = geometry.get(
#         "coordinates",
#         []
#     )

#     path = []

#     for coordinate in coordinates:

#         if (
#             not isinstance(
#                 coordinate,
#                 list
#             )
#             or
#             len(coordinate) < 2
#         ):

#             continue

#         longitude = coordinate[0]
#         latitude = coordinate[1]

#         try:

#             path.append(
#                 [
#                     float(latitude),
#                     float(longitude)
#                 ]
#             )

#         except (
#             TypeError,
#             ValueError
#         ):

#             continue

#     distance_meters = float(
#         osrm_route.get(
#             "distance",
#             0
#         )
#     )

#     duration_seconds = float(
#         osrm_route.get(
#             "duration",
#             0
#         )
#     )

#     distance_km = (
#         distance_meters
#         /
#         1000.0
#     )

#     duration_minutes = (
#         duration_seconds
#         /
#         60.0
#     )

#     pothole_analysis = (
#         analyze_route_potholes(
#             path,
#             all_potholes
#         )
#     )

#     return {

#         "raw_route":
#             osrm_route,

#         "path":
#             path,

#         "distance_km":
#             round(
#                 distance_km,
#                 2
#             ),

#         "duration_minutes":
#             round(
#                 duration_minutes
#             ),

#         "pothole_analysis":
#             pothole_analysis

#     }


# # ============================================================
# # ROUTE COLORS
# # ============================================================

# ROUTE_COLORS = [

#     "#22c55e",

#     "#f97316",

#     "#ef4444",

#     "#3b82f6",

#     "#a855f7"

# ]


# # ============================================================
# # BUILD ROUTE DESCRIPTION
# # ============================================================

# def build_route_description(
#     route
# ):

#     analysis = route[
#         "pothole_analysis"
#     ]

#     pothole_count = analysis[
#         "count"
#     ]

#     severe = analysis[
#         "severe"
#     ]

#     moderate = analysis[
#         "moderate"
#     ]

#     minor = analysis[
#         "minor"
#     ]

#     if pothole_count == 0:

#         return (
#             "No known potholes detected "
#             "within the route safety corridor. "
#             "This route has the lowest known "
#             "pothole risk."
#         )

#     if severe > 0:

#         return (
#             f"{pothole_count} pothole(s) detected "
#             f"near the route, including "
#             f"{severe} severe pothole(s). "
#             "Vehicle damage risk is elevated."
#         )

#     if moderate > 0:

#         return (
#             f"{pothole_count} pothole(s) detected "
#             f"near the route "
#             f"({minor} minor, "
#             f"{moderate} moderate). "
#             "Use caution."
#         )

#     return (
#         f"{pothole_count} minor pothole(s) "
#         "detected near the route. "
#         "Overall pothole risk is relatively low."
#     )


# # ============================================================
# # CREATE ROUTE OPTIONS
# # ============================================================

# def create_route_options(
#     converted_routes
# ):

#     if not converted_routes:

#         return []

#     maximum_risk = max(

#         [
#             route[
#                 "pothole_analysis"
#             ][
#                 "risk_score"
#             ]

#             for route
#             in converted_routes
#         ]

#         or

#         [0]

#     )

#     # --------------------------------------------------------
#     # Health score
#     # --------------------------------------------------------

#     for route in converted_routes:

#         route[
#             "health_score"
#         ] = calculate_health_score(

#             route[
#                 "distance_km"
#             ],

#             route[
#                 "duration_minutes"
#             ],

#             route[
#                 "pothole_analysis"
#             ][
#                 "risk_score"
#             ],

#             maximum_risk

#         )

#     # --------------------------------------------------------
#     # Fastest
#     # --------------------------------------------------------

#     fastest_index = min(

#         range(
#             len(
#                 converted_routes
#             )
#         ),

#         key=lambda index:
#             converted_routes[index][
#                 "duration_minutes"
#             ]

#     )

#     # --------------------------------------------------------
#     # Safest
#     # --------------------------------------------------------

#     safest_index = max(

#         range(
#             len(
#                 converted_routes
#             )
#         ),

#         key=lambda index:
#             converted_routes[index][
#                 "health_score"
#             ]

#     )

#     # --------------------------------------------------------
#     # Values
#     # --------------------------------------------------------

#     risks = [

#         route[
#             "pothole_analysis"
#         ][
#             "risk_score"
#         ]

#         for route
#         in converted_routes

#     ]

#     durations = [

#         route[
#             "duration_minutes"
#         ]

#         for route
#         in converted_routes

#     ]

#     distances = [

#         route[
#             "distance_km"
#         ]

#         for route
#         in converted_routes

#     ]

#     min_risk = min(
#         risks
#     )

#     max_risk = max(
#         risks
#     )

#     min_duration = min(
#         durations
#     )

#     max_duration = max(
#         durations
#     )

#     min_distance = min(
#         distances
#     )

#     max_distance = max(
#         distances
#     )

#     # --------------------------------------------------------
#     # Routing score
#     # --------------------------------------------------------

#     for route in converted_routes:

#         normalized_risk = normalize_value(

#             route[
#                 "pothole_analysis"
#             ][
#                 "risk_score"
#             ],

#             min_risk,
#             max_risk

#         )

#         normalized_time = normalize_value(

#             route[
#                 "duration_minutes"
#             ],

#             min_duration,
#             max_duration

#         )

#         normalized_distance = normalize_value(

#             route[
#                 "distance_km"
#             ],

#             min_distance,
#             max_distance

#         )

#         route[
#             "routing_score"
#         ] = (

#             normalized_risk
#             *
#             0.55

#             +

#             normalized_time
#             *
#             0.25

#             +

#             normalized_distance
#             *
#             0.20

#         )

#     # --------------------------------------------------------
#     # Recommended
#     # --------------------------------------------------------

#     recommended_index = min(

#         range(
#             len(
#                 converted_routes
#             )
#         ),

#         key=lambda index:
#             converted_routes[index][
#                 "routing_score"
#             ]

#     )

#     # --------------------------------------------------------
#     # Build options
#     # --------------------------------------------------------

#     route_options = []

#     for index, route in enumerate(
#         converted_routes
#     ):

#         if index == recommended_index:

#             status = "recommended"

#             name = "Safest Route"

#         elif index == fastest_index:

#             status = "alternate"

#             name = "Fastest Route"

#         else:

#             status = "avoid"

#             name = "Avoid — High Risk"

#         pothole_analysis = route[
#             "pothole_analysis"
#         ]

#         route_options.append({

#             "id":
#                 f"R{index + 1}",

#             "name":
#                 name,

#             "distance":
#                 f"{route['distance_km']:.1f} km",

#             "time":
#                 f"{route['duration_minutes']} min",

#             "potholes":
#                 pothole_analysis[
#                     "count"
#                 ],

#             "healthScore":
#                 route[
#                     "health_score"
#                 ],

#             "status":
#                 status,

#             "path":
#                 route[
#                     "path"
#                 ],

#             "color":
#                 ROUTE_COLORS[
#                     index
#                     %
#                     len(
#                         ROUTE_COLORS
#                     )
#                 ],

#             "description":
#                 build_route_description(
#                     route
#                 ),

#             "severityBreakdown": {

#                 "minor":
#                     pothole_analysis[
#                         "minor"
#                     ],

#                 "moderate":
#                     pothole_analysis[
#                         "moderate"
#                     ],

#                 "severe":
#                     pothole_analysis[
#                         "severe"
#                     ]

#             },

#             "riskScore":
#                 pothole_analysis[
#                     "risk_score"
#                 ],

#             "routingScore":
#                 round(
#                     route[
#                         "routing_score"
#                     ],
#                     4
#                 ),

#             "potholeDetails":
#                 pothole_analysis[
#                     "potholes"
#                 ]

#         })

#     status_order = {

#         "recommended":
#             0,

#         "alternate":
#             1,

#         "avoid":
#             2

#     }

#     route_options.sort(

#         key=lambda route:
#             status_order.get(
#                 route[
#                     "status"
#                 ],
#                 99
#             )

#     )

#     return route_options


# # ============================================================
# # ROUTE SUGGESTION API
# # ============================================================

# @app.route(
#     "/suggest-routes",
#     methods=["POST"]
# )
# def suggest_routes():

#     try:

#         data = request.get_json(
#             silent=True
#         )

#         if not data:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "No JSON data provided."

#             }), 400

#         # ====================================================
#         # READ ORIGIN / DESTINATION
#         # ====================================================

#         origin = data.get(
#             "origin"
#         )

#         destination = data.get(
#             "destination"
#         )

#         # ----------------------------------------------------
#         # Origin name
#         # ----------------------------------------------------

#         origin_name = None

#         if isinstance(
#             origin,
#             str
#         ):

#             origin_name = origin

#         elif isinstance(
#             origin,
#             dict
#         ):

#             origin_name = (
#                 origin.get(
#                     "name"
#                 )
#                 or
#                 origin.get(
#                     "address"
#                 )
#                 or
#                 origin.get(
#                     "label"
#                 )
#             )

#         origin_name = (
#             origin_name
#             or
#             data.get(
#                 "origin_name"
#             )
#         )

#         # ----------------------------------------------------
#         # Destination name
#         # ----------------------------------------------------

#         destination_name = None

#         if isinstance(
#             destination,
#             str
#         ):

#             destination_name = destination

#         elif isinstance(
#             destination,
#             dict
#         ):

#             destination_name = (
#                 destination.get(
#                     "name"
#                 )
#                 or
#                 destination.get(
#                     "address"
#                 )
#                 or
#                 destination.get(
#                     "label"
#                 )
#             )

#         destination_name = (
#             destination_name
#             or
#             data.get(
#                 "destination_name"
#             )
#         )

#         # ====================================================
#         # READ SUPPLIED COORDINATES
#         # ====================================================

#         origin_latitude = None
#         origin_longitude = None

#         destination_latitude = None
#         destination_longitude = None

#         if isinstance(
#             origin,
#             dict
#         ):

#             origin_latitude = origin.get(
#                 "latitude",
#                 origin.get(
#                     "lat"
#                 )
#             )

#             origin_longitude = origin.get(
#                 "longitude",
#                 origin.get(
#                     "lng"
#                 )
#             )

#         else:

#             origin_latitude = data.get(
#                 "origin_latitude"
#             )

#             origin_longitude = data.get(
#                 "origin_longitude"
#             )

#         if isinstance(
#             destination,
#             dict
#         ):

#             destination_latitude = destination.get(
#                 "latitude",
#                 destination.get(
#                     "lat"
#                 )
#             )

#             destination_longitude = destination.get(
#                 "longitude",
#                 destination.get(
#                     "lng"
#                 )
#             )

#         else:

#             destination_latitude = data.get(
#                 "destination_latitude"
#             )

#             destination_longitude = data.get(
#                 "destination_longitude"
#             )

#         # ====================================================
#         # RESOLVE ORIGIN
#         # ====================================================

#         resolved_origin = resolve_location(

#             origin_name,

#             origin_latitude,

#             origin_longitude

#         )

#         if resolved_origin is None:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     (
#                         "Could not locate the starting point. "
#                         "Please enter a more specific place name."
#                     )

#             }), 400

#         # ====================================================
#         # RESOLVE DESTINATION
#         # ====================================================

#         resolved_destination = resolve_location(

#             destination_name,

#             destination_latitude,

#             destination_longitude

#         )

#         if resolved_destination is None:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     (
#                         "Could not locate the destination. "
#                         "Please enter a more specific place name."
#                     )

#             }), 400

#         # ====================================================
#         # FINAL COORDINATES
#         # ====================================================

#         origin_latitude = float(
#             resolved_origin[
#                 "latitude"
#             ]
#         )

#         origin_longitude = float(
#             resolved_origin[
#                 "longitude"
#             ]
#         )

#         destination_latitude = float(
#             resolved_destination[
#                 "latitude"
#             ]
#         )

#         destination_longitude = float(
#             resolved_destination[
#                 "longitude"
#             ]
#         )

#         # ====================================================
#         # DEBUG
#         # ====================================================

#         print()
#         print("=" * 80)
#         print(
#             "INFRASCAN ROUTE REQUEST"
#         )
#         print("=" * 80)

#         print()
#         print(
#             "USER ORIGIN:",
#             origin_name
#         )

#         print(
#             "RESOLVED ORIGIN:",
#             resolved_origin[
#                 "display_name"
#             ]
#         )

#         print(
#             "ORIGIN COORDINATES:",
#             origin_latitude,
#             origin_longitude
#         )

#         print()
#         print(
#             "USER DESTINATION:",
#             destination_name
#         )

#         print(
#             "RESOLVED DESTINATION:",
#             resolved_destination[
#                 "display_name"
#             ]
#         )

#         print(
#             "DESTINATION COORDINATES:",
#             destination_latitude,
#             destination_longitude
#         )

#         print("=" * 80)

#         # ====================================================
#         # LOAD POTHOLES
#         # ====================================================

#         all_potholes = (
#             load_all_route_potholes()
#         )

#         print()
#         print(
#             "TOTAL POTHOLES AVAILABLE FOR ROUTING:",
#             len(
#                 all_potholes
#             )
#         )

#         # ====================================================
#         # OSRM
#         # ====================================================

#         print()
#         print(
#             "Requesting routes from OSRM..."
#         )

#         osrm_routes = get_osrm_routes(

#             origin_latitude,

#             origin_longitude,

#             destination_latitude,

#             destination_longitude

#         )

#         print(
#             "OSRM routes returned:",
#             len(
#                 osrm_routes
#             )
#         )

#         # ====================================================
#         # CONVERT + ANALYZE
#         # ====================================================

#         converted_routes = []

#         for index, osrm_route in enumerate(
#             osrm_routes
#         ):

#             converted = convert_osrm_route(

#                 osrm_route,

#                 index,

#                 all_potholes

#             )

#             converted_routes.append(
#                 converted
#             )

#         # ====================================================
#         # CREATE ROUTE OPTIONS
#         # ====================================================

#         route_options = (
#             create_route_options(
#                 converted_routes
#             )
#         )

#         if not route_options:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "Unable to create route suggestions."

#             }), 500

#         # ====================================================
#         # MAP POTHOLES
#         # ====================================================
#         #
#         # IMPORTANT:
#         #
#         # This sends ALL valid potholes to the frontend.
#         #
#         # Routes.tsx can now render these markers independently
#         # of the route risk calculation.
#         # ====================================================

#         map_potholes = []

#         for pothole in all_potholes:

#             map_potholes.append(
#                 pothole
#             )

#         # ====================================================
#         # ROUTE ANALYSIS DEBUG
#         # ====================================================

#         print()

#         print(
#             "=" * 80
#         )

#         print(
#             "ROUTE ANALYSIS"
#         )

#         print(
#             "=" * 80
#         )

#         for route in route_options:

#             print(

#                 route["id"],

#                 "|",

#                 route["name"],

#                 "|",

#                 route["distance"],

#                 "|",

#                 route["time"],

#                 "| Potholes:",

#                 route["potholes"],

#                 "| Health:",

#                 route["healthScore"]

#             )

#         print()

#         # ====================================================
#         # RESPONSE
#         # ====================================================

#         return jsonify({

#             "success":
#                 True,

#             # ------------------------------------------------
#             # User-entered locations
#             # ------------------------------------------------

#             "origin_name":
#                 origin_name,

#             "destination_name":
#                 destination_name,

#             # ------------------------------------------------
#             # Correctly resolved coordinates
#             # ------------------------------------------------

#             "origin":
#                 {

#                     "latitude":
#                         origin_latitude,

#                     "longitude":
#                         origin_longitude,

#                     "display_name":
#                         resolved_origin[
#                             "display_name"
#                         ],

#                     "geocoding_source":
#                         resolved_origin[
#                             "source"
#                         ]

#                 },

#             "destination":
#                 {

#                     "latitude":
#                         destination_latitude,

#                     "longitude":
#                         destination_longitude,

#                     "display_name":
#                         resolved_destination[
#                             "display_name"
#                         ],

#                     "geocoding_source":
#                         resolved_destination[
#                             "source"
#                         ]

#                 },

#             # ------------------------------------------------
#             # Route information
#             # ------------------------------------------------

#             "route_count":
#                 len(
#                     route_options
#                 ),

#             "routing_engine":
#                 "OSRM",

#             "routing_method":
#                 (
#                     "OSRM alternative routes + "
#                     "INFRASCAN pothole-aware risk scoring"
#                 ),

#             # ------------------------------------------------
#             # Pothole information
#             # ------------------------------------------------

#             "potholes_considered":
#                 len(
#                     all_potholes
#                 ),

#             "mapped_pothole_count":
#                 len(
#                     map_potholes
#                 ),

#             "pothole_corridor_meters":
#                 POTHOLE_CORRIDOR_METERS,

#             "mapPotholes":
#                 map_potholes,

#             # ------------------------------------------------
#             # Routes
#             # ------------------------------------------------

#             "routes":
#                 route_options

#         })

#     except requests.exceptions.Timeout:

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 (
#                     "Routing/geocoding service timed out. "
#                     "Please try again."
#                 )

#         }), 504

#     except requests.exceptions.RequestException as error:

#         print()
#         print(
#             "NETWORK REQUEST ERROR:"
#         )

#         print(
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 "Unable to connect to the routing service.",

#             "details":
#                 str(error)

#         }), 502

#     except Exception as error:

#         print()
#         print("=" * 80)

#         print(
#             "ERROR GENERATING ROUTES"
#         )

#         print("=" * 80)

#         print(
#             type(error).__name__
#         )

#         print(
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 str(error)

#         }), 500


# # ============================================================
# # HEALTH CHECK
# # ============================================================

# @app.route(
#     "/",
#     methods=["GET"]
# )
# def home():

#     return jsonify({

#         "success":
#             True,

#         "status":
#             "success",

#         "message":
#             "INFRASCAN YOLO backend is running.",

#         "services":
#             {

#                 "routing":
#                     "OSRM",

#                 "geocoding":
#                     "Nominatim",

#                 "pothole_dataset":
#                     GLOBAL_POTHOLES_FILE.name

#             }

#     })


# # ============================================================
# # DETECTION API
# # ============================================================

# @app.route(
#     "/detect",
#     methods=["POST"]
# )
# def detect():

#     try:

#         if "image" not in request.files:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "No image uploaded."

#             }), 400

#         file = request.files[
#             "image"
#         ]

#         if not file.filename:

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "No image selected."

#             }), 400

#         file_id = str(
#             uuid.uuid4()
#         )

#         input_filename = (
#             f"{file_id}.jpg"
#         )

#         output_filename = (
#             f"{file_id}_result.jpg"
#         )

#         inference_filename = (
#             f"{file_id}_inference.jpg"
#         )

#         input_path = (
#             UPLOAD_DIR
#             /
#             input_filename
#         )

#         output_path = (
#             OUTPUT_DIR
#             /
#             output_filename
#         )

#         inference_path = (
#             INFERENCE_DIR
#             /
#             inference_filename
#         )

#         file.save(
#             str(
#                 input_path
#             )
#         )

#         print()
#         print("=" * 70)

#         print(
#             "NEW DETECTION REQUEST"
#         )

#         print("=" * 70)

#         print(
#             "Original uploaded image:",
#             input_path
#         )

#         prepare_image_for_inference(

#             input_path,

#             inference_path

#         )

#         print()
#         print(
#             "Running YOLO prediction..."
#         )

#         prediction = predict_image(

#             inference_path,

#             output_path

#         )

#         print(
#             "YOLO prediction completed."
#         )

#         original_image_url = (
#             create_file_url(
#                 "/upload",
#                 input_filename
#             )
#         )

#         result_url = (
#             create_file_url(
#                 "/result",
#                 output_filename
#             )
#         )

#         return jsonify({

#             "success":
#                 True,

#             "original_image":
#                 original_image_url,

#             "result_image":
#                 result_url,

#             "image_filename":
#                 input_filename,

#             "inference_filename":
#                 inference_filename,

#             "detection_count":
#                 prediction.get(
#                     "detection_count",
#                     0
#                 ),

#             "has_pothole":
#                 prediction.get(
#                     "has_pothole",
#                     False
#                 ),

#             "overall_severity":
#                 prediction.get(
#                     "overall_severity",
#                     "none"
#                 ),

#             "detections":
#                 prediction.get(
#                     "detections",
#                     []
#                 )

#         })

#     except Exception as error:

#         print()
#         print(
#             "=" * 70
#         )

#         print(
#             "ERROR DURING DETECTION"
#         )

#         print(
#             "=" * 70
#         )

#         print(
#             type(error).__name__
#         )

#         print(
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 str(error)

#         }), 500


# # ============================================================
# # SERVE YOLO RESULT IMAGE
# # ============================================================

# @app.route(
#     "/result/<filename>",
#     methods=["GET"]
# )
# def result_image(
#     filename
# ):

#     try:

#         file_path = (
#             OUTPUT_DIR
#             /
#             filename
#         ).resolve()

#         output_directory = (
#             OUTPUT_DIR.resolve()
#         )

#         if (
#             output_directory
#             not in
#             file_path.parents
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "Invalid file path."

#             }), 400

#         if not file_path.exists():

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "Result image not found."

#             }), 404

#         return send_file(
#             str(
#                 file_path
#             )
#         )

#     except Exception as error:

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 str(error)

#         }), 500


# # ============================================================
# # SERVE ORIGINAL UPLOADED IMAGE
# # ============================================================

# @app.route(
#     "/upload/<filename>",
#     methods=["GET"]
# )
# def uploaded_image(
#     filename
# ):

#     try:

#         file_path = (
#             UPLOAD_DIR
#             /
#             filename
#         ).resolve()

#         upload_directory = (
#             UPLOAD_DIR.resolve()
#         )

#         if (
#             upload_directory
#             not in
#             file_path.parents
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "Invalid file path."

#             }), 400

#         if not file_path.exists():

#             return jsonify({

#                 "success":
#                     False,

#                 "error":
#                     "Uploaded image not found."

#             }), 404

#         return send_file(
#             str(
#                 file_path
#             )
#         )

#     except Exception as error:

#         return jsonify({

#             "success":
#                 False,

#             "error":
#                 str(error)

#         }), 500


# # ============================================================
# # ADD USER POTHOLE
# # ============================================================

# @app.route(
#     "/add-pothole",
#     methods=["POST"]
# )
# def add_pothole():

#     try:

#         data = request.get_json(
#             silent=True
#         )

#         if not data:

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "No data provided."

#             }), 400

#         latitude = data.get(
#             "latitude"
#         )

#         longitude = data.get(
#             "longitude"
#         )

#         severity = data.get(
#             "severity"
#         )

#         confidence = data.get(
#             "confidence",
#             0
#         )

#         image_url = data.get(
#             "image_url"
#         )

#         result_image_url = data.get(
#             "result_image_url"
#         )

#         image_filename = data.get(
#             "image_filename"
#         )

#         depth = data.get(
#             "depth",
#             "Not available"
#         )

#         street = data.get(
#             "street",
#             "GPS detected location"
#         )

#         # ----------------------------------------------------
#         # GPS
#         # ----------------------------------------------------

#         if (
#             latitude is None
#             or
#             longitude is None
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "GPS coordinates are required."

#             }), 400

#         try:

#             latitude = float(
#                 latitude
#             )

#             longitude = float(
#                 longitude
#             )

#         except (
#             TypeError,
#             ValueError
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "Latitude and longitude must be numbers."

#             }), 400

#         if not (
#             -90 <= latitude <= 90
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "Invalid latitude."

#             }), 400

#         if not (
#             -180 <= longitude <= 180
#         ):

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "Invalid longitude."

#             }), 400

#         # ----------------------------------------------------
#         # Severity
#         # ----------------------------------------------------

#         allowed_severity = [

#             "minor",

#             "moderate",

#             "severe"

#         ]

#         if severity not in allowed_severity:

#             return jsonify({

#                 "success":
#                     False,

#                 "message":
#                     "Invalid severity."

#             }), 400

#         # ----------------------------------------------------
#         # Confidence
#         # ----------------------------------------------------

#         try:

#             confidence = float(
#                 confidence
#             )

#         except (
#             TypeError,
#             ValueError
#         ):

#             confidence = 0.0

#         confidence = max(
#             0.0,
#             min(
#                 confidence,
#                 1.0
#             )
#         )

#         # ----------------------------------------------------
#         # Load
#         # ----------------------------------------------------

#         potholes = load_potholes()

#         # ----------------------------------------------------
#         # Duplicate
#         # ----------------------------------------------------

#         for existing in potholes:

#             try:

#                 existing_latitude = float(

#                     existing.get(

#                         "latitude",

#                         existing.get(
#                             "lat"
#                         )

#                     )

#                 )

#                 existing_longitude = float(

#                     existing.get(

#                         "longitude",

#                         existing.get(
#                             "lng"
#                         )

#                     )

#                 )

#                 same_coordinates = (

#                     abs(
#                         existing_latitude
#                         -
#                         latitude
#                     )
#                     <
#                     0.00001

#                     and

#                     abs(
#                         existing_longitude
#                         -
#                         longitude
#                     )
#                     <
#                     0.00001

#                 )

#                 same_image = (

#                     image_url

#                     and

#                     existing.get(
#                         "image_url"
#                     )
#                     ==
#                     image_url

#                 )

#                 if (
#                     same_coordinates
#                     and
#                     same_image
#                 ):

#                     return jsonify({

#                         "success":
#                             True,

#                         "duplicate":
#                             True,

#                         "message":
#                             "Pothole already exists on the map.",

#                         "pothole":
#                             existing

#                     })

#             except (
#                 TypeError,
#                 ValueError
#             ):

#                 continue

#         # ----------------------------------------------------
#         # Create
#         # ----------------------------------------------------

#         pothole = {

#             "id":
#                 (
#                     "PTH-"
#                     +
#                     str(
#                         uuid.uuid4()
#                     )[:8].upper()
#                 ),

#             "latitude":
#                 latitude,

#             "longitude":
#                 longitude,

#             "severity":
#                 severity,

#             "confidence":
#                 round(
#                     confidence,
#                     4
#                 ),

#             "depth":
#                 depth,

#             "street":
#                 street,

#             "reported":
#                 datetime.now().strftime(
#                     "%Y-%m-%d"
#                 ),

#             "image_url":
#                 image_url,

#             "result_image_url":
#                 result_image_url,

#             "image_filename":
#                 image_filename,

#             "source":
#                 "User Detection / YOLOv8"

#         }

#         potholes.append(
#             pothole
#         )

#         save_potholes(
#             potholes
#         )

#         print()
#         print(
#             "POTHOLE ADDED TO MAP:"
#         )

#         print(
#             json.dumps(
#                 pothole,
#                 indent=4
#             )
#         )

#         return jsonify({

#             "success":
#                 True,

#             "duplicate":
#                 False,

#             "message":
#                 "Pothole added to map.",

#             "pothole":
#                 pothole

#         })

#     except Exception as error:

#         print(
#             "ERROR ADDING POTHOLE:",
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "message":
#                 str(error)

#         }), 500


# # ============================================================
# # GET USER POTHOLES
# # ============================================================

# @app.route(
#     "/potholes",
#     methods=["GET"]
# )
# def get_potholes():

#     try:

#         potholes = load_potholes()

#         normalized_potholes = []

#         for pothole in potholes:

#             normalized = normalize_pothole(

#                 pothole,

#                 "User Detection / YOLOv8"

#             )

#             if normalized is not None:

#                 normalized_potholes.append(
#                     normalized
#                 )

#         return jsonify({

#             "success":
#                 True,

#             "count":
#                 len(
#                     normalized_potholes
#                 ),

#             "potholes":
#                 normalized_potholes

#         })

#     except Exception as error:

#         print(
#             "ERROR LOADING POTHOLES:",
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "message":
#                 str(error),

#             "potholes":
#                 []

#         }), 500


# # ============================================================
# # CLEAR USER POTHOLES
# # ============================================================

# @app.route(
#     "/potholes/clear",
#     methods=["DELETE"]
# )
# def clear_potholes():

#     try:

#         save_potholes(
#             []
#         )

#         return jsonify({

#             "success":
#                 True,

#             "message":
#                 "All user potholes cleared."

#         })

#     except Exception as error:

#         return jsonify({

#             "success":
#                 False,

#             "message":
#                 str(error)

#         }), 500


# # ============================================================
# # GET GLOBAL INDIA POTHOLES
# # ============================================================

# @app.route(
#     "/global-potholes",
#     methods=["GET"]
# )
# def get_global_potholes():

#     try:

#         if not GLOBAL_POTHOLES_FILE.exists():

#             return jsonify({

#                 "success":
#                     True,

#                 "count":
#                     0,

#                 "potholes":
#                     [],

#                 "message":
#                     "Global pothole dataset file not found."

#             })

#         with open(
#             GLOBAL_POTHOLES_FILE,
#             "r",
#             encoding="utf-8"
#         ) as file:

#             data = json.load(
#                 file
#             )

#         if isinstance(
#             data,
#             dict
#         ):

#             potholes = data.get(
#                 "potholes",
#                 []
#             )

#         elif isinstance(
#             data,
#             list
#         ):

#             potholes = data

#         else:

#             return jsonify({

#                 "success":
#                     False,

#                 "count":
#                     0,

#                 "potholes":
#                     [],

#                 "error":
#                     "Invalid global pothole JSON structure."

#             }), 500

#         normalized_potholes = []

#         for pothole in potholes:

#             normalized = normalize_pothole(

#                 pothole,

#                 "Indian Pothole Dataset + YOLOv8"

#             )

#             if normalized is not None:

#                 normalized_potholes.append(
#                     normalized
#                 )

#         metadata = (
#             data
#             if isinstance(
#                 data,
#                 dict
#             )
#             else
#             {}
#         )

#         return jsonify({

#             "success":
#                 True,

#             "count":
#                 len(
#                     normalized_potholes
#                 ),

#             "generated_at":
#                 metadata.get(
#                     "generated_at"
#                 ),

#             "source":
#                 metadata.get(
#                     "source",
#                     "Indian Pothole Dataset"
#                 ),

#             "country":
#                 metadata.get(
#                     "country",
#                     "India"
#                 ),

#             "total_india_images":
#                 metadata.get(
#                     "total_india_images",
#                     0
#                 ),

#             "processed_images":
#                 metadata.get(
#                     "processed_images",
#                     0
#                 ),

#             "detected_images":
#                 metadata.get(
#                     "detected_images",
#                     0
#                 ),

#             "no_detection_images":
#                 metadata.get(
#                     "no_detection_images",
#                     0
#                 ),

#             "missing_images":
#                 metadata.get(
#                     "missing_images",
#                     0
#                 ),

#             "invalid_gps":
#                 metadata.get(
#                     "invalid_gps",
#                     0
#                 ),

#             "detection_errors":
#                 metadata.get(
#                     "detection_errors",
#                     0
#                 ),

#             "map_locations_generated":
#                 metadata.get(
#                     "map_locations_generated",
#                     len(
#                         normalized_potholes
#                     )
#                 ),

#             "potholes":
#                 normalized_potholes

#         })

#     except json.JSONDecodeError as error:

#         return jsonify({

#             "success":
#                 False,

#             "count":
#                 0,

#             "potholes":
#                 [],

#             "error":
#                 f"Invalid JSON: {str(error)}"

#         }), 500

#     except Exception as error:

#         print(
#             "ERROR LOADING GLOBAL POTHOLES:",
#             str(error)
#         )

#         return jsonify({

#             "success":
#                 False,

#             "count":
#                 0,

#             "potholes":
#                 [],

#             "error":
#                 str(error)

#         }), 500


# # ============================================================
# # DEBUG ENDPOINT
# # ============================================================
# #
# # Open:
# #
# # http://127.0.0.1:5000/debug-potholes
# #
# # This is useful for checking whether the Indian dataset is
# # actually being loaded by Flask.
# # ============================================================

# @app.route(
#     "/debug-potholes",
#     methods=["GET"]
# )
# def debug_potholes():

#     all_potholes = (
#         load_all_route_potholes()
#     )

#     return jsonify({

#         "success":
#             True,

#         "global_file":
#             str(
#                 GLOBAL_POTHOLES_FILE
#             ),

#         "global_file_exists":
#             GLOBAL_POTHOLES_FILE.exists(),

#         "user_pothole_count":
#             len(
#                 load_potholes()
#             ),

#         "global_pothole_count":
#             len(
#                 load_global_potholes()
#             ),

#         "combined_pothole_count":
#             len(
#                 all_potholes
#             ),

#         "sample_potholes":
#             all_potholes[
#                 :10
#             ]

#     })


# # ============================================================
# # START SERVER
# # ============================================================

# if __name__ == "__main__":

#     print()
#     print("=" * 80)

#     print(
#         "INFRASCAN BACKEND SERVER"
#     )

#     print("=" * 80)

#     print()

#     print(
#         "Server:"
#     )

#     print(
#         "http://127.0.0.1:5000"
#     )

#     print()

#     print(
#         "Endpoints:"
#     )

#     print(
#         "GET     /"
#     )

#     print(
#         "POST    /detect"
#     )

#     print(
#         "GET     /result/<filename>"
#     )

#     print(
#         "GET     /upload/<filename>"
#     )

#     print(
#         "POST    /add-pothole"
#     )

#     print(
#         "GET     /potholes"
#     )

#     print(
#         "DELETE  /potholes/clear"
#     )

#     print(
#         "GET     /global-potholes"
#     )

#     print(
#         "GET     /debug-potholes"
#     )

#     print(
#         "POST    /suggest-routes"
#     )

#     print()

#     print(
#         "Indian pothole dataset:"
#     )

#     print(
#         GLOBAL_POTHOLES_FILE
#     )

#     print(
#         "File exists:",
#         GLOBAL_POTHOLES_FILE.exists()
#     )

#     print()

#     print(
#         "Routing:"
#     )

#     print(
#         "OSRM + INFRASCAN pothole-aware routing"
#     )

#     print()

#     print(
#         "Geocoding:"
#     )

#     print(
#         "Nominatim / OpenStreetMap"
#     )

#     print()

#     app.run(
#         host="127.0.0.1",
#         port=5000,
#         debug=True
#     )








































from pathlib import Path
import io
import json
import math
import os
import re
import secrets
import threading
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime
from dotenv import load_dotenv

import requests
from flask import Flask, request, send_file, jsonify, session
from flask_cors import CORS
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer
from PIL import Image, UnidentifiedImageError
from werkzeug.middleware.proxy_fix import ProxyFix
from werkzeug.security import generate_password_hash, check_password_hash

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

from predict import get_model_info, predict_image
from crack_detector import crack_detector
from db_adapter import (
    get_db_backend,
    get_db_connection,
    get_database_info,
    initialize_schema_and_seed,
    is_db_error,
    is_integrity_error,
    load_stored_image,
    save_stored_image,
    test_database_connection,
)


# ============================================================
# FLASK APPLICATION
# ============================================================

app = Flask(__name__)
app.wsgi_app = ProxyFix(app.wsgi_app, x_for=1, x_proto=1, x_host=1)
app.config["MAX_CONTENT_LENGTH"] = int(os.getenv("MAX_UPLOAD_BYTES", str(20 * 1024 * 1024)))

IS_PRODUCTION = (
    os.getenv("FLASK_ENV", "").lower() == "production"
    or os.getenv("RENDER", "").lower() == "true"
    or bool(os.getenv("SPACE_ID"))
    or bool(os.getenv("RAILWAY_ENVIRONMENT"))
)

# React/Vite frontend origins, production origins, & Capacitor Android app origins.
_DEV_ORIGINS = [
    "http://localhost:8080",
    "http://127.0.0.1:8080",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost",
    "http://127.0.0.1",
]

_CAPACITOR_ORIGINS = [
    "capacitor://localhost",
    "capacitor://android",
]

_env_origins = [
    o.strip().rstrip("/")
    for o in os.getenv("CORS_ORIGINS", "").split(",")
    if o.strip() and o.strip() != "*"
]

if IS_PRODUCTION:
    # In production, restrict CORS strictly to explicitly configured trusted origins + native Capacitor.
    ALLOWED_FRONTEND_ORIGINS = _env_origins + _CAPACITOR_ORIGINS
else:
    ALLOWED_FRONTEND_ORIGINS = _DEV_ORIGINS + _CAPACITOR_ORIGINS + _env_origins

CORS(
    app,
    resources={
        r"/*": {
            "origins": ALLOWED_FRONTEND_ORIGINS,
            "supports_credentials": True,
        }
    },
    supports_credentials=True,
    allow_headers=[
        "Content-Type",
        "Authorization",
        "X-Requested-With",
        "Accept",
    ],
    methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
)

# Flask session secret.
_secret_key = os.getenv("FLASK_SECRET_KEY", "").strip()
if not _secret_key:
    _secret_key = secrets.token_hex(32) if IS_PRODUCTION else "infrascan-development-secret-key-change-me"
app.config["SECRET_KEY"] = _secret_key

_cookie_secure_env = os.getenv("SESSION_COOKIE_SECURE", "").strip().lower()
_cookie_secure = (
    _cookie_secure_env == "true"
    if _cookie_secure_env in ("true", "false")
    else IS_PRODUCTION
)

app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "None" if _cookie_secure else "Lax"
app.config["SESSION_COOKIE_SECURE"] = _cookie_secure

_token_serializer = URLSafeTimedSerializer(app.config["SECRET_KEY"], salt="infrascan-auth")
AUTH_TOKEN_MAX_AGE = 60 * 60 * 24 * 7  # 7 days


def create_auth_token(user_id: int, email: str) -> str:
    return _token_serializer.dumps({"user_id": int(user_id), "email": email})


def get_authenticated_user_id():
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:].strip()
        if token:
            try:
                payload = _token_serializer.loads(token, max_age=AUTH_TOKEN_MAX_AGE)
                uid = payload.get("user_id")
                if uid:
                    return int(uid)
            except (BadSignature, SignatureExpired, ValueError, TypeError):
                pass
    return session.get("user_id")


_RATE_LIMIT_LOCK = threading.Lock()
_RATE_LIMIT_BUCKETS: dict[str, deque] = defaultdict(deque)


def is_rate_limited(bucket: str, limit: int, window_seconds: int) -> bool:
    client_ip = (request.remote_addr or "unknown").strip()
    key = f"{bucket}:{client_ip}"
    now = time.monotonic()
    with _RATE_LIMIT_LOCK:
        dq = _RATE_LIMIT_BUCKETS[key]
        while dq and now - dq[0] > window_seconds:
            dq.popleft()
        if len(dq) >= limit:
            return True
        dq.append(now)
    return False


@app.errorhandler(413)
def handle_file_too_large(_error):
    return jsonify({
        "success": False,
        "error": "Uploaded image is too large. Maximum allowed size is 20 MB."
    }), 413


# ============================================================
# DIRECTORIES
# ============================================================

UPLOAD_DIR = BASE_DIR / "uploads"
OUTPUT_DIR = BASE_DIR / "outputs"
INFERENCE_DIR = BASE_DIR / "inference"

# Indian/global dataset potholes
GLOBAL_POTHOLES_FILE = BASE_DIR / "india_potholes.json"

for directory in (
    UPLOAD_DIR,
    OUTPUT_DIR,
    INFERENCE_DIR
):
    directory.mkdir(
        parents=True,
        exist_ok=True
    )


# ============================================================
# DATABASE CONFIGURATION (PostgreSQL / MySQL / SQLite)
# ============================================================

MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = int(os.getenv("MYSQL_PORT", "3306"))
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "infrascan")


def initialize_database():
    initialize_schema_and_seed(BASE_DIR)


def format_timestamp(value):
    if value is None:
        return None
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def user_to_json(row):
    if not row:
        return None

    created_at = row.get("created_at")
    name = row.get("name")

    return {
        "id": row.get("id"),
        # Canonical field used by the backend.
        "name": name,
        # Compatibility field for older React code.
        "display_name": name,
        "email": row.get("email"),
        "created_at": format_timestamp(created_at),
    }


# ============================================================
# SIGNUP
# ============================================================

@app.route(
    "/auth/signup",
    methods=["POST"]
)
@app.route(
    "/signup",
    methods=["POST"]
)
def signup():
    if is_rate_limited("signup", limit=10, window_seconds=60):
        return jsonify({
            "success": False,
            "message": "Too many signup attempts. Please wait a minute and try again."
        }), 429

    connection = None
    cursor = None

    try:
        data = request.get_json(
            silent=True
        )

        if not data:
            return jsonify({
                "success": False,
                "message": "No JSON data provided."
            }), 400

        # Accept both field names so old and new Auth.tsx versions
        # can talk to the same backend.
        name = str(
            data.get("display_name")
            or data.get("name")
            or ""
        ).strip()

        email = str(
            data.get("email", "")
        ).strip().lower()

        password = str(
            data.get("password", "")
        )

        if not name:
            return jsonify({
                "success": False,
                "message": "Name is required."
            }), 400

        if len(name) > 100:
            return jsonify({
                "success": False,
                "message": "Name must be 100 characters or less."
            }), 400

        if not email:
            return jsonify({
                "success": False,
                "message": "Email is required."
            }), 400

        if len(email) > 255 or "@" not in email:
            return jsonify({
                "success": False,
                "message": "Please enter a valid email address."
            }), 400

        if len(password) < 6:
            return jsonify({
                "success": False,
                "message": "Password must contain at least 6 characters."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                name,
                email,
                password_hash,
                created_at
            FROM users
            WHERE email = %s
            LIMIT 1
            """,
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user is not None:
            return jsonify({
                "success": False,
                "message": "An account with this email already exists."
            }), 409

        password_hash = generate_password_hash(
            password
        )

        cursor.execute(
            """
            INSERT INTO users
            (
                name,
                email,
                password_hash
            )
            VALUES
            (
                %s,
                %s,
                %s
            )
            """,
            (
                name,
                email,
                password_hash
            )
        )

        user_id = cursor.lastrowid

        connection.commit()

        cursor.execute(
            """
            SELECT
                id,
                name,
                email,
                created_at
            FROM users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,)
        )

        created_user = cursor.fetchone()

        # Create a login session immediately after signup.
        session.clear()
        session.permanent = True
        session["user_id"] = user_id
        session["user_name"] = name
        session["user_email"] = email

        return jsonify({
            "success": True,
            "message": "Account created successfully.",
            "token": create_auth_token(user_id, email),
            "user": user_to_json(created_user)
        }), 201

    except Exception as error:
        if connection is not None:
            connection.rollback()

        if is_integrity_error(error):
            print("SIGNUP INTEGRITY ERROR:", str(error))
            return jsonify({
                "success": False,
                "message": "An account with this email already exists."
            }), 409

        if is_db_error(error):
            print("SIGNUP DATABASE ERROR:", str(error))
            return jsonify({
                "success": False,
                "message": "Database connection error. Please try again shortly.",
                "details": str(error)
            }), 503

        print(
            "SIGNUP ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": "Unable to create the account right now.",
            "details": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# LOGIN
# ============================================================

@app.route(
    "/auth/login",
    methods=["POST"]
)
@app.route(
    "/login",
    methods=["POST"]
)
@app.route(
    "/signin",
    methods=["POST"]
)
def login():
    if is_rate_limited("login", limit=15, window_seconds=60):
        return jsonify({
            "success": False,
            "message": "Too many login attempts. Please wait a minute and try again."
        }), 429

    connection = None
    cursor = None

    try:
        data = request.get_json(
            silent=True
        )

        if not data:
            return jsonify({
                "success": False,
                "message": "No JSON data provided."
            }), 400

        email = str(
            data.get("email", "")
        ).strip().lower()

        password = str(
            data.get("password", "")
        )

        if not email or not password:
            return jsonify({
                "success": False,
                "message": "Email and password are required."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                name,
                email,
                password_hash,
                created_at
            FROM users
            WHERE email = %s
            LIMIT 1
            """,
            (email,)
        )

        user = cursor.fetchone()

        if user is None:
            return jsonify({
                "success": False,
                "message": "Invalid email or password."
            }), 401

        if not check_password_hash(
            user["password_hash"],
            password
        ):
            return jsonify({
                "success": False,
                "message": "Invalid email or password."
            }), 401

        session.clear()

        session["user_id"] = user["id"]
        session["user_name"] = user["name"]
        session["user_email"] = user["email"]

        return jsonify({
            "success": True,
            "message": "Login successful.",
            "token": create_auth_token(user["id"], user["email"]),
            "user": user_to_json(user)
        })

    except Exception as error:
        if is_db_error(error):
            print("LOGIN DATABASE ERROR:", str(error))
            return jsonify({
                "success": False,
                "message": "Database connection error. Please try again shortly.",
                "details": str(error)
            }), 503

        print(
            "LOGIN ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": "Unable to sign in right now.",
            "details": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# CURRENT LOGGED-IN USER
# ============================================================

@app.route(
    "/me",
    methods=["GET"]
)
def current_user():
    user_id = get_authenticated_user_id()

    if not user_id:
        return jsonify({
            "success": True,
            "logged_in": False,
            "user": None
        })

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                name,
                email,
                created_at
            FROM users
            WHERE id = %s
            LIMIT 1
            """,
            (user_id,)
        )

        user = cursor.fetchone()

        if user is None:
            session.clear()

            return jsonify({
                "success": True,
                "logged_in": False,
                "user": None
            })

        return jsonify({
            "success": True,
            "logged_in": True,
            "user": user_to_json(user)
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# LOGOUT
# ============================================================

@app.route(
    "/logout",
    methods=["POST"]
)
def logout():
    session.clear()

    return jsonify({
        "success": True,
        "message": "Logged out successfully."
    })


# ============================================================
# NOMINATIM GEOCODING
# ============================================================

NOMINATIM_URL = (
    "https://nominatim.openstreetmap.org/search"
)

GEOCODING_USER_AGENT = (
    "INFRASCAN-Road-Health-Project/1.0 "
    "(educational-project)"
)


KNOWN_PLACE_ALIASES = {

    "dadar station":
        "Dadar Railway Station, Mumbai, Maharashtra, India",

    "dadar railway station":
        "Dadar Railway Station, Mumbai, Maharashtra, India",

    "dadar":
        "Dadar, Mumbai, Maharashtra, India",

    "siddhivinayak":
        "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

    "siddhivinayak temple":
        "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

    "siddhivinayak temple dadar":
        "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

    "siddhivinayak temple (dadar)":
        "Shree Siddhivinayak Ganapati Temple, Prabhadevi, Mumbai, Maharashtra, India",

}


# ============================================================
# HAVERSINE DISTANCE
# ============================================================

def haversine_distance(
    lat1,
    lon1,
    lat2,
    lon2
):
    earth_radius = 6371000.0

    lat1_rad = math.radians(
        float(lat1)
    )

    lat2_rad = math.radians(
        float(lat2)
    )

    delta_lat = math.radians(
        float(lat2) - float(lat1)
    )

    delta_lon = math.radians(
        float(lon2) - float(lon1)
    )

    a = (
        math.sin(delta_lat / 2) ** 2
        +
        math.cos(lat1_rad)
        *
        math.cos(lat2_rad)
        *
        math.sin(delta_lon / 2) ** 2
    )

    c = (
        2
        *
        math.atan2(
            math.sqrt(a),
            math.sqrt(
                max(
                    0.0,
                    1.0 - a
                )
            )
        )
    )

    return earth_radius * c


# ============================================================
# GEOCODE PLACE NAME
# ============================================================

def geocode_place(
    place_name
):
    if place_name is None:
        return None

    place_name = str(
        place_name
    ).strip()

    if not place_name:
        return None

    normalized_query = (
        place_name
        .lower()
        .strip()
        .replace(",", "")
        .replace("  ", " ")
    )

    query = KNOWN_PLACE_ALIASES.get(
        normalized_query
    )

    if query is None:
        query = (
            f"{place_name}, "
            "Mumbai, Maharashtra, India"
        )

    params = {
        "q": query,
        "format": "json",
        "limit": 5,
        "addressdetails": 1,
        "countrycodes": "in"
    }

    headers = {
        "User-Agent": GEOCODING_USER_AGENT,
        "Accept-Language": "en"
    }

    try:
        response = requests.get(
            NOMINATIM_URL,
            params=params,
            headers=headers,
            timeout=15
        )

        response.raise_for_status()

        results = response.json()

    except Exception as error:
        print(
            "GEOCODING ERROR:",
            str(error)
        )
        return None

    if not isinstance(
        results,
        list
    ):
        return None

    def result_score(result):
        display_name = str(
            result.get(
                "display_name",
                ""
            )
        ).lower()

        address = result.get(
            "address",
            {}
        )

        if not isinstance(
            address,
            dict
        ):
            address = {}

        score = 0

        if "mumbai" in display_name:
            score += 100

        if "maharashtra" in display_name:
            score += 50

        if (
            str(
                address.get(
                    "city",
                    ""
                )
            ).lower()
            == "mumbai"
        ):
            score += 100

        if (
            "mumbai"
            in
            str(
                address.get(
                    "city_district",
                    ""
                )
            ).lower()
        ):
            score += 50

        if (
            "mumbai"
            in
            str(
                address.get(
                    "state_district",
                    ""
                )
            ).lower()
        ):
            score += 30

        input_words = set(
            normalized_query.split()
        )

        display_words = set(
            display_name.split()
        )

        score += (
            len(
                input_words
                &
                display_words
            )
            *
            5
        )

        return score

    results = sorted(
        results,
        key=result_score,
        reverse=True
    )

    for result in results:
        try:
            latitude = float(
                result["lat"]
            )

            longitude = float(
                result["lon"]
            )

        except (
            KeyError,
            TypeError,
            ValueError
        ):
            continue

        display_name = result.get(
            "display_name",
            place_name
        )

        if not (
            18.85
            <= latitude
            <= 19.35
        ):
            continue

        if not (
            72.70
            <= longitude
            <= 73.10
        ):
            continue

        return {
            "latitude": latitude,
            "longitude": longitude,
            "display_name": display_name,
            "source": "Nominatim"
        }

    return None


# ============================================================
# RESOLVE LOCATION
# ============================================================

def resolve_location(
    location_name,
    latitude=None,
    longitude=None
):
    if (
        location_name
        and
        str(location_name).strip()
    ):
        geocoded = geocode_place(
            location_name
        )

        if geocoded is not None:
            return geocoded

    if (
        latitude is not None
        and
        longitude is not None
    ):
        try:
            latitude = float(
                latitude
            )

            longitude = float(
                longitude
            )

            if (
                -90 <= latitude <= 90
                and
                -180 <= longitude <= 180
            ):
                return {
                    "latitude": latitude,
                    "longitude": longitude,
                    "display_name":
                        location_name
                        or
                        "Coordinate location",
                    "source":
                        "Frontend coordinates"
                }

        except (
            TypeError,
            ValueError
        ):
            pass

    return None


# ============================================================
# MYSQL ROW -> FRONTEND POTHOLE FORMAT
# ============================================================

def mysql_row_to_pothole(
    row
):
    if not row:
        return None

    external_id = row.get("external_id")
    database_id = row.get("id")
    created_at = row.get("created_at")

    street_val = row.get("street") or "GPS detected location"
    conf_raw = row.get("confidence", 0)
    try:
        conf_num = float(conf_raw)
    except (TypeError, ValueError):
        conf_num = 0.85

    conf_pct = f"{int(round(conf_num * 100))}%" if conf_num <= 1.0 else f"{int(conf_num)}%"

    accuracy_val = row.get("accuracy")
    try:
        accuracy_num = float(accuracy_val) if accuracy_val is not None else None
    except (TypeError, ValueError):
        accuracy_num = None

    return {
        "id": external_id or f"PTH-{database_id}",
        "database_id": database_id,
        "external_id": external_id,
        "latitude": float(row.get("latitude", 0)),
        "longitude": float(row.get("longitude", 0)),
        "accuracy": accuracy_num,
        "timestamp": row.get("timestamp"),
        "address": street_val,
        "street": street_val,
        "severity": row.get("severity", "minor"),
        "confidence": conf_pct,
        "confidence_val": conf_num,
        "reported": row.get("reported", "User"),
        "depth": row.get("depth", "Not available"),
        "source": row.get("source", "YOLOv8"),
        "date": row.get("date", ""),
        "time": row.get("time", ""),
        "image_url": row.get("image_url"),
        "detections_count": row.get("detections_count", 1),
        "created_at": format_timestamp(created_at),
    }


# ============================================================
# LOAD USER POTHOLES FROM MYSQL
# ============================================================

POTHOLE_SELECT_SQL = """
    SELECT
        id,
        external_id,
        latitude,
        longitude,
        accuracy,
        timestamp,
        severity,
        confidence,
        reported,
        depth,
        street,
        source,
        date,
        time,
        image_url,
        detections_count,
        created_at
    FROM potholes
    ORDER BY created_at DESC, id DESC
"""


def load_potholes():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            POTHOLE_SELECT_SQL
        )

        rows = cursor.fetchall()

        potholes = []

        for row in rows:
            normalized = mysql_row_to_pothole(
                row
            )

            if normalized is not None:
                potholes.append(
                    normalized
                )

        return potholes

    except Exception as error:
        print(
            "ERROR LOADING MYSQL POTHOLES:",
            str(error)
        )
        return []

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# CREATE FILE URL
# ============================================================

def create_file_url(
    route,
    filename
):
    public_base = os.getenv("PUBLIC_BACKEND_URL", "").strip().rstrip("/")
    if public_base:
        base_url = public_base
    else:
        try:
            base_url = request.host_url.rstrip("/")
        except Exception:
            base_url = f"http://127.0.0.1:{os.getenv('PORT', '5000')}"

    return (
        f"{base_url}"
        f"{route}"
        f"/{filename}"
    )


# ============================================================
# PREPARE IMAGE FOR YOLO
# ============================================================

def prepare_image_for_inference(
    original_path,
    inference_path
):
    try:
        with Image.open(
            original_path
        ) as img:

            print(
                "Original image size:",
                img.size
            )

            print(
                "Original image mode:",
                img.mode
            )

            if img.mode != "RGB":
                img = img.convert(
                    "RGB"
                )

            max_dimension = 1600

            width, height = img.size

            if (
                width > max_dimension
                or
                height > max_dimension
            ):
                scale = min(
                    max_dimension / width,
                    max_dimension / height
                )

                new_width = max(
                    1,
                    int(width * scale)
                )

                new_height = max(
                    1,
                    int(height * scale)
                )

                img = img.resize(
                    (
                        new_width,
                        new_height
                    ),
                    Image.Resampling.LANCZOS
                )

            img.save(
                inference_path,
                format="JPEG",
                quality=85,
                optimize=True
            )

        return True

    except Exception as error:
        print(
            "ERROR PREPARING IMAGE:",
            str(error)
        )
        raise


# ============================================================
# OSRM CONFIGURATION
# ============================================================

OSRM_BASE_URL = (
    "https://router.project-osrm.org"
)

OSRM_ROUTE_URL = (
    f"{OSRM_BASE_URL}/route/v1/driving"
)


# ============================================================
# ROUTE RISK CONFIGURATION
# ============================================================

POTHOLE_CORRIDOR_METERS = 40.0

SEVERITY_WEIGHTS = {
    "minor": 1.0,
    "moderate": 3.0,
    "severe": 6.0
}


# ============================================================
# POINT TO SEGMENT DISTANCE
# ============================================================

def distance_point_to_segment(
    latitude,
    longitude,
    segment_start,
    segment_end
):
    try:
        lat1 = float(
            segment_start[0]
        )
        lon1 = float(
            segment_start[1]
        )

        lat2 = float(
            segment_end[0]
        )
        lon2 = float(
            segment_end[1]
        )

        lat = float(
            latitude
        )
        lon = float(
            longitude
        )

    except (
        TypeError,
        ValueError,
        IndexError
    ):
        return float("inf")

    mean_lat = math.radians(
        (
            lat1 + lat2
        ) / 2
    )

    meters_per_degree_lat = 111320.0

    meters_per_degree_lon = (
        111320.0
        *
        math.cos(
            mean_lat
        )
    )

    x1 = lon1 * meters_per_degree_lon
    y1 = lat1 * meters_per_degree_lat

    x2 = lon2 * meters_per_degree_lon
    y2 = lat2 * meters_per_degree_lat

    px = lon * meters_per_degree_lon
    py = lat * meters_per_degree_lat

    dx = x2 - x1
    dy = y2 - y1

    segment_length_squared = (
        dx * dx
        +
        dy * dy
    )

    if segment_length_squared == 0:
        return math.sqrt(
            (px - x1) ** 2
            +
            (py - y1) ** 2
        )

    t = (
        (
            (px - x1) * dx
            +
            (py - y1) * dy
        )
        /
        segment_length_squared
    )

    t = max(
        0.0,
        min(
            1.0,
            t
        )
    )

    closest_x = (
        x1
        +
        t * dx
    )

    closest_y = (
        y1
        +
        t * dy
    )

    return math.sqrt(
        (px - closest_x) ** 2
        +
        (py - closest_y) ** 2
    )


def minimum_distance_to_route(
    latitude,
    longitude,
    route_coordinates
):
    if not route_coordinates:
        return float("inf")

    if len(
        route_coordinates
    ) == 1:
        return haversine_distance(
            latitude,
            longitude,
            route_coordinates[0][0],
            route_coordinates[0][1]
        )

    minimum_distance = float(
        "inf"
    )

    for index in range(
        len(route_coordinates) - 1
    ):
        distance = (
            distance_point_to_segment(
                latitude,
                longitude,
                route_coordinates[index],
                route_coordinates[index + 1]
            )
        )

        if distance < minimum_distance:
            minimum_distance = distance

    return minimum_distance


# ============================================================
# LOAD GLOBAL INDIA POTHOLES
# ============================================================

def load_global_potholes():
    try:
        if not GLOBAL_POTHOLES_FILE.exists():
            print(
                "Global pothole file NOT FOUND:",
                GLOBAL_POTHOLES_FILE
            )
            return []

        with open(
            GLOBAL_POTHOLES_FILE,
            "r",
            encoding="utf-8"
        ) as file:
            data = json.load(
                file
            )

        if isinstance(
            data,
            dict
        ):
            potholes = data.get(
                "potholes",
                []
            )

        elif isinstance(
            data,
            list
        ):
            potholes = data

        else:
            return []

        if not isinstance(
            potholes,
            list
        ):
            return []

        return potholes

    except (
        FileNotFoundError,
        json.JSONDecodeError
    ) as error:
        print(
            "ERROR LOADING GLOBAL POTHOLES:",
            str(error)
        )
        return []


# ============================================================
# NORMALIZE POTHOLE
# ============================================================

def normalize_pothole(
    pothole,
    source_default
):
    if not isinstance(
        pothole,
        dict
    ):
        return None

    normalized = {
        **pothole
    }

    latitude = normalized.get(
        "latitude",
        normalized.get(
            "lat"
        )
    )

    longitude = normalized.get(
        "longitude",
        normalized.get(
            "lng"
        )
    )

    try:
        latitude = float(
            latitude
        )

        longitude = float(
            longitude
        )

    except (
        TypeError,
        ValueError
    ):
        return None

    if not (
        -90 <= latitude <= 90
    ):
        return None

    if not (
        -180 <= longitude <= 180
    ):
        return None

    severity = str(
        normalized.get(
            "severity",
            "minor"
        )
    ).lower()

    if severity not in SEVERITY_WEIGHTS:
        severity = "minor"

    normalized["latitude"] = latitude
    normalized["longitude"] = longitude
    normalized["severity"] = severity

    normalized["confidence"] = normalized.get(
        "confidence",
        0
    )

    normalized["depth"] = normalized.get(
        "depth",
        "Not available"
    )

    normalized["street"] = normalized.get(
        "street",
        "GPS detected location"
    )

    normalized["source"] = normalized.get(
        "source",
        source_default
    )

    return normalized


# ============================================================
# COMBINE MYSQL + INDIA DATASET POTHOLES
# ============================================================

def load_all_route_potholes():
    user_potholes = load_potholes()
    global_potholes = load_global_potholes()

    combined = []

    for pothole in user_potholes:
        normalized = normalize_pothole(
            pothole,
            "User Detection / YOLOv8"
        )

        if normalized is not None:
            combined.append(
                normalized
            )

    for pothole in global_potholes:
        normalized = normalize_pothole(
            pothole,
            "Indian Pothole Dataset + YOLOv8"
        )

        if normalized is not None:
            combined.append(
                normalized
            )

    print(
        "USER POTHOLES FROM MYSQL:",
        len(user_potholes)
    )

    print(
        "GLOBAL INDIA POTHOLES:",
        len(global_potholes)
    )

    print(
        "TOTAL VALID POTHOLES:",
        len(combined)
    )

    return combined


# ============================================================
# ANALYZE ROUTE POTHOLES
# ============================================================

def analyze_route_potholes(
    route_coordinates,
    all_potholes
):
    route_potholes = []

    minor_count = 0
    moderate_count = 0
    severe_count = 0

    total_risk = 0.0

    for pothole in all_potholes:
        try:
            latitude = float(
                pothole["latitude"]
            )

            longitude = float(
                pothole["longitude"]
            )

        except (
            KeyError,
            TypeError,
            ValueError
        ):
            continue

        distance = minimum_distance_to_route(
            latitude,
            longitude,
            route_coordinates
        )

        if (
            distance
            <=
            POTHOLE_CORRIDOR_METERS
        ):
            severity = str(
                pothole.get(
                    "severity",
                    "minor"
                )
            ).lower()

            if severity not in SEVERITY_WEIGHTS:
                severity = "minor"

            severity_weight = (
                SEVERITY_WEIGHTS[
                    severity
                ]
            )

            proximity_factor = max(
                0.25,
                1.0
                -
                (
                    distance
                    /
                    POTHOLE_CORRIDOR_METERS
                )
                *
                0.75
            )

            pothole_risk = (
                severity_weight
                *
                proximity_factor
            )

            normalized = {
                **pothole,

                "distance_to_route_m":
                    round(
                        distance,
                        2
                    ),

                "risk_weight":
                    round(
                        pothole_risk,
                        3
                    )
            }

            route_potholes.append(
                normalized
            )

            total_risk += (
                pothole_risk
            )

            if severity == "minor":
                minor_count += 1

            elif severity == "moderate":
                moderate_count += 1

            elif severity == "severe":
                severe_count += 1

    return {
        "potholes": route_potholes,
        "count": len(route_potholes),
        "risk_score": round(
            total_risk,
            3
        ),
        "minor": minor_count,
        "moderate": moderate_count,
        "severe": severe_count
    }


# ============================================================
# ROUTE SCORING
# ============================================================

def normalize_value(
    value,
    minimum,
    maximum
):
    if maximum == minimum:
        return 0.0

    return (
        (
            value - minimum
        )
        /
        (
            maximum - minimum
        )
    )


def calculate_road_health_and_confidence(
    distance_km,
    pothole_analysis
):
    import math

    count = pothole_analysis.get("count", 0)
    minor = pothole_analysis.get("minor", 0)
    moderate = pothole_analysis.get("moderate", 0)
    severe = pothole_analysis.get("severe", 0)

    if distance_km is None or distance_km <= 0:
        return {
            "health_score": None,
            "road_health": "Insufficient Data",
            "road_health_label": "INSUFFICIENT DATA",
            "data_confidence": "INSUFFICIENT DATA",
            "pothole_density": 0.0,
            "severity_weighted_potholes": 0
        }

    pothole_density = round(float(count) / float(distance_km), 2)
    weighted_potholes = (minor * 1) + (moderate * 2) + (severe * 3)

    # KNOWN POTHOLES != ALL POTHOLES. 0 known potholes != 100/100 healthy road!
    if count == 0:
        return {
            "health_score": None,
            "road_health": "Insufficient Data",
            "road_health_label": "INSUFFICIENT DATA",
            "data_confidence": "LOW",
            "pothole_density": 0.0,
            "severity_weighted_potholes": 0
        }

    # 1. Normalized Pothole Density Penalty (0 - 100)
    density_penalty = 100.0 * (1.0 - math.exp(-pothole_density / 3.5))

    # 2. Normalized Severity Penalty (0 - 100) based on average severity (1.0 to 3.0)
    avg_severity = float(weighted_potholes) / float(count)
    severity_penalty = 100.0 * max(0.0, min(1.0, (avg_severity - 1.0) / 2.0))

    # 3. Weighted combined penalty and score
    combined_penalty = (density_penalty * 0.60) + (severity_penalty * 0.40)
    health_score = max(0, min(100, int(round(100.0 - combined_penalty))))

    if health_score >= 60:
        road_health_label = "GOOD"
    elif health_score >= 40:
        road_health_label = "FAIR"
    else:
        road_health_label = "POOR"

    if count >= 5:
        data_confidence = "HIGH"
    elif count >= 2:
        data_confidence = "MEDIUM"
    else:
        data_confidence = "LOW"

    return {
        "health_score": health_score,
        "road_health": f"{health_score} / 100",
        "road_health_label": road_health_label,
        "data_confidence": data_confidence,
        "pothole_density": pothole_density,
        "severity_weighted_potholes": weighted_potholes
    }


def calculate_health_score(
    distance_km,
    duration_minutes,
    pothole_risk,
    maximum_risk
):
    eval_res = calculate_road_health_and_confidence(
        distance_km,
        {"count": int(round(pothole_risk)), "minor": int(round(pothole_risk)), "moderate": 0, "severe": 0}
    )
    return eval_res["health_score"] if eval_res["health_score"] is not None else 100


# ============================================================
# GET ROUTES FROM OSRM
# ============================================================

def get_osrm_routes(
    origin_latitude,
    origin_longitude,
    destination_latitude,
    destination_longitude
):
    coordinates = (
        f"{origin_longitude},"
        f"{origin_latitude};"
        f"{destination_longitude},"
        f"{destination_latitude}"
    )

    params = {
        "alternatives": "true",
        "steps": "false",
        "overview": "full",
        "geometries": "geojson"
    }

    response = requests.get(
        f"{OSRM_ROUTE_URL}/{coordinates}",
        params=params,
        timeout=20
    )

    response.raise_for_status()

    data = response.json()

    if data.get(
        "code"
    ) != "Ok":
        raise RuntimeError(
            "OSRM could not find a route."
        )

    routes = data.get(
        "routes",
        []
    )

    if not routes:
        raise RuntimeError(
            "No driving routes were returned."
        )

    return routes


# ============================================================
# CONVERT OSRM ROUTE
# ============================================================

def convert_osrm_route(
    osrm_route,
    route_index,
    all_potholes
):
    geometry = osrm_route.get(
        "geometry",
        {}
    )

    coordinates = geometry.get(
        "coordinates",
        []
    )

    path = []

    for coordinate in coordinates:
        if (
            not isinstance(
                coordinate,
                list
            )
            or
            len(coordinate) < 2
        ):
            continue

        longitude = coordinate[0]
        latitude = coordinate[1]

        try:
            path.append(
                [
                    float(latitude),
                    float(longitude)
                ]
            )

        except (
            TypeError,
            ValueError
        ):
            continue

    distance_meters = float(
        osrm_route.get(
            "distance",
            0
        )
    )

    duration_seconds = float(
        osrm_route.get(
            "duration",
            0
        )
    )

    distance_km = (
        distance_meters
        /
        1000.0
    )

    duration_minutes = (
        duration_seconds
        /
        60.0
    )

    pothole_analysis = (
        analyze_route_potholes(
            path,
            all_potholes
        )
    )

    return {
        "raw_route": osrm_route,
        "path": path,
        "distance_km": round(
            distance_km,
            2
        ),
        "duration_minutes": round(
            duration_minutes
        ),
        "pothole_analysis":
            pothole_analysis
    }


ROUTE_COLORS = [
    "#22c55e",
    "#f97316",
    "#ef4444",
    "#3b82f6",
    "#a855f7"
]


def build_route_description(
    route,
    all_routes=None
):
    analysis = route[
        "pothole_analysis"
    ]

    pothole_count = analysis[
        "count"
    ]

    severe = analysis[
        "severe"
    ]

    moderate = analysis[
        "moderate"
    ]

    minor = analysis[
        "minor"
    ]

    dist_km = route.get("distance_km", 0.0)

    if pothole_count == 0:
        return (
            "No known potholes detected "
            "within the route safety corridor. "
            "Road Health and Data Confidence reflect limited mapped data."
        )

    if all_routes and len(all_routes) > 1:
        min_dist = min([r.get("distance_km", 0.0) for r in all_routes])
        min_potholes = min([r["pothole_analysis"]["count"] for r in all_routes])

        is_shortest = (dist_km <= min_dist + 0.05)
        is_lowest_potholes = (pothole_count <= min_potholes)

        if route.get("status") == "recommended":
            if is_shortest and is_lowest_potholes:
                return "Best overall route with shortest distance and lowest known pothole exposure."
            elif is_shortest:
                return "Shorter route with slightly higher known pothole exposure."
            elif is_lowest_potholes:
                return "Longer route with fewer known potholes."
            else:
                return "Best balance of distance and known pothole exposure."

    if severe > 0:
        return (
            f"{pothole_count} pothole(s) detected "
            f"near the route ({severe} severe). "
            "Vehicle damage risk is elevated."
        )

    if moderate > 0:
        return (
            f"{pothole_count} pothole(s) detected "
            f"near the route "
            f"({minor} minor, "
            f"{moderate} moderate). "
            "Use caution."
        )

    return (
        f"{pothole_count} minor pothole(s) "
        "detected near the route."
    )


def create_route_options(
    converted_routes
):
    if not converted_routes:
        return []

    for route in converted_routes:
        health_eval = calculate_road_health_and_confidence(
            route["distance_km"],
            route["pothole_analysis"]
        )
        route["health_eval"] = health_eval
        route["health_score"] = health_eval["health_score"]

    distances = [
        route["distance_km"]
        for route in converted_routes
    ]

    min_distance = min(distances) if distances else 1.0

    for route in converted_routes:
        dist_km = route["distance_km"]
        analysis = route["pothole_analysis"]
        count = analysis["count"]
        severe = analysis["severe"]
        moderate = analysis["moderate"]
        minor = analysis["minor"]

        density = (count / dist_km) if dist_km > 0 else 0.0
        pothole_density_risk = 1.0 - math.exp(-density / 3.5)

        if count > 0:
            weighted_potholes = minor * 1.0 + moderate * 2.0 + severe * 3.0
            avg_severity = weighted_potholes / count
            severity_risk = max(0.0, min(1.0, (avg_severity - 1.0) / 2.0))
        else:
            severity_risk = 0.0

        pothole_risk = (pothole_density_risk * 0.60) + (severity_risk * 0.40)

        if min_distance > 0:
            distance_cost = (dist_km - min_distance) / min_distance
        else:
            distance_cost = 0.0

        optimization_score = (distance_cost * 0.60) + (pothole_risk * 0.40)
        route["routing_score"] = round(optimization_score, 4)

    recommended_index = min(
        range(len(converted_routes)),
        key=lambda index: converted_routes[index]["routing_score"]
    )
    fastest_index = min(
        range(len(converted_routes)),
        key=lambda index: converted_routes[index]["duration_minutes"]
    )

    for index, route in enumerate(converted_routes):
        if index == recommended_index:
            route["status"] = "recommended"
            route["name"] = "Recommended Route"
        elif index == fastest_index:
            route["status"] = "alternate"
            route["name"] = "Fastest Route"
        else:
            route["status"] = "avoid"
            route["name"] = "Avoid — High Risk"

    status_order = {
        "recommended": 0,
        "alternate": 1,
        "avoid": 2
    }

    sorted_converted = sorted(
        converted_routes,
        key=lambda r: (status_order.get(r["status"], 99), r["routing_score"])
    )

    route_options = []

    for index, route in enumerate(sorted_converted):
        pothole_analysis = route["pothole_analysis"]
        health_eval = route["health_eval"]

        route_options.append({
            "id": f"R{index + 1}",
            "name": route["name"],
            "distance": f"{route['distance_km']:.1f} km",
            "distance_km": route['distance_km'],
            "time": f"{route['duration_minutes']} min",
            "potholes": pothole_analysis["count"],
            "healthScore": health_eval["health_score"],
            "roadHealth": health_eval["road_health"],
            "healthLabel": health_eval["road_health_label"],
            "dataConfidence": health_eval["data_confidence"],
            "potholeDensity": health_eval["pothole_density"],
            "status": route["status"],
            "path": route["path"],
            "color": ROUTE_COLORS[index % len(ROUTE_COLORS)],
            "description": build_route_description(route, sorted_converted),
            "severityBreakdown": {
                "minor": pothole_analysis["minor"],
                "moderate": pothole_analysis["moderate"],
                "severe": pothole_analysis["severe"]
            },
            "riskScore": pothole_analysis["risk_score"],
            "routingScore": route["routing_score"],
            "potholeDetails": pothole_analysis["potholes"]
        })

    return route_options


# ============================================================
# ROUTE SUGGESTION API
# ============================================================

@app.route(
    "/suggest-routes",
    methods=["POST"]
)
def suggest_routes():
    try:
        data = request.get_json(
            silent=True
        )

        if not data:
            return jsonify({
                "success": False,
                "error": "No JSON data provided."
            }), 400

        origin = data.get(
            "origin"
        )

        destination = data.get(
            "destination"
        )

        origin_name = None

        if isinstance(
            origin,
            str
        ):
            origin_name = origin

        elif isinstance(
            origin,
            dict
        ):
            origin_name = (
                origin.get("name")
                or
                origin.get("address")
                or
                origin.get("label")
            )

        origin_name = (
            origin_name
            or
            data.get(
                "origin_name"
            )
        )

        destination_name = None

        if isinstance(
            destination,
            str
        ):
            destination_name = destination

        elif isinstance(
            destination,
            dict
        ):
            destination_name = (
                destination.get("name")
                or
                destination.get("address")
                or
                destination.get("label")
            )

        destination_name = (
            destination_name
            or
            data.get(
                "destination_name"
            )
        )

        origin_latitude = None
        origin_longitude = None
        destination_latitude = None
        destination_longitude = None

        if isinstance(
            origin,
            dict
        ):
            origin_latitude = origin.get(
                "latitude",
                origin.get(
                    "lat"
                )
            )

            origin_longitude = origin.get(
                "longitude",
                origin.get(
                    "lng"
                )
            )

        else:
            origin_latitude = data.get(
                "origin_latitude"
            )

            origin_longitude = data.get(
                "origin_longitude"
            )

        if isinstance(
            destination,
            dict
        ):
            destination_latitude = destination.get(
                "latitude",
                destination.get(
                    "lat"
                )
            )

            destination_longitude = destination.get(
                "longitude",
                destination.get(
                    "lng"
                )
            )

        else:
            destination_latitude = data.get(
                "destination_latitude"
            )

            destination_longitude = data.get(
                "destination_longitude"
            )

        resolved_origin = resolve_location(
            origin_name,
            origin_latitude,
            origin_longitude
        )

        if resolved_origin is None:
            return jsonify({
                "success": False,
                "error":
                    (
                        "Could not locate the starting point. "
                        "Please enter a more specific place name."
                    )
            }), 400

        resolved_destination = resolve_location(
            destination_name,
            destination_latitude,
            destination_longitude
        )

        if resolved_destination is None:
            return jsonify({
                "success": False,
                "error":
                    (
                        "Could not locate the destination. "
                        "Please enter a more specific place name."
                    )
            }), 400

        origin_latitude = float(
            resolved_origin[
                "latitude"
            ]
        )

        origin_longitude = float(
            resolved_origin[
                "longitude"
            ]
        )

        destination_latitude = float(
            resolved_destination[
                "latitude"
            ]
        )

        destination_longitude = float(
            resolved_destination[
                "longitude"
            ]
        )

        all_potholes = (
            load_all_route_potholes()
        )

        osrm_routes = get_osrm_routes(
            origin_latitude,
            origin_longitude,
            destination_latitude,
            destination_longitude
        )

        converted_routes = []

        for index, osrm_route in enumerate(
            osrm_routes
        ):
            converted_routes.append(
                convert_osrm_route(
                    osrm_route,
                    index,
                    all_potholes
                )
            )

        route_options = (
            create_route_options(
                converted_routes
            )
        )

        if not route_options:
            return jsonify({
                "success": False,
                "error":
                    "Unable to create route suggestions."
            }), 500

        return jsonify({
            "success": True,

            "origin_name":
                origin_name,

            "destination_name":
                destination_name,

            "origin": {
                "latitude":
                    origin_latitude,

                "longitude":
                    origin_longitude,

                "display_name":
                    resolved_origin[
                        "display_name"
                    ],

                "geocoding_source":
                    resolved_origin[
                        "source"
                    ]
            },

            "destination": {
                "latitude":
                    destination_latitude,

                "longitude":
                    destination_longitude,

                "display_name":
                    resolved_destination[
                        "display_name"
                    ],

                "geocoding_source":
                    resolved_destination[
                        "source"
                    ]
            },

            "route_count":
                len(
                    route_options
                ),

            "routing_engine":
                "OSRM",

            "routing_method":
                (
                    "OSRM alternative routes + "
                    "INFRASCAN pothole-aware risk scoring"
                ),

            "potholes_considered":
                len(
                    all_potholes
                ),

            "mapped_pothole_count":
                len(
                    all_potholes
                ),

            "pothole_corridor_meters":
                POTHOLE_CORRIDOR_METERS,

            "mapPotholes":
                all_potholes,

            "routes":
                route_options
        })

    except requests.exceptions.Timeout:
        return jsonify({
            "success": False,
            "error":
                (
                    "Routing/geocoding service timed out. "
                    "Please try again."
                )
        }), 504

    except requests.exceptions.RequestException as error:
        print(
            "NETWORK REQUEST ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "error":
                "Unable to connect to the routing service.",
            "details":
                str(error)
        }), 502

    except Exception as error:
        print(
            "ERROR GENERATING ROUTES:",
            str(error)
        )

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ============================================================
# HEALTH CHECK
# ============================================================

@app.route(
    "/",
    methods=["GET"]
)
def home():
    database_status = test_database_connection()
    db_info = get_database_info()
    model_info = get_model_info()

    return jsonify({
        "success": database_status,
        "status": "success" if database_status else "database_error",
        "message": "INFRASCAN YOLO backend is running.",
        "model_loaded": model_info.get("loaded", True),
        "model": model_info,
        "database": {
            "backend": db_info.get("backend"),
            "host": db_info.get("host"),
            "database": db_info.get("database"),
            "connected": database_status,
        },
        "services": {
            "authentication": f"{db_info.get('backend')} users table",
            "routing": "OSRM",
            "geocoding": "Nominatim",
            "pothole_database": db_info.get("backend"),
            "pothole_dataset": GLOBAL_POTHOLES_FILE.name,
        },
    })


@app.route("/health", methods=["GET"])
def health_check():
    database_status = test_database_connection()
    db_info = get_database_info()
    model_info = get_model_info()
    return jsonify({
        "status": "ok" if database_status else "degraded",
        "model_loaded": model_info.get("loaded", True),
        "model_engine": model_info.get("engine"),
        "database_connected": database_status,
        "database_backend": db_info.get("backend"),
    }), 200 if database_status else 503


# ============================================================
# DETECTION API
# ============================================================

@app.route(
    "/detect",
    methods=["POST", "OPTIONS"]
)
def detect():
    try:
        print(f"[DETECT LOG] Method: {request.method}", flush=True)
        print(f"[DETECT LOG] Content-Type: {request.content_type}", flush=True)
        print(f"[DETECT LOG] Files keys: {list(request.files.keys())}", flush=True)
        print(f"[DETECT LOG] Form keys: {list(request.form.keys())}", flush=True)

        if request.method == "OPTIONS":
            return jsonify({
                "success": True
            }), 200

        if is_rate_limited("detect", limit=25, window_seconds=60):
            return jsonify({
                "success": False,
                "error": "Rate limit exceeded. Please wait a moment before scanning again."
            }), 429

        if "image" not in request.files:
            return jsonify({
                "success": False,
                "error": "No image uploaded."
            }), 400

        file = request.files[
            "image"
        ]

        if not file.filename:
            return jsonify({
                "success": False,
                "error": "No image selected."
            }), 400

        allowed_extensions = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
        ext = Path(file.filename).suffix.lower()
        if ext and ext not in allowed_extensions:
            return jsonify({
                "success": False,
                "error": "Unsupported file format. Please upload a JPG, PNG, or WebP image."
            }), 400

        file_id = str(
            uuid.uuid4()
        )

        input_filename = (
            f"{file_id}.jpg"
        )

        output_filename = (
            f"{file_id}_result.jpg"
        )

        inference_filename = (
            f"{file_id}_inference.jpg"
        )

        input_path = (
            UPLOAD_DIR
            /
            input_filename
        )

        output_path = (
            OUTPUT_DIR
            /
            output_filename
        )

        inference_path = (
            INFERENCE_DIR
            /
            inference_filename
        )

        file.save(
            str(
                input_path
            )
        )

        try:
            with Image.open(input_path) as check_img:
                check_img.verify()
        except (UnidentifiedImageError, Exception):
            try:
                input_path.unlink(missing_ok=True)
            except Exception:
                pass
            return jsonify({
                "success": False,
                "error": "Invalid or corrupted image file. Please upload a valid JPG, PNG, or WebP road photo."
            }), 400

        prepare_image_for_inference(
            input_path,
            inference_path
        )

        prediction = predict_image(
            inference_path,
            output_path
        )

        try:
            crack_result = crack_detector.predict_cracks(
                inference_path
            )
        except Exception as c_err:
            print(f"[DETECT LOG] Crack detection warning: {c_err}", flush=True)
            crack_result = {
                "available": False,
                "status": "model_requires_training",
                "message": (
                    "Crack detection architecture is prepared. A separate model file "
                    "(road_damage_model.pt) trained on the RDD2022 dataset is required "
                    "to activate live crack detection."
                ),
                "target_classes": [
                    "Longitudinal Crack",
                    "Transverse Crack",
                    "Alligator Crack"
                ],
                "detections": []
            }
        finally:
            try:
                inference_path.unlink(missing_ok=True)
            except Exception:
                pass

        original_image_url = (
            create_file_url(
                "/upload",
                input_filename
            )
        )

        result_url = (
            create_file_url(
                "/result",
                output_filename
            )
        )

        return jsonify({
            "success":
                True,

            "original_image":
                original_image_url,

            "result_image":
                result_url,

            "image_filename":
                input_filename,

            "inference_filename":
                inference_filename,

            "detection_count":
                prediction.get(
                    "detection_count",
                    0
                ),

            "has_pothole":
                prediction.get(
                    "has_pothole",
                    False
                ),

            "overall_severity":
                prediction.get(
                    "overall_severity",
                    "none"
                ),

            "inference_time_ms":
                prediction.get(
                    "inference_time_ms"
                ),

            "engine":
                prediction.get(
                    "engine"
                ),

            "detections":
                prediction.get(
                    "detections",
                    []
                ),

            "crack_detection":
                crack_result
        })

    except Exception as error:
        print(
            "ERROR DURING DETECTION:",
            str(error)
        )

        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ============================================================
# SERVE YOLO RESULT IMAGE
# ============================================================

@app.route(
    "/result/<filename>",
    methods=["GET"]
)
def result_image(
    filename
):
    try:
        file_path = (
            OUTPUT_DIR
            /
            filename
        ).resolve()

        output_directory = (
            OUTPUT_DIR.resolve()
        )

        if (
            output_directory
            not in
            file_path.parents
        ):
            return jsonify({
                "success": False,
                "error": "Invalid file path."
            }), 400

        if not file_path.exists():
            stored_bytes, stored_mime = load_stored_image(filename)
            if stored_bytes is not None:
                return send_file(io.BytesIO(stored_bytes), mimetype=stored_mime)
            return jsonify({
                "success": False,
                "error":
                    "Result image not found."
            }), 404

        return send_file(
            str(
                file_path
            )
        )

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ============================================================
# SERVE ORIGINAL UPLOADED IMAGE
# ============================================================

@app.route(
    "/upload/<filename>",
    methods=["GET"]
)
def uploaded_image(
    filename
):
    try:
        file_path = (
            UPLOAD_DIR
            /
            filename
        ).resolve()

        upload_directory = (
            UPLOAD_DIR.resolve()
        )

        if (
            upload_directory
            not in
            file_path.parents
        ):
            return jsonify({
                "success": False,
                "error": "Invalid file path."
            }), 400

        if not file_path.exists():
            stored_bytes, stored_mime = load_stored_image(filename)
            if stored_bytes is not None:
                return send_file(io.BytesIO(stored_bytes), mimetype=stored_mime)
            return jsonify({
                "success": False,
                "error":
                    "Uploaded image not found."
            }), 404

        return send_file(
            str(
                file_path
            )
        )

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ============================================================
# ADD USER POTHOLE -> MYSQL
# ============================================================

@app.route(
    "/add-pothole",
    methods=["POST", "OPTIONS"]
)
def add_pothole():
    if request.method == "OPTIONS":
        return jsonify({
            "success": True
        }), 200

    if not get_authenticated_user_id():
        return jsonify({
            "success": False,
            "message": "Authentication required to report potholes."
        }), 401

    if is_rate_limited("add_pothole", limit=30, window_seconds=60):
        return jsonify({
            "success": False,
            "message": "Too many requests. Please wait a moment."
        }), 429

    connection = None
    cursor = None

    try:
        data = request.get_json(
            silent=True
        )

        if not data:
            return jsonify({
                "success": False,
                "message":
                    "No data provided."
            }), 400

        latitude = data.get(
            "latitude"
        )

        longitude = data.get(
            "longitude"
        )

        accuracy = data.get(
            "accuracy"
        )

        try:
            accuracy = float(accuracy) if accuracy is not None else None
        except (TypeError, ValueError):
            accuracy = None

        timestamp = data.get(
            "timestamp"
        )

        if timestamp is not None:
            timestamp = str(timestamp)
        else:
            timestamp = datetime.utcnow().isoformat() + "Z"

        severity = data.get(
            "severity"
        )

        confidence = data.get(
            "confidence",
            0
        )

        image_url = data.get(
            "image_url"
        )

        result_image_url = data.get(
            "result_image_url"
        )

        image_filename = data.get(
            "image_filename"
        )

        depth = data.get(
            "depth",
            "Not available"
        )

        street = data.get(
            "street",
            "GPS detected location"
        )

        reported = data.get(
            "reported",
            "User"
        )

        source = data.get(
            "source",
            "YOLOv8"
        )

        # ----------------------------------------------------
        # GPS
        # ----------------------------------------------------

        if (
            latitude is None
            or
            longitude is None
        ):
            return jsonify({
                "success": False,
                "message":
                    "GPS coordinates are required."
            }), 400

        try:
            latitude = float(
                latitude
            )

            longitude = float(
                longitude
            )

        except (
            TypeError,
            ValueError
        ):
            return jsonify({
                "success": False,
                "message":
                    "Latitude and longitude must be numbers."
            }), 400

        if not (
            -90 <= latitude <= 90
        ):
            return jsonify({
                "success": False,
                "message":
                    "Invalid latitude."
            }), 400

        if not (
            -180 <= longitude <= 180
        ):
            return jsonify({
                "success": False,
                "message":
                    "Invalid longitude."
            }), 400

        # ----------------------------------------------------
        # Severity
        # ----------------------------------------------------

        allowed_severity = [
            "minor",
            "moderate",
            "severe"
        ]

        severity = str(
            severity
            or
            "minor"
        ).lower()

        if severity not in allowed_severity:
            return jsonify({
                "success": False,
                "message":
                    "Invalid severity."
            }), 400

        # ----------------------------------------------------
        # Confidence
        # ----------------------------------------------------

        try:
            confidence = float(
                confidence
            )
        except (
            TypeError,
            ValueError
        ):
            confidence = 0.0

        confidence = max(
            0.0,
            min(
                confidence,
                1.0
            )
        )

        # ----------------------------------------------------
        # Area ratio
        # ----------------------------------------------------

        area_ratio = data.get(
            "area_ratio",
            data.get(
                "relative_area",
                data.get(
                    "bbox_area_ratio",
                    0
                )
            )
        )

        try:
            area_ratio = float(
                area_ratio
            )
        except (
            TypeError,
            ValueError
        ):
            area_ratio = 0.0

        area_ratio = max(
            0.0,
            area_ratio
        )

        # ----------------------------------------------------
        # EXTERNAL ID
        # ----------------------------------------------------

        external_id = (
            "PTH-"
            +
            str(
                uuid.uuid4()
            )[:8].upper()
        )

        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        # ----------------------------------------------------
        # PROXIMITY DUPLICATE CHECK (20 Meters Threshold)
        # ----------------------------------------------------
        DUPLICATE_THRESHOLD_METERS = 20.0

        cursor.execute(
            """
            SELECT
                id,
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
                detections_count,
                created_at
            FROM potholes
            WHERE
                ABS(latitude - %s) < 0.0005
                AND
                ABS(longitude - %s) < 0.0005
            """,
            (
                latitude,
                longitude
            )
        )

        existing_rows = cursor.fetchall()

        closest_pothole = None
        min_dist = float("inf")

        for existing in existing_rows:
            dist = haversine_distance(
                latitude,
                longitude,
                float(existing["latitude"]),
                float(existing["longitude"])
            )
            if dist <= DUPLICATE_THRESHOLD_METERS and dist < min_dist:
                min_dist = dist
                closest_pothole = existing

        if closest_pothole is not None:
            # SAME PHYSICAL POTHOLE -> ADD OBSERVATION TO EXISTING POTHOLE
            pothole_database_id = closest_pothole["id"]
            current_count = closest_pothole.get("detections_count") or 1
            new_count = current_count + 1

            cursor.execute(
                """
                UPDATE potholes
                SET detections_count = %s,
                    created_at = CURRENT_TIMESTAMP
                WHERE id = %s
                """,
                (
                    new_count,
                    pothole_database_id
                )
            )

            cursor.execute(
                """
                INSERT INTO detections
                (
                    pothole_id,
                    confidence,
                    severity,
                    area_ratio,
                    object_type,
                    source
                )
                VALUES
                (
                    %s,
                    %s,
                    %s,
                    %s,
                    'pothole',
                    %s
                )
                """,
                (
                    pothole_database_id,
                    round(confidence, 4),
                    severity,
                    round(area_ratio, 6),
                    source
                )
            )

            connection.commit()

            if image_filename:
                save_stored_image(image_filename, UPLOAD_DIR / Path(image_filename).name)
                result_name = f"{Path(image_filename).stem}_result.jpg"
                save_stored_image(result_name, OUTPUT_DIR / result_name)

            closest_pothole["detections_count"] = new_count
            updated_pothole = mysql_row_to_pothole(closest_pothole)
            if updated_pothole is not None:
                updated_pothole["result_image_url"] = result_image_url
                updated_pothole["image_filename"] = image_filename
                updated_pothole["area_ratio"] = area_ratio

            return jsonify({
                "success": True,
                "duplicate": True,
                "observation_added": True,
                "message": f"Observation added to existing pothole ({round(min_dist, 1)}m away). Total observations: {new_count}.",
                "pothole": updated_pothole
            })

        # ----------------------------------------------------
        # NEW UNIQUE POTHOLE
        # ----------------------------------------------------

        cursor.execute(
            """
            INSERT INTO potholes
            (
                external_id,
                latitude,
                longitude,
                accuracy,
                timestamp,
                severity,
                confidence,
                reported,
                depth,
                street,
                source,
                image_url,
                detections_count
            )
            VALUES
            (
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
                %s,
                %s,
                1
            )
            """,
            (
                external_id,
                latitude,
                longitude,
                accuracy,
                timestamp,
                severity,
                round(
                    confidence,
                    4
                ),
                reported,
                depth,
                street,
                source,
                image_url
            )
        )

        pothole_database_id = cursor.lastrowid

        # ----------------------------------------------------
        # INSERT INITIAL DETECTION / OBSERVATION
        # ----------------------------------------------------

        cursor.execute(
            """
            INSERT INTO detections
            (
                pothole_id,
                confidence,
                severity,
                area_ratio,
                object_type,
                source
            )
            VALUES
            (
                %s,
                %s,
                %s,
                %s,
                'pothole',
                %s
            )
            """,
            (
                pothole_database_id,
                round(
                    confidence,
                    4
                ),
                severity,
                round(
                    area_ratio,
                    6
                ),
                source
            )
        )

        connection.commit()

        if image_filename:
            save_stored_image(image_filename, UPLOAD_DIR / Path(image_filename).name)
            result_name = f"{Path(image_filename).stem}_result.jpg"
            save_stored_image(result_name, OUTPUT_DIR / result_name)

        # ----------------------------------------------------
        # RETURN CREATED POTHOLE
        # ----------------------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                external_id,
                latitude,
                longitude,
                accuracy,
                timestamp,
                severity,
                confidence,
                reported,
                depth,
                street,
                source,
                image_url,
                detections_count,
                created_at
            FROM potholes
            WHERE id = %s
            LIMIT 1
            """,
            (
                pothole_database_id,
            )
        )

        created_row = cursor.fetchone()

        created_pothole = (
            mysql_row_to_pothole(
                created_row
            )
        )

        if created_pothole is not None:
            created_pothole[
                "result_image_url"
            ] = result_image_url

            created_pothole[
                "image_filename"
            ] = image_filename

            created_pothole[
                "area_ratio"
            ] = area_ratio

        return jsonify({
            "success": True,
            "duplicate": False,
            "message":
                "Pothole added to database.",
            "pothole":
                created_pothole
        })

    except Exception as error:
        if connection is not None:
            connection.rollback()

        if is_db_error(error):
            print("DATABASE ERROR ADDING POTHOLE:", str(error))
            return jsonify({
                "success": False,
                "message": f"Database error: {str(error)}"
            }), 500

        print(
            "ERROR ADDING POTHOLE:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# GET USER POTHOLES
# ============================================================

@app.route(
    "/potholes",
    methods=["GET"]
)
def get_potholes():
    try:
        potholes = load_potholes()

        return jsonify({
            "success": True,
            "count":
                len(
                    potholes
                ),
            "potholes":
                potholes
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error),
            "potholes": []
        }), 500


# ============================================================
# GET SINGLE POTHOLE + DETECTIONS
# ============================================================

@app.route(
    "/potholes/<external_id>",
    methods=["GET"]
)
def get_single_pothole(
    external_id
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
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
                detections_count,
                created_at
            FROM potholes
            WHERE external_id = %s
            LIMIT 1
            """,
            (
                external_id,
            )
        )

        pothole_row = cursor.fetchone()

        if pothole_row is None:
            return jsonify({
                "success": False,
                "message":
                    "Pothole not found."
            }), 404

        pothole = mysql_row_to_pothole(
            pothole_row
        )

        cursor.execute(
            """
            SELECT
                id,
                pothole_id,
                confidence,
                severity,
                area_ratio,
                created_at
            FROM detections
            WHERE pothole_id = %s
            ORDER BY created_at DESC, id DESC
            """,
            (
                pothole_row["id"],
            )
        )

        detections = cursor.fetchall()

        for detection in detections:
            if detection.get(
                "created_at"
            ) is not None:
                detection[
                    "created_at"
                ] = format_timestamp(
                    detection["created_at"]
                )

            if detection.get(
                "confidence"
            ) is not None:
                detection[
                    "confidence"
                ] = float(
                    detection[
                        "confidence"
                    ]
                )

            if detection.get(
                "area_ratio"
            ) is not None:
                detection[
                    "area_ratio"
                ] = float(
                    detection[
                        "area_ratio"
                    ]
                )

        pothole[
            "detections"
        ] = detections

        return jsonify({
            "success": True,
            "pothole":
                pothole
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# CLEAR USER POTHOLES
# ============================================================

@app.route(
    "/potholes/clear",
    methods=["DELETE"]
)
def clear_potholes():
    if not get_authenticated_user_id():
        return jsonify({
            "success": False,
            "message": "Authentication required."
        }), 401

    if os.getenv("ALLOW_CLEAR_ALL", "false").lower() != "true":
        return jsonify({
            "success": False,
            "message": "Bulk deletion is disabled in production to protect stored data."
        }), 403

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor()

        cursor.execute(
            "DELETE FROM detections"
        )

        deleted_detections = (
            cursor.rowcount
        )

        cursor.execute(
            "DELETE FROM potholes"
        )

        deleted_potholes = (
            cursor.rowcount
        )

        connection.commit()

        return jsonify({
            "success": True,
            "message":
                "All user potholes cleared from MySQL database.",
            "deleted_potholes":
                deleted_potholes,
            "deleted_detections":
                deleted_detections
        })

    except Exception as error:
        if connection is not None:
            connection.rollback()

        return jsonify({
            "success": False,
            "message": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# GET GLOBAL INDIA POTHOLES
# ============================================================

@app.route(
    "/global-potholes",
    methods=["GET"]
)
def get_global_potholes():
    try:
        if not GLOBAL_POTHOLES_FILE.exists():
            return jsonify({
                "success": True,
                "count": 0,
                "potholes": [],
                "message":
                    "Global pothole dataset file not found."
            })

        with open(
            GLOBAL_POTHOLES_FILE,
            "r",
            encoding="utf-8"
        ) as file:
            data = json.load(
                file
            )

        if isinstance(
            data,
            dict
        ):
            potholes = data.get(
                "potholes",
                []
            )

        elif isinstance(
            data,
            list
        ):
            potholes = data

        else:
            return jsonify({
                "success": False,
                "count": 0,
                "potholes": [],
                "error":
                    "Invalid global pothole JSON structure."
            }), 500

        normalized_potholes = []

        for pothole in potholes:
            normalized = normalize_pothole(
                pothole,
                "Indian Pothole Dataset + YOLOv8"
            )

            if normalized is not None:
                normalized_potholes.append(
                    normalized
                )

        metadata = (
            data
            if isinstance(
                data,
                dict
            )
            else
            {}
        )

        return jsonify({
            "success": True,

            "count":
                len(
                    normalized_potholes
                ),

            "generated_at":
                metadata.get(
                    "generated_at"
                ),

            "source":
                metadata.get(
                    "source",
                    "Indian Pothole Dataset"
                ),

            "country":
                metadata.get(
                    "country",
                    "India"
                ),

            "total_india_images":
                metadata.get(
                    "total_india_images",
                    0
                ),

            "processed_images":
                metadata.get(
                    "processed_images",
                    0
                ),

            "detected_images":
                metadata.get(
                    "detected_images",
                    0
                ),

            "no_detection_images":
                metadata.get(
                    "no_detection_images",
                    0
                ),

            "missing_images":
                metadata.get(
                    "missing_images",
                    0
                ),

            "invalid_gps":
                metadata.get(
                    "invalid_gps",
                    0
                ),

            "detection_errors":
                metadata.get(
                    "detection_errors",
                    0
                ),

            "map_locations_generated":
                metadata.get(
                    "map_locations_generated",
                    len(
                        normalized_potholes
                    )
                ),

            "potholes":
                normalized_potholes
        })

    except json.JSONDecodeError as error:
        return jsonify({
            "success": False,
            "count": 0,
            "potholes": [],
            "error":
                f"Invalid JSON: {str(error)}"
        }), 500

    except Exception as error:
        print(
            "ERROR LOADING GLOBAL POTHOLES:",
            str(error)
        )

        return jsonify({
            "success": False,
            "count": 0,
            "potholes": [],
            "error": str(error)
        }), 500


# ============================================================
# DEBUG POTHOLES
# ============================================================

@app.route(
    "/debug-potholes",
    methods=["GET"]
)
def debug_potholes():
    if not get_authenticated_user_id():
        return jsonify({
            "success": False,
            "error": "Authentication required."
        }), 401

    try:
        user_potholes = load_potholes()

        global_potholes = (
            load_global_potholes()
        )

        all_potholes = (
            load_all_route_potholes()
        )

        return jsonify({
            "success": True,

            "database": {
                **get_database_info(),
                "connected": test_database_connection(),
            },

            "global_file":
                str(
                    GLOBAL_POTHOLES_FILE
                ),

            "global_file_exists":
                GLOBAL_POTHOLES_FILE.exists(),

            "user_pothole_count":
                len(
                    user_potholes
                ),

            "global_pothole_count":
                len(
                    global_potholes
                ),

            "combined_pothole_count":
                len(
                    all_potholes
                ),

            "sample_potholes":
                all_potholes[
                    :10
                ]
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500


# ============================================================
# DEBUG DETECTIONS
# ============================================================

@app.route(
    "/debug-detections",
    methods=["GET"]
)
def debug_detections():
    if not get_authenticated_user_id():
        return jsonify({
            "success": False,
            "error": "Authentication required."
        }), 401

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            "SELECT COUNT(*) AS count FROM potholes"
        )

        pothole_count = cursor.fetchone()[
            "count"
        ]

        cursor.execute(
            "SELECT COUNT(*) AS count FROM detections"
        )

        detection_count = cursor.fetchone()[
            "count"
        ]

        cursor.execute(
            """
            SELECT
                id,
                pothole_id,
                confidence,
                severity,
                area_ratio,
                created_at
            FROM detections
            ORDER BY created_at DESC, id DESC
            LIMIT 20
            """
        )

        detections = cursor.fetchall()

        for detection in detections:
            if detection.get(
                "created_at"
            ) is not None:
                detection[
                    "created_at"
                ] = format_timestamp(
                    detection["created_at"]
                )

            if detection.get(
                "confidence"
            ) is not None:
                detection[
                    "confidence"
                ] = float(
                    detection[
                        "confidence"
                    ]
                )

            if detection.get(
                "area_ratio"
            ) is not None:
                detection[
                    "area_ratio"
                ] = float(
                    detection[
                        "area_ratio"
                    ]
                )

        return jsonify({
            "success": True,

            "pothole_count":
                pothole_count,

            "detection_count":
                detection_count,

            "recent_detections":
                detections
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# DEBUG USERS
# ============================================================

@app.route(
    "/debug-users",
    methods=["GET"]
)
def debug_users():
    if not get_authenticated_user_id():
        return jsonify({
            "success": False,
            "error": "Authentication required."
        }), 401

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            dictionary=True
        )

        cursor.execute(
            """
            SELECT
                id,
                name,
                email,
                created_at
            FROM users
            ORDER BY created_at DESC, id DESC
            """
        )

        users = cursor.fetchall()

        for user in users:
            if user.get(
                "created_at"
            ) is not None:
                user[
                    "created_at"
                ] = format_timestamp(
                    user["created_at"]
                )

        return jsonify({
            "success": True,
            "count":
                len(
                    users
                ),
            "users":
                users
        })

    except Exception as error:
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# REAL INFRASCAN ANALYTICS ENDPOINT
# ============================================================

@app.route("/analytics/summary", methods=["GET", "OPTIONS"])
def get_analytics_summary():
    if request.method == "OPTIONS":
        return jsonify({"success": True}), 200

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # 1. Total Unique Mapped Potholes (MySQL + Pre-mapped Global Dataset)
        cursor.execute("SELECT COUNT(*) AS total_potholes FROM potholes")
        row_p = cursor.fetchone()
        db_potholes = int(row_p["total_potholes"]) if row_p else 0

        # Load Global / Indian Pothole Dataset (same source as Routes.tsx)
        raw_global = load_global_potholes()
        global_potholes = [normalize_pothole(p, "Global Potholes Dataset + YOLOv8") for p in raw_global]
        global_potholes = [p for p in global_potholes if p is not None]

        total_potholes = db_potholes + len(global_potholes)

        # 2. Total Observations (sum of detections_count from potholes + global detections)
        cursor.execute("SELECT COALESCE(SUM(COALESCE(detections_count, 1)), 0) AS total_obs FROM potholes")
        row_obs = cursor.fetchone()
        db_obs = int(row_obs["total_obs"]) if row_obs and row_obs["total_obs"] else db_potholes
        global_obs = sum(int(p.get("detections", 1) or 1) for p in global_potholes)
        total_obs = db_obs + global_obs

        # 3. Severity Distribution (Sums exactly to total_potholes)
        cursor.execute("""
            SELECT 
                CASE 
                    WHEN LOWER(TRIM(severity)) = 'minor' THEN 'minor'
                    WHEN LOWER(TRIM(severity)) = 'moderate' THEN 'moderate'
                    WHEN LOWER(TRIM(severity)) = 'severe' THEN 'severe'
                    ELSE 'unclassified'
                END AS sev_cat, 
                COUNT(*) AS cnt 
            FROM potholes 
            GROUP BY sev_cat
        """)
        sev_rows = cursor.fetchall() or []
        severity_distribution = {"minor": 0, "moderate": 0, "severe": 0}
        for r in sev_rows:
            s_name = r["sev_cat"]
            if s_name in severity_distribution:
                severity_distribution[s_name] += int(r["cnt"])
            else:
                severity_distribution["moderate"] += int(r["cnt"])

        for p in global_potholes:
            s_name = str(p.get("severity", "minor")).lower().strip()
            if s_name in severity_distribution:
                severity_distribution[s_name] += 1
            elif s_name in ("moderate", "medium"):
                severity_distribution["moderate"] += 1
            elif s_name in ("severe", "high"):
                severity_distribution["severe"] += 1
            else:
                severity_distribution["minor"] += 1

        severe_potholes = severity_distribution.get("severe", 0)

        # 4. Observation Sources (AI vs User - Sums exactly to total_obs)
        cursor.execute("""
            SELECT 
                CASE 
                    WHEN UPPER(TRIM(source)) = 'USER' THEN 'USER'
                    ELSE 'AI'
                END AS source_type,
                SUM(COALESCE(detections_count, 1)) AS cnt
            FROM potholes
            GROUP BY source_type
        """)
        source_rows = cursor.fetchall() or []
        source_counts = {"AI": 0, "USER": 0}
        for r in source_rows:
            source_counts[r["source_type"]] = int(r["cnt"])

        ai_count = source_counts["AI"] + global_obs
        user_count = source_counts["USER"]
        total_src = ai_count + user_count
        ai_pct = round((ai_count / total_src) * 100, 1) if total_src > 0 else 0.0
        user_pct = round((user_count / total_src) * 100, 1) if total_src > 0 else 0.0

        # 5. Observations Over Time (Grouped by Date)
        cursor.execute("""
            SELECT DATE(created_at) AS obs_date, COUNT(*) AS count
            FROM potholes
            GROUP BY DATE(created_at)
            ORDER BY obs_date ASC
            LIMIT 30
        """)
        date_rows = cursor.fetchall() or []
        timeline_daily = []
        for r in date_rows:
            d_str = str(r["obs_date"]) if r["obs_date"] else "Unknown"
            timeline_daily.append({
                "date": d_str,
                "count": int(r["count"])
            })

        # 6. Detection Confidence Stats
        cursor.execute("""
            SELECT 
                COALESCE(AVG(confidence), 0) AS avg_conf,
                COALESCE(SUM(CASE WHEN confidence >= 0.80 THEN 1 ELSE 0 END), 0) AS high_conf,
                COALESCE(SUM(CASE WHEN confidence >= 0.50 AND confidence < 0.80 THEN 1 ELSE 0 END), 0) AS med_conf,
                COALESCE(SUM(CASE WHEN confidence < 0.50 THEN 1 ELSE 0 END), 0) AS low_conf
            FROM potholes
        """)
        conf_row = cursor.fetchone() or {}
        avg_confidence = round(float(conf_row.get("avg_conf", 0.0)), 4)
        high_conf_count = int(conf_row.get("high_conf", 0))
        med_conf_count = int(conf_row.get("med_conf", 0))
        low_conf_count = int(conf_row.get("low_conf", 0))

        # 7. Hotspots (Severe or High Observation Potholes)
        cursor.execute("""
            SELECT 
                external_id,
                latitude,
                longitude,
                severity,
                confidence,
                detections_count,
                street,
                source,
                created_at
            FROM potholes
            ORDER BY 
                (CASE WHEN LOWER(severity) = 'severe' THEN 3 WHEN LOWER(severity) = 'moderate' THEN 2 ELSE 1 END) DESC,
                detections_count DESC
            LIMIT 8
        """)
        hotspot_rows = cursor.fetchall() or []
        hotspots = []
        for r in hotspot_rows:
            hotspots.append({
                "id": r["external_id"],
                "latitude": float(r["latitude"]),
                "longitude": float(r["longitude"]),
                "severity": r["severity"],
                "confidence": round(float(r["confidence"] or 0.0), 3),
                "detections_count": int(r["detections_count"] or 1),
                "street": r.get("street") or "GPS detected location",
                "source": r.get("source") or "YOLOv8",
                "created_at": str(r["created_at"]) if r.get("created_at") else None
            })

        # 8. Road Health Score & Distribution Calculation
        sev_severe = severity_distribution.get("severe", 0)
        sev_moderate = severity_distribution.get("moderate", 0)
        sev_minor = severity_distribution.get("minor", 0)
        
        if total_potholes > 0:
            penalty = (sev_severe * 0.85 + sev_moderate * 0.45 + sev_minor * 0.15) / total_potholes
            avg_road_health = max(0, min(100, round(100 * (1.0 - penalty))))
        else:
            avg_road_health = 100

        road_health_distribution = {
            "good": sev_minor,
            "fair": sev_moderate,
            "poor": sev_severe
        }

        # 9. Data Confidence / Coverage Assessment
        if total_obs >= 50:
            coverage_level = "HIGH"
            coverage_desc = f"Data confidence is HIGH based on {total_obs} mapped observations. Note: No known potholes in an unmapped area does not guarantee a damage-free road."
        elif total_obs >= 20:
            coverage_level = "MEDIUM"
            coverage_desc = f"Data confidence is MEDIUM based on {total_obs} mapped observations. Coverage is moderate across known segments."
        elif total_obs > 0:
            coverage_level = "LOW"
            coverage_desc = f"Data confidence is LOW based on {total_obs} mapped observations. Limited geographic sampling."
        else:
            coverage_level = "INSUFFICIENT DATA"
            coverage_desc = "Insufficient data available. Mapped observations are required to calculate confidence."

        # 10. Crack Detection Records Check
        cursor.execute("SELECT COUNT(*) AS count FROM road_damage")
        row_crack = cursor.fetchone()
        crack_count = int(row_crack["count"]) if row_crack else 0
        
        crack_analytics = {
            "available": crack_count > 0,
            "status": "active" if crack_count > 0 else "model_requires_training",
            "message": (
                f"Recorded {crack_count} crack observation(s)." if crack_count > 0 else
                "Crack detection architecture is prepared. A separate model file (road_damage_model.pt) trained on the RDD2022 dataset is required to activate live crack detection."
            ),
            "target_classes": [
                "Longitudinal Crack",
                "Transverse Crack",
                "Alligator Crack"
            ],
            "crack_count": crack_count
        }

        return jsonify({
            "success": True,
            "summary": {
                "total_mapped_potholes": total_potholes,
                "total_observations": total_obs,
                "severe_potholes": severe_potholes,
                "average_road_health": avg_road_health
            },
            "severity_distribution": severity_distribution,
            "road_health_distribution": road_health_distribution,
            "observation_sources": {
                "ai_detections": ai_count,
                "user_reports": user_count,
                "ai_percentage": ai_pct,
                "user_percentage": user_pct
            },
            "observations_over_time": timeline_daily,
            "detection_confidence": {
                "average_confidence": avg_confidence,
                "high_confidence_count": high_conf_count,
                "medium_confidence_count": med_conf_count,
                "low_confidence_count": low_conf_count
            },
            "hotspots": hotspots,
            "data_confidence": {
                "level": coverage_level,
                "description": coverage_desc,
                "observation_count": total_obs
            },
            "crack_analytics": crack_analytics
        }), 200

    except Exception as error:
        print(f"[ANALYTICS ERROR] {error}")
        return jsonify({
            "success": False,
            "error": str(error)
        }), 500
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


# ============================================================
# INITIALIZE DATABASE ON APP STARTUP (INCLUDING GUNICORN)
# ============================================================

try:
    initialize_database()
except Exception as _init_err:
    print("Startup DB initialization warning:", _init_err)


# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":
    port = int(os.getenv("PORT", "5000"))
    debug_mode = os.getenv("FLASK_DEBUG", "false").lower() == "true"

    print()
    print("=" * 80)
    print(
        "INFRASCAN BACKEND SERVER"
    )
    print("=" * 80)

    print()
    print(
        f"Server: http://0.0.0.0:{port}"
    )

    print()
    print(
        "Database:",
        get_database_info(),
        "Connected:",
        test_database_connection()
    )

    print()

    app.run(
        host="0.0.0.0",
        port=port,
        debug=debug_mode,
        use_reloader=False
    )