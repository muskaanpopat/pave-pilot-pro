"""
Unified database adapter for INFRASCAN.

Supports:
1. PostgreSQL via DATABASE_URL (recommended for cloud production, e.g. Supabase / Neon)
2. MySQL via MYSQL_HOST / MYSQL_* (local development compatibility)
3. SQLite via SQLITE_PATH or DATA_DIR/infrascan.db (zero-config persistent fallback)
"""

import csv
import os
import re
import sqlite3
from pathlib import Path

try:
    import mysql.connector
except ImportError:
    mysql = None  # type: ignore

try:
    import psycopg2
    import psycopg2.extras
except ImportError:
    psycopg2 = None  # type: ignore


BASE_DIR = Path(__file__).resolve().parent


def _resolve_sqlite_path() -> Path:
    explicit = os.getenv("SQLITE_PATH", "").strip()
    if explicit:
        return Path(explicit)
    data_dir = os.getenv("DATA_DIR", "").strip()
    if data_dir:
        return Path(data_dir) / "infrascan.db"
    return BASE_DIR / "data" / "infrascan.db"


def get_database_url() -> str:
    return (
        os.getenv("DATABASE_URL", "").strip()
        or os.getenv("POSTGRES_URL", "").strip()
        or os.getenv("SUPABASE_DB_URL", "").strip()
    )


def _mysql_configured() -> bool:
    host = os.getenv("MYSQL_HOST", "").strip()
    if not host:
        return False
    if os.getenv("DB_BACKEND", "").strip().lower() == "mysql":
        return True
    # Only try localhost MySQL automatically if a password/user was explicitly set in .env
    # and we can actually connect quickly; otherwise fall back cleanly to SQLite.
    return True


def _detect_backend() -> str:
    forced = os.getenv("DB_BACKEND", "").strip().lower()
    if forced in ("postgres", "postgresql"):
        return "postgres"
    if forced == "sqlite":
        return "sqlite"
    if forced == "mysql":
        return "mysql"

    if get_database_url():
        return "postgres"

    if _mysql_configured() and mysql is not None:
        try:
            conn = mysql.connector.connect(
                host=os.getenv("MYSQL_HOST", "localhost"),
                port=int(os.getenv("MYSQL_PORT", "3306")),
                user=os.getenv("MYSQL_USER", "root"),
                password=os.getenv("MYSQL_PASSWORD", ""),
                database=os.getenv("MYSQL_DATABASE", "infrascan"),
                connection_timeout=2,
            )
            conn.close()
            return "mysql"
        except Exception:
            pass

    return "sqlite"


_ACTIVE_BACKEND: str | None = None


def get_db_backend() -> str:
    global _ACTIVE_BACKEND
    if _ACTIVE_BACKEND is None:
        _ACTIVE_BACKEND = _detect_backend()
    return _ACTIVE_BACKEND


def reset_db_backend_cache() -> None:
    global _ACTIVE_BACKEND
    _ACTIVE_BACKEND = None


def is_integrity_error(err: Exception) -> bool:
    if isinstance(err, sqlite3.IntegrityError):
        return True
    if mysql is not None and isinstance(err, mysql.connector.IntegrityError):
        return True
    if psycopg2 is not None and isinstance(err, psycopg2.IntegrityError):
        return True
    return False


def is_db_error(err: Exception) -> bool:
    if isinstance(err, sqlite3.Error):
        return True
    if mysql is not None and isinstance(err, mysql.connector.Error):
        return True
    if psycopg2 is not None and isinstance(err, psycopg2.Error):
        return True
    return False


class UnifiedCursor:
    """Wraps sqlite3 / psycopg2 / mysql cursors with consistent %s params and dict rows."""

    def __init__(self, raw_cursor, backend: str, dictionary: bool = False):
        self._cursor = raw_cursor
        self._backend = backend
        self._dictionary = dictionary
        self.lastrowid = None
        self.rowcount = 0

    def execute(self, sql: str, params=None):
        query = sql
        if self._backend == "sqlite":
            query = query.replace("%s", "?")
            # Translate MySQL CURRENT_TIMESTAMP update/functions if needed
            query = re.sub(r"\bDATE\(([^)]+)\)", r"date(\1)", query)
        elif self._backend == "postgres":
            # Translate MySQL DATE(col) -> (col)::date
            query = re.sub(r"\bDATE\(([^)]+)\)", r"(\1)::date", query)
            stripped = query.lstrip().upper()
            if (
                stripped.startswith("INSERT INTO ")
                and "RETURNING " not in stripped
                and "ON CONFLICT" not in stripped
            ):
                # Tables with auto-increment id
                if any(
                    tbl in stripped
                    for tbl in (
                        "INSERT INTO USERS",
                        "INSERT INTO POTHOLES",
                        "INSERT INTO DETECTIONS",
                        "INSERT INTO ROAD_DAMAGE",
                    )
                ):
                    query = query.rstrip().rstrip(";") + " RETURNING id"

        if params is None:
            self._cursor.execute(query)
        else:
            self._cursor.execute(query, params)

        self.rowcount = getattr(self._cursor, "rowcount", 0)

        if self._backend == "postgres":
            stripped = query.lstrip().upper()
            if "RETURNING ID" in stripped:
                row = self._cursor.fetchone()
                if row is not None:
                    self.lastrowid = row["id"] if isinstance(row, dict) else row[0]
        else:
            self.lastrowid = getattr(self._cursor, "lastrowid", None)

        return self

    def fetchone(self):
        row = self._cursor.fetchone()
        if row is None:
            return None
        if self._backend == "sqlite" and self._dictionary and isinstance(row, sqlite3.Row):
            return dict(row)
        if self._dictionary and hasattr(row, "items"):
            return dict(row)
        return row

    def fetchall(self):
        rows = self._cursor.fetchall()
        if not rows:
            return []
        if self._backend == "sqlite" and self._dictionary:
            return [dict(r) if isinstance(r, sqlite3.Row) else r for r in rows]
        if self._dictionary:
            return [dict(r) if hasattr(r, "items") else r for r in rows]
        return list(rows)

    def close(self):
        self._cursor.close()


class UnifiedConnection:
    """Wraps sqlite3 / psycopg2 / mysql connections."""

    def __init__(self, raw_conn, backend: str):
        self._conn = raw_conn
        self._backend = backend

    def cursor(self, dictionary: bool = False):
        if self._backend == "mysql":
            return UnifiedCursor(
                self._conn.cursor(dictionary=dictionary), "mysql", dictionary=dictionary
            )
        if self._backend == "postgres":
            factory = psycopg2.extras.RealDictCursor if dictionary else None
            return UnifiedCursor(
                self._conn.cursor(cursor_factory=factory), "postgres", dictionary=dictionary
            )
        return UnifiedCursor(self._conn.cursor(), "sqlite", dictionary=dictionary)

    def commit(self):
        self._conn.commit()

    def rollback(self):
        self._conn.rollback()

    def close(self):
        self._conn.close()


def get_db_connection() -> UnifiedConnection:
    backend = get_db_backend()
    if backend == "postgres":
        if psycopg2 is None:
            raise RuntimeError("psycopg2-binary is required for PostgreSQL connections.")
        db_url = get_database_url()
        # Ensure SSL for managed cloud Postgres unless explicitly disabled
        if "sslmode=" not in db_url and "localhost" not in db_url and "127.0.0.1" not in db_url:
            sep = "&" if "?" in db_url else "?"
            db_url = f"{db_url}{sep}sslmode=require"
        conn = psycopg2.connect(db_url, connect_timeout=10)
        conn.autocommit = False
        return UnifiedConnection(conn, "postgres")

    if backend == "mysql":
        if mysql is None:
            raise RuntimeError("mysql-connector-python is required for MySQL connections.")
        conn = mysql.connector.connect(
            host=os.getenv("MYSQL_HOST", "localhost"),
            port=int(os.getenv("MYSQL_PORT", "3306")),
            user=os.getenv("MYSQL_USER", "root"),
            password=os.getenv("MYSQL_PASSWORD", ""),
            database=os.getenv("MYSQL_DATABASE", "infrascan"),
            autocommit=False,
            connection_timeout=10,
        )
        return UnifiedConnection(conn, "mysql")

    sqlite_path = _resolve_sqlite_path()
    sqlite_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(sqlite_path), timeout=15, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA journal_mode = WAL")
    return UnifiedConnection(conn, "sqlite")


def test_database_connection() -> bool:
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT 1")
        cur.fetchone()
        return True
    except Exception as error:
        print("DATABASE CONNECTION ERROR:", str(error))
        return False
    finally:
        if cur is not None:
            cur.close()
        if conn is not None:
            conn.close()


def get_database_info() -> dict:
    backend = get_db_backend()
    if backend == "postgres":
        return {"backend": "postgresql", "host": "managed-postgres", "database": "postgres"}
    if backend == "mysql":
        return {
            "backend": "mysql",
            "host": os.getenv("MYSQL_HOST", "localhost"),
            "database": os.getenv("MYSQL_DATABASE", "infrascan"),
        }
    return {
        "backend": "sqlite",
        "host": "local-file",
        "database": str(_resolve_sqlite_path().name),
    }


def initialize_schema_and_seed(base_dir: Path) -> None:
    backend = get_db_backend()
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor()

        if backend == "postgres":
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id BIGSERIAL PRIMARY KEY,
                    name VARCHAR(100) NOT NULL,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    password_hash VARCHAR(255) NOT NULL,
                    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS potholes (
                    id BIGSERIAL PRIMARY KEY,
                    external_id VARCHAR(100) NOT NULL UNIQUE,
                    latitude DOUBLE PRECISION NOT NULL,
                    longitude DOUBLE PRECISION NOT NULL,
                    accuracy DOUBLE PRECISION NULL,
                    timestamp VARCHAR(100) NULL,
                    severity VARCHAR(20) DEFAULT 'minor',
                    confidence DOUBLE PRECISION DEFAULT 0.0,
                    reported VARCHAR(50) NULL,
                    depth VARCHAR(100) NULL,
                    street VARCHAR(255) NULL,
                    source VARCHAR(255) NULL,
                    date VARCHAR(50) NULL,
                    time VARCHAR(50) NULL,
                    image_url VARCHAR(500) NULL,
                    detections_count INTEGER DEFAULT 1,
                    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS detections (
                    id BIGSERIAL PRIMARY KEY,
                    pothole_id BIGINT NULL REFERENCES potholes(id) ON DELETE CASCADE,
                    image_id BIGINT NULL,
                    object_type VARCHAR(100) DEFAULT 'pothole',
                    confidence DOUBLE PRECISION DEFAULT 0.0,
                    confidence_score DOUBLE PRECISION DEFAULT 0.0,
                    severity VARCHAR(50) DEFAULT 'minor',
                    area_ratio DOUBLE PRECISION DEFAULT 0.0,
                    bounding_box_x INTEGER NULL,
                    bounding_box_y INTEGER NULL,
                    bounding_box_width INTEGER NULL,
                    bounding_box_height INTEGER NULL,
                    source VARCHAR(100) DEFAULT 'AI',
                    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS road_damage (
                    id BIGSERIAL PRIMARY KEY,
                    damage_type VARCHAR(100) NOT NULL,
                    confidence DOUBLE PRECISION DEFAULT 0.0,
                    latitude DOUBLE PRECISION NOT NULL,
                    longitude DOUBLE PRECISION NOT NULL,
                    severity VARCHAR(50) DEFAULT 'minor',
                    street VARCHAR(255) NULL,
                    source VARCHAR(100) DEFAULT 'AI',
                    image_url VARCHAR(500) NULL,
                    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS stored_images (
                    filename VARCHAR(255) PRIMARY KEY,
                    content_type VARCHAR(100) NOT NULL DEFAULT 'image/jpeg',
                    data BYTEA NOT NULL,
                    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
        elif backend == "sqlite":
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    email TEXT NOT NULL UNIQUE,
                    password_hash TEXT NOT NULL,
                    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS potholes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    external_id TEXT NOT NULL UNIQUE,
                    latitude REAL NOT NULL,
                    longitude REAL NOT NULL,
                    accuracy REAL NULL,
                    timestamp TEXT NULL,
                    severity TEXT DEFAULT 'minor',
                    confidence REAL DEFAULT 0.0,
                    reported TEXT NULL,
                    depth TEXT NULL,
                    street TEXT NULL,
                    source TEXT NULL,
                    date TEXT NULL,
                    time TEXT NULL,
                    image_url TEXT NULL,
                    detections_count INTEGER DEFAULT 1,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS detections (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    pothole_id INTEGER NULL REFERENCES potholes(id) ON DELETE CASCADE,
                    image_id INTEGER NULL,
                    object_type TEXT DEFAULT 'pothole',
                    confidence REAL DEFAULT 0.0,
                    confidence_score REAL DEFAULT 0.0,
                    severity TEXT DEFAULT 'minor',
                    area_ratio REAL DEFAULT 0.0,
                    bounding_box_x INTEGER NULL,
                    bounding_box_y INTEGER NULL,
                    bounding_box_width INTEGER NULL,
                    bounding_box_height INTEGER NULL,
                    source TEXT DEFAULT 'AI',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS road_damage (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    damage_type TEXT NOT NULL,
                    confidence REAL DEFAULT 0.0,
                    latitude REAL NOT NULL,
                    longitude REAL NOT NULL,
                    severity TEXT DEFAULT 'minor',
                    street TEXT NULL,
                    source TEXT DEFAULT 'AI',
                    image_url TEXT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS stored_images (
                    filename TEXT PRIMARY KEY,
                    content_type TEXT NOT NULL DEFAULT 'image/jpeg',
                    data BLOB NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )
        else:
            # MySQL schema + compatibility migrations
            cur.execute(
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
            cur.execute("SHOW COLUMNS FROM users")
            columns = {row[0] for row in cur.fetchall()}
            if "id" not in columns and "user_id" in columns:
                cur.execute("ALTER TABLE users CHANGE COLUMN user_id id INT NOT NULL AUTO_INCREMENT")
            if "password_hash" not in columns and "password" in columns:
                cur.execute("ALTER TABLE users CHANGE COLUMN password password_hash VARCHAR(255) NOT NULL")
            if "name" not in columns and "display_name" in columns:
                cur.execute("ALTER TABLE users CHANGE COLUMN display_name name VARCHAR(100) NOT NULL")
            elif "name" in columns and "display_name" in columns:
                cur.execute(
                    "UPDATE users SET name = display_name WHERE (name IS NULL OR name = '') AND display_name IS NOT NULL"
                )
            try:
                cur.execute("ALTER TABLE users ADD UNIQUE KEY uq_users_email (email)")
            except Exception as err:
                if getattr(err, "errno", None) != 1061:
                    raise

            cur.execute(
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
                    date VARCHAR(50) NULL,
                    time VARCHAR(50) NULL,
                    image_url VARCHAR(500) NULL,
                    detections_count INT DEFAULT 0,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    UNIQUE KEY uq_potholes_external_id (external_id)
                )
                """
            )
            cur.execute("SHOW COLUMNS FROM potholes")
            p_cols = {row[0] for row in cur.fetchall()}
            if "accuracy" not in p_cols:
                cur.execute("ALTER TABLE potholes ADD COLUMN accuracy DECIMAL(8,2) NULL DEFAULT NULL AFTER longitude")
            if "timestamp" not in p_cols:
                cur.execute("ALTER TABLE potholes ADD COLUMN timestamp VARCHAR(100) NULL DEFAULT NULL AFTER accuracy")
            if "date" not in p_cols:
                cur.execute("ALTER TABLE potholes ADD COLUMN date VARCHAR(50) NULL")
            if "time" not in p_cols:
                cur.execute("ALTER TABLE potholes ADD COLUMN time VARCHAR(50) NULL")

            cur.execute(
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
                    source VARCHAR(100) NULL DEFAULT 'AI',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id),
                    KEY idx_detections_pothole_id (pothole_id)
                )
                """
            )
            cur.execute("SHOW COLUMNS FROM detections")
            d_cols = {row[0] for row in cur.fetchall()}
            if "id" not in d_cols and "detection_id" in d_cols:
                cur.execute("ALTER TABLE detections CHANGE COLUMN detection_id id INT NOT NULL AUTO_INCREMENT")
            if "pothole_id" not in d_cols:
                cur.execute("ALTER TABLE detections ADD COLUMN pothole_id INT NULL AFTER id")
            if "confidence" not in d_cols:
                cur.execute("ALTER TABLE detections ADD COLUMN confidence DECIMAL(5,4) NULL DEFAULT 0.0000")
            if "severity" not in d_cols:
                cur.execute("ALTER TABLE detections ADD COLUMN severity VARCHAR(50) NULL DEFAULT 'minor'")
            if "area_ratio" not in d_cols:
                cur.execute("ALTER TABLE detections ADD COLUMN area_ratio DECIMAL(7,6) NULL DEFAULT 0.000000")
            if "source" not in d_cols:
                cur.execute("ALTER TABLE detections ADD COLUMN source VARCHAR(100) NULL DEFAULT 'AI'")
            if "created_at" not in d_cols:
                if "detected_at" in d_cols:
                    cur.execute("ALTER TABLE detections CHANGE COLUMN detected_at created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP")
                else:
                    cur.execute("ALTER TABLE detections ADD COLUMN created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP")
            try:
                cur.execute(
                    "ALTER TABLE detections ADD CONSTRAINT fk_detections_pothole_id FOREIGN KEY (pothole_id) REFERENCES potholes(id) ON DELETE CASCADE"
                )
            except Exception:
                pass

            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS road_damage (
                    id INT NOT NULL AUTO_INCREMENT,
                    damage_type VARCHAR(100) NOT NULL,
                    confidence DECIMAL(5,4) DEFAULT 0.0000,
                    latitude DECIMAL(10,8) NOT NULL,
                    longitude DECIMAL(11,8) NOT NULL,
                    severity VARCHAR(50) DEFAULT 'minor',
                    street VARCHAR(255) NULL,
                    source VARCHAR(100) DEFAULT 'AI',
                    image_url VARCHAR(500) NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (id)
                )
                """
            )
            cur.execute(
                """
                CREATE TABLE IF NOT EXISTS stored_images (
                    filename VARCHAR(255) PRIMARY KEY,
                    content_type VARCHAR(100) NOT NULL DEFAULT 'image/jpeg',
                    data LONGBLOB NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
                """
            )

        conn.commit()
        _seed_csv_potholes(conn, backend, base_dir)
        print(f"Database ready ({backend}).")
    except Exception as error:
        if conn is not None:
            conn.rollback()
        print("DATABASE INITIALIZATION ERROR:", str(error))
    finally:
        if cur is not None:
            cur.close()
        if conn is not None:
            conn.close()


def _seed_csv_potholes(conn: UnifiedConnection, backend: str, base_dir: Path) -> None:
    csv_file = base_dir / "data" / "PotholeAI_2026-08-24_1746.csv"
    if not csv_file.exists():
        csv_file = base_dir / "PotholeAI_2026-08-24_1746.csv"
    if not csv_file.exists():
        return

    cur = None
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute("SELECT COUNT(*) AS cnt FROM potholes WHERE external_id LIKE %s", ("PTH-CSV-%",))
        existing_row = cur.fetchone() or {}
        if int(existing_row.get("cnt", 0) or 0) > 0:
            return

        with open(csv_file, mode="r", encoding="utf-8") as f:
            reader = list(csv.DictReader(f))

        batch_params = []
        for idx, row in enumerate(reader):
            ext_id = f"PTH-CSV-{idx + 1:03d}"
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

            batch_params.append((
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
                1,
            ))

        if not batch_params:
            return

        if backend == "postgres" and psycopg2 is not None:
            raw_cur = conn._conn.cursor()
            try:
                psycopg2.extras.execute_values(
                    raw_cur,
                    """
                    INSERT INTO potholes
                    (external_id, latitude, longitude, severity, confidence, reported, depth, street, source, date, time, detections_count)
                    VALUES %s
                    ON CONFLICT (external_id) DO NOTHING
                    """,
                    batch_params,
                )
            finally:
                raw_cur.close()
        elif backend == "mysql":
            raw_cur = conn._conn.cursor()
            try:
                raw_cur.executemany(
                    """
                    INSERT INTO potholes
                    (external_id, latitude, longitude, severity, confidence, reported, depth, street, source, date, time, detections_count)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                    ON DUPLICATE KEY UPDATE external_id = external_id
                    """,
                    batch_params,
                )
            finally:
                raw_cur.close()
        else:
            raw_cur = conn._conn.cursor()
            try:
                raw_cur.executemany(
                    """
                    INSERT INTO potholes
                    (external_id, latitude, longitude, severity, confidence, reported, depth, street, source, date, time, detections_count)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    ON CONFLICT (external_id) DO NOTHING
                    """,
                    batch_params,
                )
            finally:
                raw_cur.close()

        conn.commit()
        print(f"Seeded {len(batch_params)} CSV potholes into {backend} database.")
    except Exception as err:
        conn.rollback()
        print("ERROR SEEDING CSV POTHOLES:", str(err))
    finally:
        if cur is not None:
            cur.close()


def save_stored_image(filename: str, file_path: Path, content_type: str = "image/jpeg") -> None:
    """Persist uploaded/annotated images in the database so ephemeral containers don't lose them."""
    if not file_path.exists():
        return
    conn = None
    cur = None
    try:
        raw_bytes = file_path.read_bytes()
        backend = get_db_backend()
        conn = get_db_connection()
        cur = conn.cursor()
        payload = psycopg2.Binary(raw_bytes) if (backend == "postgres" and psycopg2 is not None) else raw_bytes
        if backend == "mysql":
            cur.execute(
                """
                INSERT INTO stored_images (filename, content_type, data)
                VALUES (%s, %s, %s)
                ON DUPLICATE KEY UPDATE content_type = VALUES(content_type), data = VALUES(data)
                """,
                (filename, content_type, payload),
            )
        else:
            cur.execute(
                """
                INSERT INTO stored_images (filename, content_type, data)
                VALUES (%s, %s, %s)
                ON CONFLICT (filename) DO UPDATE SET content_type = EXCLUDED.content_type, data = EXCLUDED.data
                """,
                (filename, content_type, payload),
            )
        conn.commit()
    except Exception as err:
        if conn is not None:
            conn.rollback()
        print(f"[IMAGE STORE WARNING] Could not persist {filename}: {err}")
    finally:
        if cur is not None:
            cur.close()
        if conn is not None:
            conn.close()


def load_stored_image(filename: str):
    """Retrieve an image's bytes and content_type from database fallback storage."""
    conn = None
    cur = None
    try:
        conn = get_db_connection()
        cur = conn.cursor(dictionary=True)
        cur.execute(
            "SELECT content_type, data FROM stored_images WHERE filename = %s LIMIT 1",
            (filename,),
        )
        row = cur.fetchone()
        if not row:
            return None, None
        data = row.get("data")
        if isinstance(data, memoryview):
            data = bytes(data)
        return bytes(data), row.get("content_type") or "image/jpeg"
    except Exception as err:
        print(f"[IMAGE LOAD WARNING] Could not load {filename}: {err}")
        return None, None
    finally:
        if cur is not None:
            cur.close()
        if conn is not None:
            conn.close()
