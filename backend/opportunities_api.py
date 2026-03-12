from flask import Blueprint, jsonify, request
from db import get_db, get_db_cursor
from models import User
import logging
from email_utils import send_email, build_hackathon_email

opportunities_bp = Blueprint("opportunities", __name__)


def _get_user_or_400(user_email):
    if not user_email:
        return None, (jsonify({"error": "userEmail is required"}), 400)
    user = User.find_by_email(user_email)
    if not user:
        return None, (jsonify({"error": "User not found"}), 400)
    return user, None


def _require_role(user, allowed):
    if user.get("role") not in allowed:
        return jsonify({"error": "Unauthorized"}), 403
    return None


def _notify_matching_students(db, created_by, title, description, eligibility, kind, record_id):
    """
    Notify students whose skills match the posted hackathon/internship content.
    Matching is done by checking if any skill name appears in the combined text.
    """
    combined = " ".join([str(x or "") for x in [title, description, eligibility]]).strip()
    if not combined:
        return 0

    combined_lower = combined.lower()
    cursor = db.cursor()
    try:
        cursor.execute(
            """
            SELECT DISTINCT s.user_id
            FROM skills s
            JOIN users u ON u.id = s.user_id
            WHERE u.role = 'student'
              AND u.id <> %s
              AND LOCATE(LOWER(s.skill_name), %s) > 0
            """,
            (created_by, combined_lower),
        )
        student_ids = [row[0] for row in cursor.fetchall()]

        if not student_ids:
            return 0

        notif_title = f"New {kind.title()} for your skills"
        notif_message = f"{title} just posted. It matches your skill interests."
        hackathon_id = record_id if kind == "hackathon" else None

        for student_id in student_ids:
            cursor.execute(
                """
                INSERT INTO notifications (user_id, hackathon_id, title, message, reminder_type)
                VALUES (%s, %s, %s, %s, 'INFO')
                """,
                (student_id, hackathon_id, notif_title, notif_message),
            )

        db.commit()
        return len(student_ids)
    except Exception as e:
        db.rollback()
        logging.error(f"Error notifying students: {e}")
        return 0
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons", methods=["GET"])
def list_hackathons():
    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT 
                h.*,
                u.name as creator_name,
                u.role as creator_role,
                (SELECT COUNT(*) FROM hackathon_applications ha WHERE ha.hackathon_id = h.id) as applicant_count,
                (h.max_slots - (SELECT COUNT(*) FROM hackathon_applications ha WHERE ha.hackathon_id = h.id)) as seats_left
            FROM hackathons h
            JOIN users u ON h.created_by = u.id
            ORDER BY h.deadline IS NULL, h.deadline ASC, h.created_at DESC
        """)
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as e:
        logging.error(f"Error listing hackathons: {e}")
        return jsonify({"error": "Failed to load hackathons"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons/<int:hackathon_id>", methods=["GET"])
def get_hackathon(hackathon_id):
    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT 
                h.*,
                u.name as creator_name,
                u.role as creator_role,
                (SELECT COUNT(*) FROM hackathon_applications ha WHERE ha.hackathon_id = h.id) as applicant_count,
                (h.max_slots - (SELECT COUNT(*) FROM hackathon_applications ha WHERE ha.hackathon_id = h.id)) as seats_left
            FROM hackathons h
            JOIN users u ON h.created_by = u.id
            WHERE h.id = %s
        """, (hackathon_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"error": "Hackathon not found"}), 404
        return jsonify(row), 200
    except Exception as e:
        logging.error(f"Error loading hackathon: {e}")
        return jsonify({"error": "Failed to load hackathon"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons", methods=["POST"])
def create_hackathon():
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err
    role_err = _require_role(user, {"admin", "mentor", "alumni"})
    if role_err:
        return role_err

    title = data.get("title")
    description = data.get("description")
    if not title or not description:
        return jsonify({"error": "title and description are required"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO hackathons (
                created_by, title, description, organizer, location, mode,
                start_date, end_date, deadline, eligibility, rewards,
                prize_breakdown, judging_criteria, mentor_support,
                certificates, internship_opportunities, past_winners,
                max_slots, early_bird_benefits, incentives, contact_email, application_link
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            user["id"],
            title,
            description,
            data.get("organizer"),
            data.get("location"),
            data.get("mode") or "online",
            data.get("start_date"),
            data.get("end_date"),
            data.get("deadline"),
            data.get("eligibility"),
            data.get("rewards"),
            data.get("prize_breakdown"),
            data.get("judging_criteria"),
            bool(data.get("mentor_support")),
            bool(data.get("certificates")),
            bool(data.get("internship_opportunities")),
            data.get("past_winners"),
            data.get("max_slots"),
            data.get("early_bird_benefits"),
            data.get("incentives"),
            data.get("contact_email"),
            data.get("application_link"),
        ))
        db.commit()
        hackathon_id = cursor.lastrowid
        _notify_matching_students(
            db,
            user["id"],
            title,
            description,
            data.get("eligibility"),
            "hackathon",
            hackathon_id,
        )
        return jsonify({"message": "Hackathon created", "hackathon_id": hackathon_id}), 201
    except Exception as e:
        db.rollback()
        logging.error(f"Error creating hackathon: {e}")
        return jsonify({"error": "Failed to create hackathon"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons/<int:hackathon_id>/apply", methods=["POST"])
def apply_hackathon(hackathon_id):
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err
    role_err = _require_role(user, {"student"})
    if role_err:
        return role_err

    full_name = data.get("full_name") or user.get("name")
    email = data.get("email") or user.get("email")
    college = data.get("college") or user.get("college")
    team_preference = data.get("team_preference")
    skill_category = data.get("skill_category")
    resume_link = data.get("resume_link")
    statement = data.get("statement")

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO hackathon_applications
                (hackathon_id, user_id, full_name, email, college, team_preference, skill_category, resume_link, statement)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            hackathon_id,
            user["id"],
            full_name,
            email,
            college,
            team_preference,
            skill_category,
            resume_link,
            statement,
        ))
        db.commit()
        try:
            cursor.execute(
                """
                INSERT INTO notifications (user_id, hackathon_id, title, message, reminder_type)
                VALUES (%s, %s, %s, %s, 'INFO')
                """,
                (
                    user["id"],
                    hackathon_id,
                    "Application Submitted",
                    "Your hackathon application was submitted successfully.",
                ),
            )
            db.commit()
        except Exception:
            db.rollback()
        return jsonify({"message": "Application submitted"}), 201
    except Exception as e:
        db.rollback()
        if getattr(e, "args", None) and len(e.args) > 0 and e.args[0] == 1062:
            return jsonify({"error": "You already applied"}), 409
        logging.error(f"Error applying to hackathon: {e}")
        return jsonify({"error": "Failed to apply"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons/<int:hackathon_id>/applications", methods=["GET"])
def list_hackathon_applications(hackathon_id):
    user_email = request.args.get("userEmail")
    user, err = _get_user_or_400(user_email)
    if err:
        return err
    role_err = _require_role(user, {"admin", "mentor", "alumni"})
    if role_err:
        return role_err

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("SELECT created_by FROM hackathons WHERE id = %s", (hackathon_id,))
        owner = cursor.fetchone()
        if not owner:
            return jsonify({"error": "Hackathon not found"}), 404
        if user["role"] != "admin" and owner["created_by"] != user["id"]:
            return jsonify({"error": "Unauthorized"}), 403

        cursor.execute("""
            SELECT 
                ha.id, ha.full_name, ha.email, ha.college, ha.team_preference, ha.skill_category,
                ha.resume_link, ha.statement, ha.created_at,
                u.name as user_name, u.role as user_role
            FROM hackathon_applications ha
            JOIN users u ON ha.user_id = u.id
            WHERE ha.hackathon_id = %s
            ORDER BY ha.created_at DESC
        """, (hackathon_id,))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as e:
        logging.error(f"Error loading hackathon applications: {e}")
        return jsonify({"error": "Failed to load applications"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/hackathons/<int:hackathon_id>/email", methods=["POST"])
def send_hackathon_email(hackathon_id):
    """
    Send hackathon invite email to students.
    Body:
      - userEmail (required, must be admin/mentor/alumni)
      - test_email (optional) -> send to single email
      - skills_gained (optional)
      - social_proof (optional)
    """
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err
    role_err = _require_role(user, {"admin", "mentor", "alumni"})
    if role_err:
        return role_err

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("SELECT * FROM hackathons WHERE id = %s", (hackathon_id,))
        hackathon = cursor.fetchone()
        if not hackathon:
            return jsonify({"error": "Hackathon not found"}), 404

        subject, body = build_hackathon_email(
            hackathon,
            skills_gained=data.get("skills_gained"),
            social_proof=data.get("social_proof") or "Last time 80+ teams participated.",
        )

        test_email = data.get("test_email")
        if test_email:
            send_email([test_email], subject, body)
            return jsonify({"message": "Test email sent"}), 200

        cursor.execute("SELECT email FROM users WHERE role = 'student'")
        emails = [row["email"] for row in cursor.fetchall()]
        if not emails:
            return jsonify({"error": "No student emails found"}), 404

        send_email(emails, subject, body)
        return jsonify({"message": "Emails sent", "count": len(emails)}), 200
    except Exception as e:
        logging.error(f"Error sending hackathon email: {e}")
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/internships", methods=["GET"])
def list_internships():
    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT 
                i.*,
                u.name as creator_name,
                u.role as creator_role,
                (SELECT COUNT(*) FROM internship_applications ia WHERE ia.internship_id = i.id) as applicant_count
            FROM internships i
            JOIN users u ON i.created_by = u.id
            ORDER BY i.deadline IS NULL, i.deadline ASC, i.created_at DESC
        """)
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as e:
        logging.error(f"Error listing internships: {e}")
        return jsonify({"error": "Failed to load internships"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/internships/<int:internship_id>", methods=["GET"])
def get_internship(internship_id):
    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT 
                i.*,
                u.name as creator_name,
                u.role as creator_role,
                (SELECT COUNT(*) FROM internship_applications ia WHERE ia.internship_id = i.id) as applicant_count
            FROM internships i
            JOIN users u ON i.created_by = u.id
            WHERE i.id = %s
        """, (internship_id,))
        row = cursor.fetchone()
        if not row:
            return jsonify({"error": "Internship not found"}), 404
        return jsonify(row), 200
    except Exception as e:
        logging.error(f"Error loading internship: {e}")
        return jsonify({"error": "Failed to load internship"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/internships", methods=["POST"])
def create_internship():
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err
    role_err = _require_role(user, {"admin", "mentor", "alumni"})
    if role_err:
        return role_err

    title = data.get("title")
    description = data.get("description")
    if not title or not description:
        return jsonify({"error": "title and description are required"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO internships (
                created_by, title, description, company, location, mode,
                start_date, end_date, deadline, stipend, eligibility,
                contact_email, application_link
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            user["id"],
            title,
            description,
            data.get("company"),
            data.get("location"),
            data.get("mode") or "onsite",
            data.get("start_date"),
            data.get("end_date"),
            data.get("deadline"),
            data.get("stipend"),
            data.get("eligibility"),
            data.get("contact_email"),
            data.get("application_link"),
        ))
        db.commit()
        internship_id = cursor.lastrowid
        _notify_matching_students(
            db,
            user["id"],
            title,
            description,
            data.get("eligibility"),
            "internship",
            internship_id,
        )
        return jsonify({"message": "Internship created", "internship_id": internship_id}), 201
    except Exception as e:
        db.rollback()
        logging.error(f"Error creating internship: {e}")
        return jsonify({"error": "Failed to create internship"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/internships/<int:internship_id>/apply", methods=["POST"])
def apply_internship(internship_id):
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err
    role_err = _require_role(user, {"student"})
    if role_err:
        return role_err

    full_name = data.get("full_name") or user.get("name")
    email = data.get("email") or user.get("email")
    college = data.get("college") or user.get("college")
    team_preference = data.get("team_preference")
    skill_category = data.get("skill_category")
    resume_link = data.get("resume_link")
    statement = data.get("statement")

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute("""
            INSERT INTO internship_applications
                (internship_id, user_id, full_name, email, college, team_preference, skill_category, resume_link, statement)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
        """, (
            internship_id,
            user["id"],
            full_name,
            email,
            college,
            team_preference,
            skill_category,
            resume_link,
            statement,
        ))
        db.commit()
        try:
            cursor.execute(
                """
                INSERT INTO notifications (user_id, hackathon_id, title, message, reminder_type)
                VALUES (%s, NULL, %s, %s, 'INFO')
                """,
                (
                    user["id"],
                    "Application Submitted",
                    "Your internship application was submitted successfully.",
                ),
            )
            db.commit()
        except Exception:
            db.rollback()
        return jsonify({"message": "Application submitted"}), 201
    except Exception as e:
        db.rollback()
        if getattr(e, "args", None) and len(e.args) > 0 and e.args[0] == 1062:
            return jsonify({"error": "You already applied"}), 409
        logging.error(f"Error applying to internship: {e}")
        return jsonify({"error": "Failed to apply"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/applications", methods=["GET"])
def list_my_applications():
    """
    Return all hackathon + internship applications for the logged-in student.
    Query params:
      - userEmail (required)
    """
    user_email = request.args.get("userEmail")
    user, err = _get_user_or_400(user_email)
    if err:
        return err
    role_err = _require_role(user, {"student"})
    if role_err:
        return role_err

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT ha.hackathon_id as opportunity_id, ha.created_at
            FROM hackathon_applications ha
            WHERE ha.user_id = %s
        """, (user["id"],))
        hackathon_rows = cursor.fetchall()

        cursor.execute("""
            SELECT ia.internship_id as opportunity_id, ia.created_at
            FROM internship_applications ia
            WHERE ia.user_id = %s
        """, (user["id"],))
        internship_rows = cursor.fetchall()

        return jsonify({
            "hackathons": hackathon_rows,
            "internships": internship_rows
        }), 200
    except Exception as e:
        logging.error(f"Error loading student applications: {e}")
        return jsonify({"error": "Failed to load applications"}), 500
    finally:
        cursor.close()


@opportunities_bp.route("/internships/<int:internship_id>/applications", methods=["GET"])
def list_internship_applications(internship_id):
    user_email = request.args.get("userEmail")
    user, err = _get_user_or_400(user_email)
    if err:
        return err
    role_err = _require_role(user, {"admin", "mentor", "alumni"})
    if role_err:
        return role_err

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("SELECT created_by FROM internships WHERE id = %s", (internship_id,))
        owner = cursor.fetchone()
        if not owner:
            return jsonify({"error": "Internship not found"}), 404
        if user["role"] != "admin" and owner["created_by"] != user["id"]:
            return jsonify({"error": "Unauthorized"}), 403

        cursor.execute("""
            SELECT 
                ia.id, ia.full_name, ia.email, ia.college, ia.team_preference, ia.skill_category,
                ia.resume_link, ia.statement, ia.created_at,
                u.name as user_name, u.role as user_role
            FROM internship_applications ia
            JOIN users u ON ia.user_id = u.id
            WHERE ia.internship_id = %s
            ORDER BY ia.created_at DESC
        """, (internship_id,))
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as e:
        logging.error(f"Error loading internship applications: {e}")
        return jsonify({"error": "Failed to load applications"}), 500
    finally:
        cursor.close()
