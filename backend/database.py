import json
import logging
import os
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
IS_POSTGRES = DATABASE_URL is not None and DATABASE_URL.startswith("postgres")
DB_PATH = os.path.join(os.path.dirname(__file__), "reports.db")

_pg_pool = None
_pg_unavailable = False

try:
    import psycopg2
    import psycopg2.pool
    import psycopg2.extras

    PG_CONN_ERRORS = (psycopg2.OperationalError, psycopg2.InterfaceError, psycopg2.pool.PoolError)
except ImportError:
    psycopg2 = None
    PG_CONN_ERRORS = ()

if IS_POSTGRES and psycopg2 is not None:
    try:
        pool_kwargs = {"minconn": 1, "maxconn": 10, "dsn": DATABASE_URL}
        if "connect_timeout" not in DATABASE_URL:
            pool_kwargs["connect_timeout"] = 3
        _pg_pool = psycopg2.pool.ThreadedConnectionPool(**pool_kwargs)
    except Exception as e:
        _pg_unavailable = True
        logging.warning(f"[Database Security] Could not initialize Postgres pool, falling back to SQLite: {e}")


def _should_try_postgres() -> bool:
    return bool(IS_POSTGRES and psycopg2 is not None and not _pg_unavailable)


def _ensure_sqlite_schema(conn: sqlite3.Connection) -> None:
    conn.execute("""
        CREATE TABLE IF NOT EXISTS shared_reports (
            short_code TEXT PRIMARY KEY,
            type TEXT NOT NULL,
            input_payload TEXT NOT NULL,
            result_payload TEXT NOT NULL,
            views INTEGER DEFAULT 0,
            unique_views INTEGER DEFAULT 0,
            source_report_code TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            last_viewed_at TIMESTAMP
        )
    """)
    conn.commit()


def _open_sqlite_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    _ensure_sqlite_schema(conn)
    return conn


@contextmanager
def _pg_connection():
    if _pg_pool is not None:
        conn = _pg_pool.getconn()
        bad_conn = False
        try:
            yield conn
        except PG_CONN_ERRORS:
            bad_conn = True
            raise
        finally:
            _pg_pool.putconn(conn, close=bad_conn)
    else:
        connect_kwargs = {"dsn": DATABASE_URL}
        if DATABASE_URL and "connect_timeout" not in DATABASE_URL:
            connect_kwargs["connect_timeout"] = 3
        conn = psycopg2.connect(**connect_kwargs)
        try:
            yield conn
        finally:
            conn.close()


@contextmanager
def get_db_connection():
    """
    Context manager for pooled and safe database connection handling.
    Falls back to SQLite transparently if Postgres is unavailable.
    """
    global _pg_unavailable
    pg_cm = None
    pg_conn = None
    if _should_try_postgres():
        try:
            pg_cm = _pg_connection()
            pg_conn = pg_cm.__enter__()
        except PG_CONN_ERRORS as e:
            _pg_unavailable = True
            pg_cm = None
            pg_conn = None
            logging.warning(f"[Database] Postgres unavailable, falling back to SQLite: {e}")

    if pg_cm is not None and pg_conn is not None:
        import sys
        try:
            yield pg_conn
        except BaseException:
            pg_cm.__exit__(*sys.exc_info())
            raise
        else:
            pg_cm.__exit__(None, None, None)
        return

    conn = _open_sqlite_connection()
    try:
        yield conn
    finally:
        conn.close()


def init_db():
    global _pg_unavailable
    if _should_try_postgres():
        try:
            with _pg_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("""
                    CREATE TABLE IF NOT EXISTS shared_reports (
                        short_code TEXT PRIMARY KEY,
                        type TEXT NOT NULL,
                        input_payload TEXT NOT NULL,
                        result_payload TEXT NOT NULL,
                        views INTEGER DEFAULT 0,
                        unique_views INTEGER DEFAULT 0,
                        source_report_code TEXT,
                        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                        last_viewed_at TIMESTAMP
                    )
                """)
                conn.commit()
            return
        except PG_CONN_ERRORS as e:
            _pg_unavailable = True
            logging.warning(f"[Database] init_db Postgres failed, falling back to SQLite: {e}")

    conn = _open_sqlite_connection()
    try:
        _ensure_sqlite_schema(conn)
    finally:
        conn.close()


def generate_cryptographic_code(nbytes: int = 9) -> str:
    """
    Generates a cryptographically secure, unguessable 12-character token.
    Entropy > 72 bits, preventing enumeration/scraping attacks.
    """
    return secrets.token_urlsafe(nbytes)


def _save_report_sqlite(report_type: str, input_payload: dict, result_payload: dict, source_report_code: str = None) -> str:
    conn = _open_sqlite_connection()
    try:
        cursor = conn.cursor()
        while True:
            short_code = generate_cryptographic_code()
            cursor.execute("SELECT short_code FROM shared_reports WHERE short_code = ?", (short_code,))
            if not cursor.fetchone():
                break

        cursor.execute("""
            INSERT INTO shared_reports
            (short_code, type, input_payload, result_payload, source_report_code, created_at)
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            short_code,
            report_type,
            json.dumps(input_payload),
            json.dumps(result_payload),
            source_report_code,
            datetime.utcnow().isoformat()
        ))
        conn.commit()
        return short_code
    finally:
        conn.close()


def save_report(report_type: str, input_payload: dict, result_payload: dict, source_report_code: str = None) -> str:
    global _pg_unavailable
    if _should_try_postgres():
        try:
            with _pg_connection() as conn:
                cursor = conn.cursor()
                while True:
                    short_code = generate_cryptographic_code()
                    cursor.execute("SELECT short_code FROM shared_reports WHERE short_code = %s", (short_code,))
                    if not cursor.fetchone():
                        break

                cursor.execute("""
                    INSERT INTO shared_reports
                    (short_code, type, input_payload, result_payload, source_report_code, created_at)
                    VALUES (%s, %s, %s, %s, %s, %s)
                """, (
                    short_code,
                    report_type,
                    json.dumps(input_payload),
                    json.dumps(result_payload),
                    source_report_code,
                    datetime.utcnow()
                ))
                conn.commit()
                return short_code
        except PG_CONN_ERRORS as e:
            _pg_unavailable = True
            logging.warning(f"[Database] save_report Postgres failed, falling back to SQLite: {e}")

    return _save_report_sqlite(report_type, input_payload, result_payload, source_report_code)


def _get_report_sqlite(short_code: str, increment_view: bool = True):
    conn = _open_sqlite_connection()
    try:
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        cursor.execute("SELECT * FROM shared_reports WHERE short_code = ?", (short_code,))
        row = cursor.fetchone()
        if not row:
            return None

        if increment_view:
            cursor.execute("""
                UPDATE shared_reports
                SET views = views + 1, last_viewed_at = ?
                WHERE short_code = ?
            """, (datetime.utcnow().isoformat(), short_code))
            conn.commit()

        return {
            "short_code": row["short_code"],
            "type": row["type"],
            "input_payload": json.loads(row["input_payload"]),
            "result_payload": json.loads(row["result_payload"]),
            "views": row["views"] + (1 if increment_view else 0),
            "created_at": row["created_at"],
            "last_viewed_at": row["last_viewed_at"]
        }
    finally:
        conn.close()


def get_report(short_code: str, increment_view: bool = True):
    global _pg_unavailable
    if _should_try_postgres():
        try:
            with _pg_connection() as conn:
                cursor = conn.cursor(cursor_factory=psycopg2.extras.DictCursor)
                cursor.execute("SELECT * FROM shared_reports WHERE short_code = %s", (short_code,))
                row = cursor.fetchone()
                if not row:
                    return None

                if increment_view:
                    cursor.execute("""
                        UPDATE shared_reports
                        SET views = views + 1, last_viewed_at = %s
                        WHERE short_code = %s
                    """, (datetime.utcnow(), short_code))
                    conn.commit()

                return {
                    "short_code": row["short_code"],
                    "type": row["type"],
                    "input_payload": json.loads(row["input_payload"]),
                    "result_payload": json.loads(row["result_payload"]),
                    "views": row["views"] + (1 if increment_view else 0),
                    "created_at": row["created_at"],
                    "last_viewed_at": row["last_viewed_at"]
                }
        except PG_CONN_ERRORS as e:
            _pg_unavailable = True
            logging.warning(f"[Database] get_report Postgres failed, falling back to SQLite: {e}")

    return _get_report_sqlite(short_code, increment_view=increment_view)
