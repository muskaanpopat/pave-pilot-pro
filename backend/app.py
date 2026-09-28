# from pathlib import Path
# import uuid
# import json
# import math
# from datetime import datetime

# import requests

# from flask import Flask, request, send_file, jsonify
# from flask_cors import CORS
# from PIL import Image

# from predict import predict_image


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
import uuid
import json
import math
import os
from dotenv import load_dotenv
from datetime import datetime

import requests
import mysql.connector

from flask import Flask, request, send_file, jsonify, session
from flask_cors import CORS
from PIL import Image
from werkzeug.security import generate_password_hash, check_password_hash

from predict import predict_image


# ============================================================
# FLASK APPLICATION
# ============================================================

app = Flask(__name__)

# React/Vite frontend origins & Capacitor Android app origins.
# Allow all origins dynamically with credentials support for mobile webviews and local dev.
CORS(
    app,
    resources={
        r"/*": {
            "origins": "*"
        }
    },
    supports_credentials=True
)

# Flask session secret.
# Change FLASK_SECRET_KEY in production.
app.config["SECRET_KEY"] = os.getenv(
    "FLASK_SECRET_KEY",
    "infrascan-development-secret-key-change-me"
)

# Local development is HTTP, so Secure must remain False.
# SameSite=Lax works for localhost:8080 -> 127.0.0.1:5000
# while credentials: "include" is used by the React frontend.
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False



# ============================================================
# DIRECTORIES
# ============================================================

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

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
# MYSQL CONFIGURATION
# ============================================================

MYSQL_HOST = os.getenv(
    "MYSQL_HOST",
    "localhost"
)

MYSQL_PORT = int(
    os.getenv(
        "MYSQL_PORT",
        "3306"
    )
)

MYSQL_USER = os.getenv(
    "MYSQL_USER",
    "root"
)

MYSQL_PASSWORD = os.getenv(
    "MYSQL_PASSWORD",
    ""
)

MYSQL_DATABASE = os.getenv(
    "MYSQL_DATABASE",
    "infrascan"
)


# ============================================================
# MYSQL CONNECTION
# ============================================================

def get_db_connection():
    return mysql.connector.connect(
        host=MYSQL_HOST,
        port=MYSQL_PORT,
        user=MYSQL_USER,
        password=MYSQL_PASSWORD,
        database=MYSQL_DATABASE,
        autocommit=False
    )


def test_database_connection():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT 1")
        cursor.fetchone()
        return True

    except Exception as error:
        print(
            "MYSQL CONNECTION ERROR:",
            str(error)
        )
        return False

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


# ============================================================
# DATABASE INITIALIZATION
# ============================================================
#
# This creates ONLY the signup/login table automatically.
#
# Existing potholes and detections tables are NOT replaced.
#
# users:
#   id
#   name
#   email
#   password_hash
#   created_at
#
# ============================================================

def initialize_database():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(255) NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY uq_users_email (email)
            )
            """
        )

        # --------------------------------------------------------
        # Compatibility migration:
        # Older versions of the project used display_name.
        # The canonical column is now name.
        # --------------------------------------------------------
        cursor.execute("SHOW COLUMNS FROM users")
        columns = {row[0] for row in cursor.fetchall()}

        if "id" not in columns and "user_id" in columns:
            cursor.execute(
                """
                ALTER TABLE users
                CHANGE COLUMN user_id id INT NOT NULL AUTO_INCREMENT
                """
            )
            print("Migrated users.user_id -> users.id.")

        if "password_hash" not in columns and "password" in columns:
            cursor.execute(
                """
                ALTER TABLE users
                CHANGE COLUMN password password_hash VARCHAR(255) NOT NULL
                """
            )
            print("Migrated users.password -> users.password_hash.")

        if "name" not in columns and "display_name" in columns:
            cursor.execute(
                """
                ALTER TABLE users
                CHANGE COLUMN display_name name VARCHAR(100) NOT NULL
                """
            )
            print("Migrated users.display_name -> users.name.")

        elif "name" in columns and "display_name" in columns:
            cursor.execute(
                """
                UPDATE users
                SET name = display_name
                WHERE (name IS NULL OR name = '')
                  AND display_name IS NOT NULL
                """
            )

        # Ensure email uniqueness exists even when using an older table.
        # Ignore the error if the unique key already exists.
        try:
            cursor.execute(
                """
                ALTER TABLE users
                ADD UNIQUE KEY uq_users_email (email)
                """
            )
        except mysql.connector.Error as error:
            # MySQL error 1061 = duplicate key name.
            if getattr(error, "errno", None) != 1061:
                raise

        # --------------------------------------------------------
        # Ensure potholes table exists
        # --------------------------------------------------------
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS potholes (
                id INT NOT NULL AUTO_INCREMENT,
                external_id VARCHAR(100) NOT NULL,
                latitude DECIMAL(10,8) NOT NULL,
                longitude DECIMAL(11,8) NOT NULL,
                accuracy DECIMAL(8,2) NULL,
                timestamp VARCHAR(100) NULL,
                severity VARCHAR(20) DEFAULT 'minor',
                confidence DECIMAL(5,4) DEFAULT 0.0000,
                reported VARCHAR(50) NULL,
                depth VARCHAR(100) NULL,
                street VARCHAR(255) NULL,
                source VARCHAR(255) NULL,
                image_url VARCHAR(500) NULL,
                detections_count INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                UNIQUE KEY uq_potholes_external_id (external_id)
            )
            """
        )

        cursor.execute("SHOW COLUMNS FROM potholes")
        pothole_cols = {row[0] for row in cursor.fetchall()}

        if "accuracy" not in pothole_cols:
            cursor.execute("ALTER TABLE potholes ADD COLUMN accuracy DECIMAL(8,2) NULL DEFAULT NULL AFTER longitude")

        if "timestamp" not in pothole_cols:
            cursor.execute("ALTER TABLE potholes ADD COLUMN timestamp VARCHAR(100) NULL DEFAULT NULL AFTER accuracy")

        # --------------------------------------------------------
        # Ensure detections table exists & has required columns
        # --------------------------------------------------------
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS detections (
                id INT NOT NULL AUTO_INCREMENT,
                pothole_id INT NULL,
                image_id INT NULL,
                object_type VARCHAR(100) DEFAULT 'pothole',
                confidence DECIMAL(5,4) DEFAULT 0.0000,
                confidence_score DECIMAL(5,4) DEFAULT 0.0000,
                severity VARCHAR(50) DEFAULT 'minor',
                area_ratio DECIMAL(7,6) DEFAULT 0.000000,
                bounding_box_x INT NULL,
                bounding_box_y INT NULL,
                bounding_box_width INT NULL,
                bounding_box_height INT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                PRIMARY KEY (id),
                KEY idx_detections_pothole_id (pothole_id)
            )
            """
        )

        cursor.execute("SHOW COLUMNS FROM detections")
        det_cols = {row[0] for row in cursor.fetchall()}

        if "id" not in det_cols and "detection_id" in det_cols:
            cursor.execute("ALTER TABLE detections CHANGE COLUMN detection_id id INT NOT NULL AUTO_INCREMENT")

        if "pothole_id" not in det_cols:
            cursor.execute("ALTER TABLE detections ADD COLUMN pothole_id INT NULL AFTER id")

        if "confidence" not in det_cols:
            cursor.execute("ALTER TABLE detections ADD COLUMN confidence DECIMAL(5,4) NULL DEFAULT 0.0000")

        if "severity" not in det_cols:
            cursor.execute("ALTER TABLE detections ADD COLUMN severity VARCHAR(50) NULL DEFAULT 'minor'")

        if "area_ratio" not in det_cols:
            cursor.execute("ALTER TABLE detections ADD COLUMN area_ratio DECIMAL(7,6) NULL DEFAULT 0.000000")

        if "created_at" not in det_cols:
            if "detected_at" in det_cols:
                cursor.execute("ALTER TABLE detections CHANGE COLUMN detected_at created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP")
            else:
                cursor.execute("ALTER TABLE detections ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP")

        try:
            cursor.execute("ALTER TABLE detections ADD CONSTRAINT fk_detections_pothole_id FOREIGN KEY (pothole_id) REFERENCES potholes(id) ON DELETE CASCADE")
        except mysql.connector.Error as fk_err:
            if getattr(fk_err, "errno", None) not in (1061, 1826):
                pass

        connection.commit()

        load_csv_potholes_into_mysql()

        print("MySQL database tables and columns are ready.")

    except Exception as error:
        if connection is not None:
            connection.rollback()

        print(
            "DATABASE INITIALIZATION ERROR:",
            str(error)
        )

    finally:
        if cursor is not None:
            cursor.close()

        if connection is not None:
            connection.close()


def load_csv_potholes_into_mysql():
    csv_file = BASE_DIR / "data" / "PotholeAI_2026-08-24_1746.csv"
    if not csv_file.exists():
        csv_file = BASE_DIR / "PotholeAI_2026-08-24_1746.csv"

    if not csv_file.exists():
        return

    connection = None
    cursor = None
    try:
        import csv
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("SHOW COLUMNS FROM potholes")
        p_cols = {row["Field"] for row in cursor.fetchall()}
        if "date" not in p_cols:
            cursor.execute("ALTER TABLE potholes ADD COLUMN date VARCHAR(50) NULL")
        if "time" not in p_cols:
            cursor.execute("ALTER TABLE potholes ADD COLUMN time VARCHAR(50) NULL")

        with open(csv_file, mode="r", encoding="utf-8") as f:
            reader = list(csv.DictReader(f))

        for idx, row in enumerate(reader):
            ext_id = f"PTH-CSV-{idx+1:03d}"
            try:
                lat = float(row.get("Latitude", 0))
                lng = float(row.get("Longitude", 0))
            except (ValueError, TypeError):
                continue

            conf_str = str(row.get("Confidence", "100%")).strip()
            try:
                conf_val = float(conf_str.replace("%", "")) / 100.0
            except ValueError:
                conf_val = 1.0

            if conf_val >= 0.90:
                sev = "severe"
            elif conf_val >= 0.75:
                sev = "moderate"
            else:
                sev = "minor"

            street = str(row.get("Address", "Mumbai Maharashtra")).strip()
            source = str(row.get("Source", "AI Detected")).strip()
            date_val = str(row.get("Date", "")).strip()
            time_val = str(row.get("Time", "")).strip()

            cursor.execute(
                """
                INSERT INTO potholes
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
                    date,
                    time,
                    detections_count
                )
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1)
                ON DUPLICATE KEY UPDATE
                    latitude = VALUES(latitude),
                    longitude = VALUES(longitude),
                    street = VALUES(street),
                    confidence = VALUES(confidence),
                    source = VALUES(source),
                    date = VALUES(date),
                    time = VALUES(time)
                """,
                (
                    ext_id,
                    lat,
                    lng,
                    sev,
                    conf_val,
                    "AI System",
                    "Not available",
                    street,
                    source,
                    date_val,
                    time_val,
                )
            )

        connection.commit()
        print(f"Loaded {len(reader)} CSV potholes into MySQL database.")
    except Exception as err:
        print("ERROR LOADING CSV POTHOLES INTO MYSQL:", str(err))
    finally:
        if cursor is not None:
            cursor.close()
        if connection is not None:
            connection.close()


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
        "created_at": (
            created_at.isoformat()
            if created_at is not None
            else None
        )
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
            "user": user_to_json(created_user)
        }), 201

    except mysql.connector.IntegrityError as error:
        if connection is not None:
            connection.rollback()

        print(
            "SIGNUP INTEGRITY ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": "An account with this email already exists."
        }), 409

    except mysql.connector.Error as error:
        if connection is not None:
            connection.rollback()

        print(
            "SIGNUP DATABASE ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": (
                "Database connection error. "
                "Please make sure MySQL is running and the "
                "INFRASCAN database credentials are correct."
            ),
            "details": str(error)
        }), 503

    except Exception as error:
        if connection is not None:
            connection.rollback()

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
            "user": user_to_json(user)
        })

    except mysql.connector.Error as error:
        print(
            "LOGIN DATABASE ERROR:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message": (
                "Database connection error. "
                "Please make sure MySQL is running and the "
                "INFRASCAN database credentials are correct."
            ),
            "details": str(error)
        }), 503

    except Exception as error:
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
    user_id = session.get(
        "user_id"
    )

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
        "created_at": (
            created_at.isoformat()
            if created_at is not None
            else None
        )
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
    try:
        base_url = request.host_url.rstrip("/")
    except Exception:
        base_url = "http://127.0.0.1:5000"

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


def calculate_health_score(
    distance_km,
    duration_minutes,
    pothole_risk,
    maximum_risk
):
    if maximum_risk <= 0:
        risk_component = 0.0

    else:
        risk_component = (
            pothole_risk
            /
            maximum_risk
        )

    risk_component = max(
        0.0,
        min(
            risk_component,
            1.0
        )
    )

    health_score = (
        100
        -
        (
            risk_component
            *
            100
        )
    )

    if distance_km > 20:
        health_score -= 5

    elif distance_km > 15:
        health_score -= 3

    elif distance_km > 10:
        health_score -= 1

    return max(
        0,
        min(
            round(
                health_score
            ),
            100
        )
    )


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
    route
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

    if pothole_count == 0:
        return (
            "No known potholes detected "
            "within the route safety corridor. "
            "This route has the lowest known "
            "pothole risk."
        )

    if severe > 0:
        return (
            f"{pothole_count} pothole(s) detected "
            f"near the route, including "
            f"{severe} severe pothole(s). "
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
        "detected near the route. "
        "Overall pothole risk is relatively low."
    )


def create_route_options(
    converted_routes
):
    if not converted_routes:
        return []

    maximum_risk = max(
        [
            route[
                "pothole_analysis"
            ][
                "risk_score"
            ]
            for route in converted_routes
        ]
        or
        [0]
    )

    for route in converted_routes:
        route["health_score"] = (
            calculate_health_score(
                route["distance_km"],
                route["duration_minutes"],
                route["pothole_analysis"]["risk_score"],
                maximum_risk
            )
        )

    fastest_index = min(
        range(
            len(converted_routes)
        ),
        key=lambda index:
            converted_routes[index][
                "duration_minutes"
            ]
    )

    risks = [
        route[
            "pothole_analysis"
        ][
            "risk_score"
        ]
        for route in converted_routes
    ]

    durations = [
        route[
            "duration_minutes"
        ]
        for route in converted_routes
    ]

    distances = [
        route[
            "distance_km"
        ]
        for route in converted_routes
    ]

    min_risk = min(risks)
    max_risk = max(risks)

    min_duration = min(durations)
    max_duration = max(durations)

    min_distance = min(distances)
    max_distance = max(distances)

    for route in converted_routes:
        normalized_risk = normalize_value(
            route[
                "pothole_analysis"
            ][
                "risk_score"
            ],
            min_risk,
            max_risk
        )

        normalized_time = normalize_value(
            route[
                "duration_minutes"
            ],
            min_duration,
            max_duration
        )

        normalized_distance = normalize_value(
            route[
                "distance_km"
            ],
            min_distance,
            max_distance
        )

        route["routing_score"] = (
            normalized_risk * 0.55
            +
            normalized_time * 0.25
            +
            normalized_distance * 0.20
        )

    recommended_index = min(
        range(
            len(converted_routes)
        ),
        key=lambda index:
            converted_routes[index][
                "routing_score"
            ]
    )

    safest_index = max(
        range(
            len(converted_routes)
        ),
        key=lambda index:
            converted_routes[index][
                "health_score"
            ]
    )

    route_options = []

    for index, route in enumerate(
        converted_routes
    ):
        if index == recommended_index:
            status = "recommended"
            name = "Safest Route"

        elif index == fastest_index:
            status = "alternate"
            name = "Fastest Route"

        else:
            status = "avoid"
            name = "Avoid — High Risk"

        pothole_analysis = route[
            "pothole_analysis"
        ]

        route_options.append({
            "id":
                f"R{index + 1}",

            "name":
                name,

            "distance":
                f"{route['distance_km']:.1f} km",

            "time":
                f"{route['duration_minutes']} min",

            "potholes":
                pothole_analysis["count"],

            "healthScore":
                route["health_score"],

            "status":
                status,

            "path":
                route["path"],

            "color":
                ROUTE_COLORS[
                    index
                    %
                    len(ROUTE_COLORS)
                ],

            "description":
                build_route_description(
                    route
                ),

            "severityBreakdown": {
                "minor":
                    pothole_analysis[
                        "minor"
                    ],

                "moderate":
                    pothole_analysis[
                        "moderate"
                    ],

                "severe":
                    pothole_analysis[
                        "severe"
                    ]
            },

            "riskScore":
                pothole_analysis[
                    "risk_score"
                ],

            "routingScore":
                round(
                    route[
                        "routing_score"
                    ],
                    4
                ),

            "potholeDetails":
                pothole_analysis[
                    "potholes"
                ]
        })

    status_order = {
        "recommended": 0,
        "alternate": 1,
        "avoid": 2
    }

    route_options.sort(
        key=lambda route:
            status_order.get(
                route["status"],
                99
            )
    )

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
    database_status = (
        test_database_connection()
    )

    return jsonify({
        "success":
            database_status,

        "status":
            (
                "success"
                if database_status
                else
                "database_error"
            ),

        "message":
            "INFRASCAN YOLO backend is running.",

        "database": {
            "host":
                MYSQL_HOST,

            "database":
                MYSQL_DATABASE,

            "connected":
                database_status
        },

        "services": {
            "authentication":
                "MySQL users table",

            "routing":
                "OSRM",

            "geocoding":
                "Nominatim",

            "pothole_database":
                "MySQL",

            "pothole_dataset":
                GLOBAL_POTHOLES_FILE.name
        }
    })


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

        prepare_image_for_inference(
            input_path,
            inference_path
        )

        prediction = predict_image(
            inference_path,
            output_path
        )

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

            "detections":
                prediction.get(
                    "detections",
                    []
                )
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
        # DUPLICATE CHECK
        # ----------------------------------------------------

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
                ABS(latitude - %s) < 0.00001
                AND
                ABS(longitude - %s) < 0.00001
            LIMIT 20
            """,
            (
                latitude,
                longitude
            )
        )

        existing_rows = cursor.fetchall()

        for existing in existing_rows:
            same_image = (
                image_url
                and
                existing.get(
                    "image_url"
                )
                ==
                image_url
            )

            if image_url:
                is_duplicate = same_image
            else:
                is_duplicate = True

            if is_duplicate:
                connection.rollback()

                existing_pothole = (
                    mysql_row_to_pothole(
                        existing
                    )
                )

                return jsonify({
                    "success": True,
                    "duplicate": True,
                    "message":
                        "Pothole already exists on the map.",
                    "pothole":
                        existing_pothole
                })

        # ----------------------------------------------------
        # INSERT POTHOLE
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
                %s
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
                image_url,
                1
            )
        )

        pothole_database_id = (
            cursor.lastrowid
        )

        # ----------------------------------------------------
        # INSERT DETECTION
        # ----------------------------------------------------

        cursor.execute(
            """
            INSERT INTO detections
            (
                pothole_id,
                confidence,
                severity,
                area_ratio
            )
            VALUES
            (
                %s,
                %s,
                %s,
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
                )
            )
        )

        connection.commit()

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
                "Pothole added to MySQL database.",
            "pothole":
                created_pothole
        })

    except mysql.connector.Error as error:
        if connection is not None:
            connection.rollback()

        print(
            "MYSQL ERROR ADDING POTHOLE:",
            str(error)
        )

        return jsonify({
            "success": False,
            "message":
                f"MySQL error: {str(error)}"
        }), 500

    except Exception as error:
        if connection is not None:
            connection.rollback()

        print(
            "ERROR ADDING POTHOLE:",
            str(error)
        )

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
                ] = detection[
                    "created_at"
                ].isoformat()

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

            "mysql": {
                "host":
                    MYSQL_HOST,

                "database":
                    MYSQL_DATABASE,

                "connected":
                    test_database_connection()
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
                ] = detection[
                    "created_at"
                ].isoformat()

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
                ] = user[
                    "created_at"
                ].isoformat()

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
# START SERVER
# ============================================================

if __name__ == "__main__":

    print()
    print("=" * 80)
    print(
        "INFRASCAN BACKEND SERVER"
    )
    print("=" * 80)

    print()
    print(
        "Server:"
    )
    print(
        "http://127.0.0.1:5000"
    )

    print()
    print(
        "MySQL database:"
    )
    print(
        f"{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}"
    )

    print()
    print(
        "Initializing database..."
    )

    initialize_database()

    print()
    print(
        "Database connected:",
        test_database_connection()
    )

    print()
    print(
        "Authentication endpoints:"
    )
    print(
        "POST    /signup"
    )
    print(
        "POST    /login"
    )
    print(
        "GET     /me"
    )
    print(
        "POST    /logout"
    )

    print()
    print(
        "INFRASCAN endpoints:"
    )
    print(
        "GET     /"
    )
    print(
        "POST    /detect"
    )
    print(
        "GET     /result/<filename>"
    )
    print(
        "GET     /upload/<filename>"
    )
    print(
        "POST    /add-pothole"
    )
    print(
        "GET     /potholes"
    )
    print(
        "GET     /potholes/<external_id>"
    )
    print(
        "DELETE  /potholes/clear"
    )
    print(
        "GET     /global-potholes"
    )
    print(
        "GET     /debug-potholes"
    )
    print(
        "GET     /debug-detections"
    )
    print(
        "GET     /debug-users"
    )
    print(
        "POST    /suggest-routes"
    )

    print()
    print(
        "Indian pothole dataset:"
    )
    print(
        GLOBAL_POTHOLES_FILE
    )

    print(
        "File exists:",
        GLOBAL_POTHOLES_FILE.exists()
    )

    print()
    print(
        "Routing:"
    )
    print(
        "OSRM + INFRASCAN pothole-aware routing"
    )

    print()
    print(
        "Geocoding:"
    )
    print(
        "Nominatim / OpenStreetMap"
    )

    print()

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=True
    )