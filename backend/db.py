from flask import g, current_app
from flask_mysqldb import MySQL
import MySQLdb
import MySQLdb.cursors
import logging
import os

mysql = MySQL()  # Initialize MySQL WITHOUT app here


def get_db():
    """Get database connection.

    Prefer the flask_mysqldb-managed connection; if that is not
    initialized, fall back to creating a direct MySQLdb connection
    using the current Flask app configuration. This avoids noisy
    'Database connection not initialized' errors while still failing
    clearly if credentials are wrong.
    """
    if "db" not in g:
        conn = None

        # First, try the connection managed by flask_mysqldb
        try:
            conn = mysql.connection
        except Exception as e:
            logging.error(f"Error getting mysql.connection: {e}")
            conn = None

        # If that failed, create a direct connection using config
        if conn is None:
            cfg = current_app.config
            try:
                conn = MySQLdb.connect(
                    host=cfg.get("MYSQL_HOST", "localhost"),
                    user=cfg.get("MYSQL_USER", "root"),
                    passwd=cfg.get("MYSQL_PASSWORD", ""),
                    db=cfg.get("MYSQL_DB"),
                    port=int(cfg.get("MYSQL_PORT", 3306)),
                    charset="utf8mb4",
                    cursorclass=MySQLdb.cursors.DictCursor,
                )
                logging.info("Created direct MySQLdb connection successfully.")
            except Exception as e:
                logging.error(f"Failed to create MySQLdb connection: {e}")
                raise RuntimeError(
                    "Database connection not initialized! "
                    "Check MySQL server status and credentials."
                )

        g.db = conn

    return g.db

def get_db_cursor(dictionary=True):
    db = get_db()
    if dictionary:
        return db.cursor(MySQLdb.cursors.DictCursor)
    return db.cursor()

def close_db(e=None):
    db = g.pop('db', None)
    if db is not None:
        db.close()

def init_db():
    """Initialize database tables using the init.sql script."""
    db = get_db()
    cursor = db.cursor()

    # Locate the SQL initialization script relative to this file
    sql_path = os.path.join(os.path.dirname(__file__), "database", "init.sql")

    try:
        with open(sql_path, "r", encoding="utf-8") as f:
            sql_content = f.read()

        # Split on ';' and execute each non-empty statement
        statements = sql_content.split(";")
        for statement in statements:
            stmt = statement.strip()
            if not stmt:
                continue
            try:
                cursor.execute(stmt)
            except Exception as e:
                # Ignore duplicate index name errors when init.sql is re-run
                if getattr(e, "args", None) and len(e.args) > 0 and e.args[0] == 1061:
                    logging.warning(f"Ignoring duplicate index error: {e}")
                    continue
                raise

        db.commit()
        logging.info("Database initialized successfully from init.sql")

        _ensure_user_columns(db)
    except Exception as e:
        logging.error(f"Error initializing database from init.sql: {e}")
        db.rollback()
        raise
    finally:
        cursor.close()


def _ensure_user_columns(db):
    """
    Ensure expected columns exist on users table for older databases.
    Uses INFORMATION_SCHEMA checks to avoid errors on older MySQL versions.
    """
    cursor = db.cursor()
    try:
        db_name = current_app.config.get("MYSQL_DB")
        if not db_name:
            return

        required_columns = {
            "instagram_url": "VARCHAR(255)",
            "facebook_url": "VARCHAR(255)",
        }

        for column, col_type in required_columns.items():
            cursor.execute(
                """
                SELECT COUNT(*) as cnt
                FROM information_schema.columns
                WHERE table_schema = %s AND table_name = 'users' AND column_name = %s
                """,
                (db_name, column),
            )
            row = cursor.fetchone()
            exists = row[0] if row else 0
            if exists:
                continue

            logging.info(f"Adding missing users.{column} column")
            cursor.execute(
                f"ALTER TABLE users ADD COLUMN {column} {col_type}"
            )

        db.commit()
    except Exception as e:
        logging.error(f"Error ensuring users columns: {e}")
        db.rollback()
    finally:
        cursor.close()
