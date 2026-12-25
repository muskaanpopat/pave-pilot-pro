# 🛣️ INFRASCAN (Pave-Pilot-Pro)

> **AI-Powered Road Hazard Detection & Pothole-Aware Safe Navigation System**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%7C%20Vite%20%7C%20Tailwind-blue)](https://reactjs.org/)
[![Python](https://img.shields.io/badge/Backend-Flask%20%7C%20PyTorch%20%7C%20YOLOv8-green)](https://flask.palletsprojects.com/)
[![Mobile](https://img.shields.io/badge/Mobile-Android%20%7C%20Capacitor-orange)](https://capacitorjs.com/)

---

## 📌 Table of Contents

- [Overview](#-overview)
- [Problem Statement](#-problem-statement)
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Technology Stack](#-technology-stack)
- [ML/AI Components](#-mlai-components)
- [Dataset Information](#-dataset-information)
- [Backend Details & API Reference](#-backend-details--api-reference)
- [Frontend Details](#-frontend-details)
- [Database Schema](#-database-schema)
- [Installation & Setup Instructions](#-installation--setup-instructions)
- [Environment Variables](#-environment-variables)
- [How to Run the Project](#-how-to-run-the-project)
- [ML Model Training & Inference](#-ml-model-training--inference)
- [Android / Mobile Setup](#-android--mobile-setup)
- [Project Workflow](#-project-workflow)
- [Future Scope](#-future-scope)
- [Contributors](#-contributors)

---

## 🌟 Overview

**INFRASCAN (Pave-Pilot-Pro)** is an end-to-end intelligent road infrastructure management and navigation system. By uniting real-time **Computer Vision (YOLOv8)**, **Geospatial Route Analysis (OSRM)**, **OpenStreetMap Nominatim Geocoding**, and interactive mapping interfaces, INFRASCAN enables drivers and municipal authorities to identify road hazards, quantify pothole severity, visualize spatial hazard density, and compute safe driving routes that actively avoid damaged road segments.

---

## 🎯 Problem Statement

Conventional GPS navigation platforms (such as Google Maps or Waze) prioritize travel time and physical distance without factoring in **road surface quality**. Drivers are frequently routed through heavily damaged, pothole-infested roads, leading to:
- Vehicle suspension damage and costly repairs.
- Increased accident risks and sudden lane swerves.
- Lack of centralized, verified visual hazard data for municipal road repair departments.

**INFRASCAN** solves this problem by creating a **hazard-aware routing engine** that overlays computer-vision detection metrics onto routing graphs, empowering users to choose safer alternative paths.

---

## 🔥 Key Features

- **📷 AI Pothole Detection & Visual Bounding**: Upload road images or capture photos via mobile camera to detect potholes instantly using a custom-trained **YOLOv8** model.
- **📊 Automatic Severity Grading**: Calculates pothole surface area relative to the image frame, assigning visual severity grades:
  - 🟢 **Minor**: Area ratio $< 3\%$
  - 🟡 **Moderate**: $3\% \le \text{Area ratio} < 10\%$
  - 🔴 **Severe**: Area ratio $\ge 10\%$
- **📍 Interactive Spatial Pothole Map**: Real-time Leaflet map displaying reported road hazards with color-coded severity markers, confidence scores, address details, and image previews.
- **🗺️ Pothole-Aware Safe Navigation**: Multi-route generator evaluating route options via OSRM. Calculates a weighted **Route Risk Score** based on hazard proximity ($40\text{m}$ corridor) and directs drivers away from severe road damage.
- **📈 Road Health & Analytics Dashboard**: Summary metrics displaying total detected potholes, severity breakdown, recent detection feeds, and spatial distribution stats.
- **🔐 User Authentication**: Secure login and sign-up with password hashing (`Werkzeug`), session management, and Supabase integration.
- **📱 Native Mobile Integration**: Android app capability built with Capacitor for mobile camera capture and GPS geolocation.

---

## 📐 System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer"]
        A["React Frontend (Vite + TS)"]
        B["Android App (Capacitor)"]
    end

    subgraph Backend ["Flask Backend Server (Port 5000)"]
        C["Flask REST API (app.py)"]
        D["YOLO Inference Engine (predict.py)"]
        E["OSRM Route Analyzer"]
        F["Nominatim Geocoder"]
    end

    subgraph Storage ["Data & Model Storage"]
        G[("MySQL Database (infrascan)")]
        H["YOLOv8 Model Weights (best.pt)"]
        I["Pre-mapped Dataset (india_potholes.json)"]
    end

    A <-->|HTTP REST / JSON| C
    B <-->|Native Plugins| A
    C <-->|Predict Request| D
    D <-->|Loads Weights| H
    C <-->|Route Query| E
    C <-->|Address Query| F
    C <-->|CRUD & Auth| G
    C <-->|Global Potholes| I
```

---

## 🛠️ Technology Stack

| Domain | Technologies |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Radix UI / Shadcn, Lucide Icons, Sonner |
| **Mapping & Geospatial** | Leaflet, React-Leaflet, OpenStreetMap Nominatim, OSRM (Open Source Routing Machine), Google Maps API |
| **Backend Framework** | Python 3.10+, Flask, Flask-CORS, Werkzeug Security, requests, python-dotenv |
| **Machine Learning / AI** | PyTorch, Ultralytics YOLOv8, OpenCV (`opencv-python`), Pillow, NumPy |
| **Database** | MySQL (via `mysql-connector-python`), Supabase Client |
| **Mobile Integration** | Capacitor CLI, `@capacitor/android`, `@capacitor/camera`, `@capacitor/geolocation` |
| **Testing & Tooling** | Vitest, ESLint, TypeScript Compiler |

---

## 🧠 ML/AI Components

- **Model Architecture**: Ultralytics YOLOv8 (Custom Pothole Detection model).
- **Model Weights Location**: `backend/models/best.pt`
- **Inference Image Preprocessing**: Automatic RGB conversion and Lanczos downscaling (max dimension $1600\text{px}$) for optimized memory usage.
- **Bounding Box & Severity Annotation**:
  - `predict.py` runs bounding box detection at confidence threshold $0.25$ and IoU threshold $0.50$.
  - Draws color-coded bounding boxes on the output image (Green for Minor, Yellow/Orange for Moderate, Red for Severe).
- **Severity Scoring Equation**:
  $$\text{Area Ratio} = \frac{\text{Bounding Box Width} \times \text{Bounding Box Height}}{\text{Image Width} \times \text{Image Height}}$$

---

## 📊 Dataset Information

INFRASCAN includes a pre-indexed Indian and Global Road Pothole dataset (`backend/india_potholes.json`) containing over 200 verified hazard points across major Indian road corridors:
- **Spatial Coverage**: Mumbai Metropolitan Region (MMR), Western Express Highway, Eastern Express Highway, Dadar, Bandra, Thane, and major urban connectors.
- **Attributes**: Latitude, Longitude, Severity Level, Confidence Score, Street Name, Detection Timestamp, and Reference Image Metadata.

---

## 📡 Backend Details & API Reference

The Flask backend exposes RESTful endpoints on `http://127.0.0.1:5000`.

### 🔑 Authentication Endpoints
- `POST /signup` - Register a new user (`name`, `email`, `password`).
- `POST /login` - Authenticate user credentials.
- `GET /me` - Fetch currently logged-in user profile.
- `POST /logout` - Clear active user session.

### 🚗 Core Pothole & Detection Endpoints
- `GET /` - Health check & server status.
- `POST /detect` - Upload image (`multipart/form-data`), run YOLOv8 detection, save result image, and optionally save pothole record with location.
- `GET /result/<filename>` - Serve processed image with bounding boxes.
- `GET /upload/<filename>` - Serve original uploaded image.
- `POST /add-pothole` - Create a new pothole record manually or via detection.
- `GET /potholes` - Fetch all user-reported potholes from MySQL.
- `GET /potholes/<external_id>` - Retrieve detailed pothole metadata and historical detection records.
- `DELETE /potholes/clear` - Clear user-reported potholes from MySQL database.
- `GET /global-potholes` - Retrieve pre-mapped Indian/global dataset potholes.

### 🗺️ Navigation & Route Endpoints
- `POST /suggest-routes` - Request pothole-aware route suggestions between origin and destination.
  - **Body**: `{ "origin": "Dadar Station", "destination": "Bandra Kurla Complex" }`
  - **Returns**: Alternative routes with distance (km), duration (mins), pothole hazard count, and Risk Score.

---

## 💻 Frontend Details

The frontend is built as a single-page application (SPA) using React 18, TypeScript, and Vite.

### Core Pages & Components
- **Dashboard (`src/pages/Dashboard.tsx`)**: High-level system overview, feature cards, and quick actions.
- **Pothole Detection (`src/pages/Detect.tsx`)**: Drag-and-drop image upload, camera capture interface, severity breakdown, and location assignment.
- **Pothole Map (`src/pages/PotholeMap.tsx`)**: Interactive Leaflet map displaying real-time hazard markers, severity filters, custom map controls, and popup inspection.
- **Route Suggestion (`src/pages/Routes.tsx`)**: Origin/Destination input, OSRM route calculation, hazard corridor analysis, and side-by-side route comparison cards.
- **Analytics (`src/pages/Analytics.tsx`)**: Charts and statistics detailing road quality trends.
- **Authentication (`src/pages/Auth.tsx`)**: Tabbed Login and Sign Up forms with client-side validation.

---

## 🗄️ Database Schema

The system uses a MySQL relational database (`infrascan`). The schema definition is available in `backend/infrascan.sql`.

```sql
CREATE DATABASE IF NOT EXISTS infrascan;
USE infrascan;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS potholes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    external_id VARCHAR(100) NOT NULL UNIQUE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    severity ENUM('minor', 'moderate', 'severe') DEFAULT 'minor',
    confidence DECIMAL(5, 4) DEFAULT 0.0000,
    reported INT DEFAULT 1,
    depth VARCHAR(50) DEFAULT 'Unknown',
    street VARCHAR(255) DEFAULT 'Unknown Street',
    source VARCHAR(100) DEFAULT 'User Report',
    image_url TEXT,
    detections_count INT DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS detections (
    id INT AUTO_INCREMENT PRIMARY KEY,
    pothole_id INT NOT NULL,
    confidence DECIMAL(5, 4) DEFAULT 0.0000,
    severity ENUM('minor', 'moderate', 'severe') DEFAULT 'minor',
    area_ratio DECIMAL(7, 6) DEFAULT 0.000000,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (pothole_id) REFERENCES potholes(id) ON DELETE CASCADE
);
```

---

## ⚙️ Installation & Setup Instructions

### Prerequisites
- **Node.js**: `v18.0.0` or higher
- **Python**: `3.10` or higher
- **MySQL Server**: `8.0` or higher
- **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/muskaanpopat/pave-pilot-pro.git
cd pave-pilot-pro
```

### 2. Frontend Setup
```bash
# Install Node dependencies
npm install
```

### 3. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create a Python virtual environment
python -m venv venv

# Activate the virtual environment
# Windows:
.\venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install required Python packages
pip install -r requirements.txt
```

### 4. Database Setup
1. Start your local MySQL server.
2. Import the schema file `backend/infrascan.sql` into MySQL:
   ```bash
   mysql -u root -p < backend/infrascan.sql
   ```

---

## 🔑 Environment Variables

### Root Environment File (`.env`)
Create a `.env` file in the root directory by copying `.env.example`:
```bash
cp .env.example .env
```
Key variables:
```env
VITE_GOOGLE_MAPS_API_KEY="YOUR_GOOGLE_MAPS_API_KEY"
VITE_HERE_TRAFFIC_API_KEY="YOUR_HERE_TRAFFIC_API_KEY"
VITE_INFRASCAN_BACKEND_URL="http://127.0.0.1:5000"
VITE_SUPABASE_PROJECT_ID="YOUR_SUPABASE_PROJECT_ID"
VITE_SUPABASE_PUBLISHABLE_KEY="YOUR_SUPABASE_KEY"
VITE_SUPABASE_URL="YOUR_SUPABASE_URL"
```

### Backend Environment File (`backend/.env`)
Create a `backend/.env` file:
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=YOUR_MYSQL_PASSWORD
MYSQL_DATABASE=infrascan
FLASK_SECRET_KEY=your-custom-secret-key
```

---

## 🚀 How to Run the Project

The application requires both the **Flask Backend** and **Vite Frontend** to be running concurrently.

### Step 1: Start the Flask Backend
```bash
# Terminal 1
cd backend
# Activate venv if not activated
.\venv\Scripts\activate  # Windows
# Run the Flask app
python app.py
```
*Backend will start on `http://127.0.0.1:5000`*

### Step 2: Start the React Frontend
```bash
# Terminal 2 (from project root)
npm run dev
```
*Frontend will start on `http://localhost:5173`*

---

## 🤖 ML Model Training & Inference

### Running Inference Manually
You can test the trained model directly using Python:
```python
from backend.predict import predict_image

input_image = "path/to/road_image.jpg"
output_image = "path/to/output_detected.jpg"

result_path = predict_image(input_image, output_image)
print(f"Annotated image saved to: {result_path}")
```

### Retraining the YOLOv8 Model
To retrain the model with additional datasets:
```bash
yolo task=detect mode=train model=yolov8s.pt data=backend/pothole.yaml epochs=50 imgsz=512 device=0
```
After training, copy the resulting `best.pt` file into `backend/models/best.pt`.

---

## 📱 Android / Mobile Setup

INFRASCAN includes Capacitor configuration for building native Android applications.

```bash
# 1. Build the production React web asset bundle
npm run build

# 2. Sync web assets and plugins to the native Android project
npx cap sync android

# 3. Open the Android project in Android Studio
npx cap open android
```
From Android Studio, connect a device or emulator and select **Run App**.

---

## 🔄 Project Workflow

```mermaid
sequenceDiagram
    autonumber
    actor Driver
    participant App as React Frontend
    participant API as Flask Backend
    participant YOLO as YOLOv8 Model
    participant DB as MySQL DB
    participant OSRM as OSRM Engine

    Driver->>App: Upload Road Image
    App->>API: POST /detect (image binary)
    API->>YOLO: Run Bounding Box & Severity Inference
    YOLO-->>API: Detections (coordinates, confidence, area ratio)
    API->>DB: Save Pothole & Detections Record
    API-->>App: Annotated Image URL & Severity Telemetry
    App-->>Driver: Display Detected Potholes & Severity

    Driver->>App: Request Route (Origin -> Destination)
    App->>API: POST /suggest-routes
    API->>OSRM: Query Alternative Routes
    OSRM-->>API: Route Geometry & Waypoints
    API->>API: Cross-reference Route Geometry with Potholes (40m Corridor)
    API-->>App: Sorted Routes with Pothole Counts & Risk Scores
    App-->>Driver: Render Safe Route on Interactive Map
```

---

## 🚀 Cloud Production Deployment

INFRASCAN is configured for **$0/month** production hosting with zero paid subscriptions:
- **Frontend (React + Vite SPA):** [Vercel](https://vercel.com) Hobby Free Tier (`vercel.json`)
- **Backend + YOLOv8 AI Model (ONNX Runtime):** [Render](https://render.com) Free Web Service (`Dockerfile` + `render.yaml`, 512 MB RAM, `best.onnx`)
- **Persistent Database & Image Fallback:** [Supabase](https://supabase.com) PostgreSQL (`DATABASE_URL`, `backend/db_adapter.py`), with local MySQL and SQLite compatibility (`best.pt` preserved for local dev/training)

### 1. Deploy Backend to Render (Free Docker Web Service)
1. In Render, choose **New → Web Service** (or **Blueprint**) and connect `muskaanpopat/pave-pilot-pro` on branch `deploy-production`.
2. Select **Runtime: Docker**, **Instance Type: Free (512 MB RAM)**.
3. Configure Environment Variables:
   - `FLASK_ENV=production`
   - `ORT_INTRA_THREADS=1`
   - `FLASK_SECRET_KEY=<random-64-char-secret>`
   - `DATABASE_URL=<your-supabase-postgresql-pooler-uri>`
   - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
4. Verify `GET https://<your-render-service>.onrender.com/health` returns `{"status": "ok", "model_loaded": true, "model_engine": "onnxruntime"}`.

### 2. Deploy Frontend to Vercel
1. Import `muskaanpopat/pave-pilot-pro` (`deploy-production` branch) in Vercel (framework preset: **Vite**, `vercel.json` handles SPA routing).
2. Set Environment Variables in Vercel:
   - `VITE_API_URL=https://<your-render-service>.onrender.com`
   - `VITE_INFRASCAN_BACKEND_URL=https://<your-render-service>.onrender.com`
3. Deploy and test the live HTTPS site across desktop and mobile.

---

## 🔮 Future Scope

- 📹 **Real-Time Dashcam Video Stream Processing**: Continuous frame-by-frame detection for fleet vehicles and city buses.
- 📶 **IoT Vibration & Accelerometer Sensor Fusion**: Combining visual image detection with smartphone/vehicle accelerometer data to measure physical pothole depth.
- 🏛️ **Automated Municipal Complaint Filing**: Automatic integration with civic APIs (e.g., MCGM / BMC civic portals) for one-click repair ticket creation.
- 🗺️ **Offline Map Vector Caching**: Offline routing capabilities for low-connectivity regions.

---

## 🤝 Contributors

- **Muskaan Popat** ([@muskaanpopat](https://github.com/muskaanpopat)) - *Project Creator & Lead Developer*
- **INFRASCAN Engineering Team**

---

<p center="align">
  <i>Developed with ❤️ for safer roads and smarter navigation.</i>
</p>
