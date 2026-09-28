import os
import mysql.connector
from mysql.connector import Error
from dotenv import load_dotenv

# Load environment variables from .env file if available
load_dotenv()

# ============================================================
# MYSQL CONFIGURATION
# ============================================================

DB_CONFIG = {
    "host": os.getenv("MYSQL_HOST", "localhost"),
    "port": int(os.getenv("MYSQL_PORT", "3306")),
    "user": os.getenv("MYSQL_USER", "root"),
    "password": os.getenv("MYSQL_PASSWORD", ""),
    "database": os.getenv("MYSQL_DATABASE", "infrascan")
}


# ============================================================
# GET MYSQL CONNECTION
# ============================================================

def get_connection():
    try:
        connection = mysql.connector.connect(
            **DB_CONFIG
        )

        if connection.is_connected():
            return connection

    except Error as error:
        print("MySQL connection error:", error)

    return None