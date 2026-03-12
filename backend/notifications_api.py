from flask import Blueprint, jsonify, request
from db import get_db, get_db_cursor
from models import User
import logging

notifications_bp = Blueprint("notifications", __name__)


def _get_user_or_400(user_email):
    if not user_email:
        return None, (jsonify({"error": "userEmail is required"}), 400)
    user = User.find_by_email(user_email)
    if not user:
        return None, (jsonify({"error": "User not found"}), 400)
    return user, None


@notifications_bp.route("/", methods=["GET"])
def list_notifications():
    user_email = request.args.get("userEmail")
    user, err = _get_user_or_400(user_email)
    if err:
        return err

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute(
            """
            SELECT n.*, h.title as hackathon_title
            FROM notifications n
            LEFT JOIN hackathons h ON n.hackathon_id = h.id
            WHERE n.user_id = %s
            ORDER BY n.created_at DESC
            LIMIT 50
            """,
            (user["id"],),
        )
        rows = cursor.fetchall()
        return jsonify(rows), 200
    except Exception as e:
        logging.error(f"Error loading notifications: {e}")
        return jsonify({"error": "Failed to load notifications"}), 500
    finally:
        cursor.close()


@notifications_bp.route("/mark-read", methods=["POST"])
def mark_read():
    data = request.json or {}
    user, err = _get_user_or_400(data.get("userEmail"))
    if err:
        return err

    notif_id = data.get("id")
    if not notif_id:
        return jsonify({"error": "id is required"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute(
            "UPDATE notifications SET is_read = TRUE WHERE id = %s AND user_id = %s",
            (notif_id, user["id"]),
        )
        db.commit()
        return jsonify({"message": "Marked read"}), 200
    except Exception as e:
        db.rollback()
        logging.error(f"Error marking read: {e}")
        return jsonify({"error": "Failed to update"}), 500
    finally:
        cursor.close()


def generate_hackathon_reminders_job():
    """
    Create D7/D3/D1 reminders for all students based on hackathon deadlines.
    Safe to call multiple times due to unique constraint.
    Returns the number of INSERT attempts (not guaranteed inserts).
    """
    cursor = get_db_cursor(dictionary=True)
    inserted = 0
    try:
        cursor.execute("SELECT id FROM users WHERE role = 'student'")
        student_ids = [row["id"] for row in cursor.fetchall()]

        cursor.execute(
            "SELECT id, title, deadline FROM hackathons WHERE deadline IS NOT NULL"
        )
        hackathons = cursor.fetchall()

        reminders = [
            ("D7", 7),
            ("D3", 3),
            ("D1", 1),
        ]

        cursor.execute("SELECT CURDATE() as today")
        today_row = cursor.fetchone()
        today = today_row.get("today") if today_row else None

        for h_id, h_title, h_deadline in hackathons:
            for r_type, days in reminders:
                cursor.execute(
                    "SELECT DATE_SUB(%s, INTERVAL %s DAY) as reminder_date",
                    (h_deadline, days),
                )
                reminder_row = cursor.fetchone()
                reminder_date = reminder_row.get("reminder_date") if reminder_row else None

                if reminder_date != today:
                    continue

                for student_id in student_ids:
                    cursor.execute(
                        """
                        INSERT IGNORE INTO notifications
                            (user_id, hackathon_id, title, message, reminder_type)
                        VALUES
                            (%s, %s, %s, %s, %s)
                        """,
                        (
                            student_id,
                            h_id,
                            f"Hackathon Reminder ({days} days left)",
                            f"{h_title} deadline is in {days} day(s). Apply now.",
                            r_type,
                        ),
                    )
                    inserted += cursor.rowcount

        cursor.connection.commit()
        return inserted, None
    except Exception as e:
        cursor.connection.rollback()
        logging.error(f"Error generating reminders: {e}")
        return 0, e
    finally:
        cursor.close()


@notifications_bp.route("/reminders/hackathons", methods=["POST"])
def generate_hackathon_reminders():
    inserted, err = generate_hackathon_reminders_job()
    if err:
        return jsonify({"error": "Failed to generate reminders"}), 500
    return jsonify({"message": "Reminders generated", "inserted": inserted}), 200
