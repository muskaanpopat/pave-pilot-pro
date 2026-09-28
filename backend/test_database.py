from database import get_connection


# ============================================================
# TEST MYSQL CONNECTION
# ============================================================

connection = get_connection()


if connection:

    print("======================================")
    print("MYSQL CONNECTION SUCCESSFUL")
    print("======================================")

    cursor = connection.cursor()

    # Check which database is connected
    cursor.execute("SELECT DATABASE()")

    database = cursor.fetchone()

    print("Connected database:", database[0])

    # Check available tables
    cursor.execute("SHOW TABLES")

    tables = cursor.fetchall()

    print("\nTables in database:")

    if tables:
        for table in tables:
            print("-", table[0])
    else:
        print("No tables found.")

    cursor.close()
    connection.close()

else:

    print("======================================")
    print("MYSQL CONNECTION FAILED")
    print("======================================")