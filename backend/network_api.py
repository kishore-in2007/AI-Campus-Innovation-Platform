from flask import Blueprint, jsonify, request
from db import get_db_cursor, get_db
from models import User
import json


network_bp = Blueprint("network", __name__)


def _normalize_skills(row):
    """Convert GROUP_CONCAT skills string into a list."""
    skills = row.get("skills")
    row["skills"] = [s for s in (skills or "").split(", ") if s] if skills else []
    return row

def _normalize_linkedin(row):
    for key in ("achievements", "posts"):
        val = row.get(key)
        if isinstance(val, str):
            try:
                row[key] = json.loads(val)
            except Exception:
                row[key] = []
        elif val is None:
            row[key] = []
    return row


def _extract_role_company(headline):
    if not headline:
        return None, None
    if " at " in headline:
        role, company = headline.split(" at ", 1)
        return role.strip() or None, company.strip() or None
    return headline.strip() or None, None


def _build_connection_map(current_user_id):
    """
    Get a mapping of other_user_id -> connection info
    for the current user.
    """
    if not current_user_id:
        return {}

    cursor = get_db_cursor(dictionary=True)
    cursor.execute(
        """
        SELECT requester_id, receiver_id, status
        FROM connections
        WHERE requester_id = %s OR receiver_id = %s
        """,
        (current_user_id, current_user_id),
    )
    rows = cursor.fetchall()
    cursor.close()

    mapping = {}
    for row in rows:
        if row["requester_id"] == current_user_id:
            other_id = row["receiver_id"]
            direction = "outgoing"
        else:
            other_id = row["requester_id"]
            direction = "incoming"

        status = row["status"]
        if status == "accepted":
            status_key = "connected"
        elif status == "pending" and direction == "outgoing":
            status_key = "outgoing_pending"
        elif status == "pending" and direction == "incoming":
            status_key = "incoming_pending"
        else:
            status_key = status

        mapping[other_id] = {
            "status": status_key,
            "direction": direction,
        }

    return mapping


@network_bp.route("/graph", methods=["GET"])
def network_graph():
    """
    Return a simple network graph of accepted connections.
    """
    role = (request.args.get("role") or "").strip().lower()
    query = (request.args.get("q") or "").strip()
    limit = request.args.get("limit", type=int) or 200

    conditions = []
    params = []
    if role:
        conditions.append("u.role = %s")
        params.append(role)
    if query:
        conditions.append("(u.name LIKE %s OR u.email LIKE %s)")
        like = f"%{query}%"
        params.extend([like, like])

    sql = """
        SELECT u.id, u.name, u.role
        FROM users u
    """
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += " ORDER BY u.created_at DESC LIMIT %s"
    params.append(limit)

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute(sql, tuple(params))
        nodes = cursor.fetchall()
        node_ids = {n["id"] for n in nodes}

        if not node_ids:
            return jsonify({"nodes": [], "links": []}), 200

        placeholders = ",".join(["%s"] * len(node_ids))
        cursor.execute(
            f"""
            SELECT requester_id, receiver_id, status
            FROM connections
            WHERE status = 'accepted'
              AND (requester_id IN ({placeholders}) OR receiver_id IN ({placeholders}))
            """,
            tuple(node_ids) + tuple(node_ids),
        )
        raw_links = cursor.fetchall()

        links = []
        for row in raw_links:
            src = row.get("requester_id")
            tgt = row.get("receiver_id")
            if src in node_ids and tgt in node_ids:
                links.append({
                    "source": src,
                    "target": tgt,
                    "status": row.get("status"),
                })

        return jsonify({
            "nodes": nodes,
            "links": links,
        }), 200
    finally:
        cursor.close()


@network_bp.route("/users", methods=["GET"])
def list_users():
    """
    Public network directory.

    Returns a list of users (all roles) with basic profile
    info and their skills, similar to a LinkedIn-style people directory.
    Supports optional filters:
      - role: 'student' | 'mentor' | 'alumni' | 'admin'
      - q: free-text search over name, email, skills
    """
    role = request.args.get("role")
    query = (request.args.get("q") or "").strip()
    current_email = (request.args.get("currentEmail") or "").strip()

    cursor = get_db_cursor(dictionary=True)

    conditions = []
    params = []

    current_user = (
        User.find_by_email(current_email) if current_email else None
    )
    if current_user:
        conditions.append("u.id != %s")
        params.append(current_user["id"])

    if role:
        conditions.append("u.role = %s")
        params.append(role)

    if query:
        conditions.append(
            "(u.name LIKE %s OR u.email LIKE %s OR s.skill_name LIKE %s)"
        )
        like = f"%{query}%"
        params.extend([like, like, like])

    sql = """
        SELECT
            u.id,
            u.name,
            u.email,
            u.role,
            u.college,
            u.bio,
            u.linkedin_url,
            u.instagram_url,
            u.facebook_url,
            u.phone,
            ld.headline,
            ld.summary,
            ld.achievements,
            ld.posts,
            ld.updated_at AS linkedin_last_updated,
            (
                SELECT p.title
                FROM projects p
                WHERE p.user_id = u.id
                ORDER BY p.created_at DESC
                LIMIT 1
            ) as latest_project_title,
            (
                SELECT p.project_file
                FROM projects p
                WHERE p.user_id = u.id
                ORDER BY p.created_at DESC
                LIMIT 1
            ) as latest_project_file,
            (
                SELECT p.project_type
                FROM projects p
                WHERE p.user_id = u.id
                ORDER BY p.created_at DESC
                LIMIT 1
            ) as latest_project_type,
            u.created_at,
            GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
        FROM users u
        LEFT JOIN skills s ON s.user_id = u.id
        LEFT JOIN linkedin_data ld ON ld.user_id = u.id
    """

    if conditions:
        sql += " WHERE " + " AND ".join(conditions)

    sql += """
        GROUP BY u.id
        ORDER BY u.created_at DESC
        LIMIT 100
    """

    try:
        cursor.execute(sql, tuple(params))
        rows = cursor.fetchall()
    except Exception as e:
        print("Network directory query failed, falling back:", e)
        fallback_sql = """
            SELECT
                u.id,
                u.name,
                u.email,
                u.role,
                u.college,
                u.bio,
                u.linkedin_url,
                ld.headline,
                ld.summary,
                ld.achievements,
                ld.posts,
                ld.updated_at AS linkedin_last_updated,
                (
                    SELECT p.title
                    FROM projects p
                    WHERE p.user_id = u.id
                    ORDER BY p.created_at DESC
                    LIMIT 1
                ) as latest_project_title,
                (
                    SELECT p.project_file
                    FROM projects p
                    WHERE p.user_id = u.id
                    ORDER BY p.created_at DESC
                    LIMIT 1
                ) as latest_project_file,
                (
                    SELECT p.project_type
                    FROM projects p
                    WHERE p.user_id = u.id
                    ORDER BY p.created_at DESC
                    LIMIT 1
                ) as latest_project_type,
                u.created_at,
                GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
            FROM users u
            LEFT JOIN skills s ON s.user_id = u.id
            LEFT JOIN linkedin_data ld ON ld.user_id = u.id
        """
        if conditions:
            fallback_sql += " WHERE " + " AND ".join(conditions)
        fallback_sql += """
            GROUP BY u.id
            ORDER BY u.created_at DESC
            LIMIT 100
        """
        cursor.execute(fallback_sql, tuple(params))
        rows = cursor.fetchall()
    finally:
        cursor.close()

    # If we know the current user, include connection info in each row
    conn_map = (
        _build_connection_map(current_user["id"]) if current_user else {}
    )

    normalized = []
    for row in rows:
        obj = _normalize_skills(dict(row))
        obj = _normalize_linkedin(obj)
        if obj.get("latest_project_file"):
            obj["latest_project_file"] = obj["latest_project_file"].replace("\\", "/")

        role, company = _extract_role_company(obj.get("headline"))
        obj["current_role"] = role or "Not updated"
        obj["current_company"] = company or "Not updated"

        conn = conn_map.get(obj["id"])
        if conn:
            obj["connection"] = conn
        normalized.append(obj)

    return jsonify(normalized), 200


@network_bp.route("/users/<int:user_id>", methods=["GET"])
def get_user(user_id):
    """
    Public profile view for a single user.
    """
    current_email = (request.args.get("currentEmail") or "").strip()
    
    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT
                u.id,
                u.name,
                u.email,
                u.role,
                u.college,
                u.bio,
                u.linkedin_url,
                u.instagram_url,
                u.facebook_url,
                u.phone,
                ld.headline,
                ld.summary,
                ld.achievements,
                ld.posts,
                ld.updated_at AS linkedin_last_updated,
                u.created_at,
                GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
            FROM users u
            LEFT JOIN skills s ON s.user_id = u.id
            LEFT JOIN linkedin_data ld ON ld.user_id = u.id
            WHERE u.id = %s
            GROUP BY u.id
            """,
            (user_id,),
        )
        row = cursor.fetchone()
    except Exception as e:
        print("Network profile query failed, falling back:", e)
        cursor.execute(
            """
            SELECT
                u.id,
                u.name,
                u.email,
                u.role,
                u.college,
                u.bio,
                u.linkedin_url,
                ld.headline,
                ld.summary,
                ld.achievements,
                ld.posts,
                ld.updated_at AS linkedin_last_updated,
                u.created_at,
                GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
            FROM users u
            LEFT JOIN skills s ON s.user_id = u.id
            LEFT JOIN linkedin_data ld ON ld.user_id = u.id
            WHERE u.id = %s
            GROUP BY u.id
            """,
            (user_id,),
        )
        row = cursor.fetchone()
    finally:
        cursor.close()

    if not row:
        return jsonify({"error": "User not found"}), 404

    # If we know the current user, include connection info
    current_user = (
        User.find_by_email(current_email) if current_email else None
    )
    conn_map = (
        _build_connection_map(current_user["id"]) if current_user else {}
    )
    
    result = _normalize_skills(dict(row))
    result = _normalize_linkedin(result)
    if result.get("latest_project_file"):
        result["latest_project_file"] = result["latest_project_file"].replace("\\", "/")

    role, company = _extract_role_company(result.get("headline"))
    result["current_role"] = role or "Not updated"
    result["current_company"] = company or "Not updated"

    conn = conn_map.get(result["id"])
    if conn:
        result["connection"] = conn

    return jsonify(result), 200


@network_bp.route("/connections", methods=["POST"])
def create_or_update_connection():
    """
    Create or accept a connection between the current user and a target user.

    This endpoint expects JSON:
      { "currentEmail": "<logged_in_email>", "targetId": <user_id> }

    - If no connection exists, create a pending request (outgoing).
    - If a pending request exists in the opposite direction, accept it.
    - If already connected, return the current status.
    """
    print("=== CONNECTION REQUEST RECEIVED ===")
    
    data = request.json or {}
    current_email = (data.get("currentEmail") or "").strip()
    target_id = data.get("targetId")
    
    print(f"Request data: {data}")
    print(f"Current email: {current_email}")
    print(f"Target ID: {target_id}")

    if not current_email or target_id is None:
        print("ERROR: Missing currentEmail or targetId")
        return jsonify({"error": "currentEmail and targetId are required"}), 400

    try:
        current_user = User.find_by_email(current_email)
        print(f"Current user found: {current_user}")
        
        if not current_user:
            print("ERROR: Current user not found")
            return jsonify({"error": "Current user not found in directory"}), 400

        try:
            target_id = int(target_id)
        except Exception:
            return jsonify({"error": "targetId must be an integer"}), 400

        current_id = int(current_user["id"])
        if current_id == target_id:
            print("ERROR: User trying to connect with themselves")
            return jsonify({"error": "You cannot connect with yourself"}), 400

        db = get_db()
        cursor = get_db_cursor(dictionary=True)

        # Look for any existing connection between the two users
        cursor.execute(
            """
            SELECT id, requester_id, receiver_id, status
            FROM connections
            WHERE (requester_id = %s AND receiver_id = %s)
               OR (requester_id = %s AND receiver_id = %s)
            LIMIT 1
            """,
            (current_id, target_id, target_id, current_id),
        )
        row = cursor.fetchone()
        print(f"Existing connection: {row}")

        if not row:
            # Create new outgoing connection request
            print("Creating new connection request")
            cursor.execute(
                """
                INSERT INTO connections (requester_id, receiver_id, status)
                VALUES (%s, %s, 'pending')
                """,
                (current_id, target_id),
            )
            db.commit()
            cursor.close()
            return (
                jsonify(
                    {
                        "status": "outgoing_pending",
                        "direction": "outgoing",
                    }
                ),
                201,
            )

        # If there is already a connection
        if row["status"] == "accepted":
            print("Connection already accepted")
            cursor.close()
            return (
                jsonify({"status": "connected", "direction": "outgoing"}),
                200,
            )

        # Pending request exists
        if row["status"] == "pending":
            if row["requester_id"] == current_id:
                # Still our outgoing request
                print("Outgoing request still pending")
                cursor.close()
                return (
                    jsonify(
                        {
                            "status": "outgoing_pending",
                            "direction": "outgoing",
                        }
                    ),
                    200,
                )
            else:
                # Incoming request to us -> accept it
                print("Accepting incoming request")
                cursor.execute(
                    "UPDATE connections SET status = 'accepted' WHERE id = %s",
                    (row["id"],),
                )
                db.commit()
                cursor.close()
                return (
                    jsonify(
                        {
                            "status": "connected",
                            "direction": "incoming",
                        }
                    ),
                    200,
                )

        cursor.close()
        return jsonify({"status": row["status"]}), 200
        
    except Exception as e:
        print(f"ERROR in connection request: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({"error": f"Database error: {str(e)}"}), 500
