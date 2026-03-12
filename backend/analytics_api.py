from flask import Blueprint, jsonify, request
from functools import wraps
from db import get_db, get_db_cursor  # use get_db from your db.py
from models import Analytics, Project
import logging
from collections import Counter
import json

analytics_bp = Blueprint('analytics', __name__)

# ------------------ Decorators ------------------
def token_required(f):
    """Dummy token_required decorator for testing"""
    @wraps(f)
    def decorated(*args, **kwargs):
        # Normally verify JWT here
        current_user = {'id': 1, 'role': 'admin'}  # Placeholder user
        return f(current_user, *args, **kwargs)
    return decorated

def role_required(roles):
    """Dummy role_required decorator"""
    def decorator(f):
        @wraps(f)
        def decorated(current_user, *args, **kwargs):
            if current_user.get('role') not in roles:
                return jsonify({'error': 'Unauthorized'}), 403
            return f(current_user, *args, **kwargs)
        return decorated
    return decorator

# ------------------ Analytics Routes ------------------

# Base analytics route
@analytics_bp.route("/", methods=["GET"])
@token_required
@role_required(["admin"])
def get_analytics(current_user):
    """Get rich platform analytics for the admin dashboard."""
    try:
        user_counts = Analytics.get_user_counts()
        top_skills = Analytics.get_top_skills()
        recent_projects = Project.get_recent(limit=5)

        return jsonify(
            {
                "user_counts": user_counts,
                "recent_projects": recent_projects,
                "top_skills": top_skills,
                "innovation_clusters": [
                    "AI & Healthcare",
                    "Green Energy",
                    "FinTech",
                    "Cyber Security",
                ],
                "top_innovators": [
                    {"name": "Arun", "project": "AI Startup"},
                    {"name": "Meena", "project": "Smart Agriculture"},
                    {"name": "Rahul", "project": "FinTech Platform"},
                ],
            }
        ), 200
    except Exception as e:
        logging.error(f"Error fetching analytics: {e}")
        return jsonify({"error": "Failed to fetch analytics"}), 500


@analytics_bp.route("/user-counts", methods=["GET"])
@token_required
@role_required(["admin"])
def get_user_counts(current_user):
    """
    Lightweight endpoint that returns only user role counts.

    This matches the shape expected by the Graph.js page:
    {
        "student": number,
        "mentor": number,
        "alumni": number,
        "admin": number
    }
    """
    try:
        counts = Analytics.get_user_counts()
        return jsonify(counts), 200
    except Exception as e:
        logging.error(f"Error fetching user counts: {e}")
        return jsonify({"error": "Failed to fetch user counts"}), 500

# User growth route
@analytics_bp.route('/user-growth', methods=['GET'])
@token_required
@role_required(['admin'])
def get_user_growth(current_user):
    """Get user growth over the last 30 days"""
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute("""
        SELECT DATE(created_at) as date, COUNT(*) as new_users
        FROM users
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        GROUP BY DATE(created_at)
        ORDER BY date
    """)
    growth_data = cursor.fetchall()
    cursor.close()
    
    return jsonify(growth_data), 200

# Project categories route
@analytics_bp.route('/project-categories', methods=['GET'])
@token_required
@role_required(['admin'])
def get_project_categories(current_user):
    """Get project categories distribution"""
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute("""
        SELECT 
            CASE 
                WHEN description LIKE '%ai%' OR description LIKE '%machine learning%' THEN 'AI/ML'
                WHEN description LIKE '%blockchain%' THEN 'Blockchain'
                WHEN description LIKE '%green%' OR description LIKE '%sustainable%' THEN 'Green Energy'
                WHEN description LIKE '%fintech%' OR description LIKE '%finance%' THEN 'FinTech'
                WHEN description LIKE '%health%' THEN 'Healthcare'
                ELSE 'Other'
            END as category,
            COUNT(*) as count
        FROM projects
        GROUP BY category
    """)
    
    categories = cursor.fetchall()
    cursor.close()
    
    return jsonify(categories), 200

# Mentorship stats route
@analytics_bp.route('/mentorship-stats', methods=['GET'])
@token_required
@role_required(['admin', 'mentor'])
def get_mentorship_stats(current_user):
    """Get mentorship statistics"""
    db = get_db()
    cursor = db.cursor()
    
    cursor.execute("""
        SELECT 
            COUNT(*) as total_requests,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
            SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected
        FROM mentorship_requests
    """)
    
    stats = cursor.fetchone()
    cursor.close()
    
    return jsonify(stats), 200

@analytics_bp.route("/mentor-analytics", methods=["GET"])
@token_required
@role_required(['admin', 'mentor'])
def get_mentor_analytics(current_user):
    """Get mentor-specific analytics"""
    cursor = get_db_cursor(dictionary=True)
    
    try:
        # Get mentor analytics (mock data for now)
        mentor_analytics = {
            "total_mentees": 12,
            "active_sessions": 3,
            "success_rate": 85,
            "avg_rating": 4.2,
            "total_sessions": 45,
            "response_time": "2.3 hours"
        }
        
        cursor.close()
        return jsonify(mentor_analytics), 200
        
    except Exception as e:
        cursor.close()
        return jsonify({"error": str(e)}), 500

@analytics_bp.route("/alumni-events", methods=["GET"])
@token_required
@role_required(['admin', 'alumni'])
def get_alumni_events():
    """Get alumni events"""
    cursor = get_db_cursor(dictionary=True)
    
    try:
        # Mock alumni events data
        events = [
            {
                "id": 1,
                "title": "Annual Alumni Reunion 2024",
                "description": "Join us for the biggest alumni gathering of the year!",
                "date": "2024-06-15",
                "location": "CITIL Campus Auditorium",
                "attendees": 150
            },
            {
                "id": 2,
                "title": "Tech Innovation Summit",
                "description": "Network with tech leaders and innovators from our alumni community.",
                "date": "2024-07-20",
                "location": "Innovation Hub",
                "attendees": 75
            },
            {
                "id": 3,
                "title": "Career Fair & Networking",
                "description": "Connect with top companies and explore career opportunities.",
                "date": "2024-08-10",
                "location": "Main Convention Center",
                "attendees": 200
            }
        ]
        
        cursor.close()
        return jsonify(events), 200
        
    except Exception as e:
        cursor.close()
        return jsonify({"error": str(e)}), 500

@analytics_bp.route("/alumni-opportunities", methods=["GET"])
@token_required
@role_required(['admin', 'alumni'])
def get_alumni_opportunities():
    """Get alumni career opportunities"""
    cursor = get_db_cursor(dictionary=True)
    
    try:
        # Mock opportunities data
        opportunities = [
            {
                "id": 1,
                "title": "Senior Software Engineer",
                "company": "Tech Innovations Inc.",
                "type": "Full-time",
                "salary": "$120,000 - $150,000",
                "location": "San Francisco, CA",
                "description": "Lead development team for cutting-edge AI products."
            },
            {
                "id": 2,
                "title": "Product Manager",
                "company": "StartupHub",
                "type": "Full-time",
                "salary": "$100,000 - $130,000",
                "location": "Remote",
                "description": "Drive product strategy for fast-growing startup."
            },
            {
                "id": 3,
                "title": "Data Scientist",
                "company": "Analytics Corp",
                "type": "Contract",
                "salary": "$80/hour",
                "location": "New York, NY",
                "description": "Analyze complex datasets and build ML models."
            },
            {
                "id": 4,
                "title": "Technical Lead",
                "company": "CloudTech Solutions",
                "type": "Full-time",
                "salary": "$140,000 - $160,000",
                "location": "Austin, TX",
                "description": "Lead technical architecture team."
            }
        ]
        
        cursor.close()
        return jsonify(opportunities), 200
        
    except Exception as e:
        cursor.close()
        return jsonify({"error": str(e)}), 500


@analytics_bp.route("/track", methods=["POST"])
def track_event():
    """
    Track user funnel events like:
    message_sent, link_opened, page_viewed, apply_started, submitted
    """
    data = request.json or {}
    user_email = data.get("userEmail")
    event_type = data.get("event_type")
    metadata = data.get("metadata") or {}

    if not event_type:
        return jsonify({"error": "event_type is required"}), 400

    db = get_db()
    cursor = db.cursor()
    try:
        user_id = None
        if user_email:
            cursor.execute("SELECT id FROM users WHERE email = %s", (user_email,))
            row = cursor.fetchone()
            if isinstance(row, dict):
                user_id = row.get("id")
            elif row:
                user_id = row[0]
            else:
                user_id = None

        cursor.execute(
            """
            INSERT INTO analytics (event_type, user_id, metadata)
            VALUES (%s, %s, %s)
            """,
            (event_type, user_id, json.dumps(metadata)),
        )
        db.commit()
        return jsonify({"message": "Tracked"}), 201
    except Exception as e:
        db.rollback()
        logging.error(f"Error tracking event: {e}")
        return jsonify({"error": "Failed to track"}), 500
    finally:
        cursor.close()


@analytics_bp.route("/funnel", methods=["GET"])
@token_required
@role_required(["admin"])
def funnel_report(current_user):
    """
    Basic funnel counts for a time window.
    Query params: days (default 30)
    """
    days = request.args.get("days", 30, type=int)
    db = get_db()
    cursor = db.cursor()
    try:
        cursor.execute(
            """
            SELECT event_type, COUNT(*) as count
            FROM analytics
            WHERE created_at >= DATE_SUB(NOW(), INTERVAL %s DAY)
            AND event_type IN ('message_sent','link_opened','page_viewed','apply_started','submitted')
            GROUP BY event_type
            """,
            (days,),
        )
        rows = cursor.fetchall()
        return jsonify({row[0]: row[1] for row in rows}), 200
    except Exception as e:
        logging.error(f"Error getting funnel: {e}")
        return jsonify({"error": "Failed to load funnel"}), 500
    finally:
        cursor.close()


@analytics_bp.route("/kpis", methods=["GET"])
@token_required
@role_required(["admin"])
def kpi_report(current_user):
    """
    KPI dashboard metrics for institutional analytics.
    """
    cursor = get_db_cursor(dictionary=True)
    try:
        # Total users by role
        cursor.execute("""
            SELECT
                SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as students,
                SUM(CASE WHEN role = 'mentor' THEN 1 ELSE 0 END) as mentors,
                SUM(CASE WHEN role = 'alumni' THEN 1 ELSE 0 END) as alumni,
                SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
                COUNT(*) as total
            FROM users
        """)
        role_counts = cursor.fetchone() or {}

        # Alumni engagement (profile completion)
        cursor.execute("""
            SELECT
                SUM(CASE WHEN role = 'alumni' THEN 1 ELSE 0 END) as total_alumni,
                SUM(CASE WHEN role = 'alumni' AND profile_completed = TRUE THEN 1 ELSE 0 END) as completed_alumni
            FROM users
        """)
        alumni_counts = cursor.fetchone() or {}
        total_alumni = alumni_counts.get("total_alumni") or 0
        completed_alumni = alumni_counts.get("completed_alumni") or 0
        alumni_engagement_rate = round((completed_alumni / total_alumni) * 100, 2) if total_alumni else 0

        # Mentor-mentee connections (accepted requests)
        cursor.execute("""
            SELECT
                COUNT(*) as total_requests,
                SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted_requests
            FROM mentorship_requests
        """)
        mentorship_stats = cursor.fetchone() or {}

        # Competition participation (distinct students)
        cursor.execute("""
            SELECT COUNT(DISTINCT user_id)
            FROM student_achievements
            WHERE achievement_type IN ('competition', 'hackathon')
        """)
        competition_participants = cursor.fetchone()
        if isinstance(competition_participants, dict):
            competition_participants = list(competition_participants.values())[0] if competition_participants else 0
        competition_participants = competition_participants or 0

        # Hackathon participation
        cursor.execute("""
            SELECT COUNT(*) as total_apps, COUNT(DISTINCT user_id) as unique_students
            FROM hackathon_applications
        """)
        hackathon_apps = cursor.fetchone() or {}

        # Internship participation
        cursor.execute("""
            SELECT COUNT(*) as total_apps, COUNT(DISTINCT user_id) as unique_students
            FROM internship_applications
        """)
        internship_apps = cursor.fetchone() or {}

        # Portfolio completion (students with any uploads)
        cursor.execute("""
            SELECT COUNT(DISTINCT u.id)
            FROM users u
            WHERE u.role = 'student'
              AND (
                EXISTS (SELECT 1 FROM projects p WHERE p.user_id = u.id AND p.status = 'submitted')
                OR EXISTS (SELECT 1 FROM student_posters sp WHERE sp.user_id = u.id AND sp.status = 'published')
                OR EXISTS (SELECT 1 FROM student_achievements sa WHERE sa.user_id = u.id)
              )
        """)
        completed_portfolios = cursor.fetchone()
        if isinstance(completed_portfolios, dict):
            completed_portfolios = list(completed_portfolios.values())[0] if completed_portfolios else 0
        completed_portfolios = completed_portfolios or 0
        total_students = role_counts.get("students") or 0
        portfolio_completion_rate = round((completed_portfolios / total_students) * 100, 2) if total_students else 0

        # Active opportunities
        cursor.execute("""
            SELECT
                (SELECT COUNT(*) FROM hackathons WHERE deadline IS NULL OR deadline >= CURDATE()) as active_hackathons,
                (SELECT COUNT(*) FROM internships WHERE deadline IS NULL OR deadline >= CURDATE()) as active_internships
        """)
        active_opps = cursor.fetchone() or {}

        # Average applications per opportunity
        cursor.execute("SELECT COUNT(*) FROM hackathons")
        hackathon_total = cursor.fetchone()
        if isinstance(hackathon_total, dict):
            hackathon_total = list(hackathon_total.values())[0] if hackathon_total else 0
        hackathon_total = hackathon_total or 0
        cursor.execute("SELECT COUNT(*) FROM internships")
        internship_total = cursor.fetchone()
        if isinstance(internship_total, dict):
            internship_total = list(internship_total.values())[0] if internship_total else 0
        internship_total = internship_total or 0
        avg_hackathon_apps = round((hackathon_apps.get("total_apps", 0) or 0) / hackathon_total, 2) if hackathon_total else 0
        avg_internship_apps = round((internship_apps.get("total_apps", 0) or 0) / internship_total, 2) if internship_total else 0

        return jsonify({
            "role_counts": {
                "students": role_counts.get("students") or 0,
                "mentors": role_counts.get("mentors") or 0,
                "alumni": role_counts.get("alumni") or 0,
                "admins": role_counts.get("admins") or 0,
                "total": role_counts.get("total") or 0,
            },
            "alumni_engagement_rate": alumni_engagement_rate,
            "alumni_completed_profiles": completed_alumni,
            "alumni_total": total_alumni,
            "mentor_connections": mentorship_stats.get("accepted_requests") or 0,
            "mentorship_requests": mentorship_stats.get("total_requests") or 0,
            "competition_participants": competition_participants,
            "hackathon_applications": {
                "total": hackathon_apps.get("total_apps") or 0,
                "unique_students": hackathon_apps.get("unique_students") or 0,
                "avg_per_hackathon": avg_hackathon_apps
            },
            "internship_applications": {
                "total": internship_apps.get("total_apps") or 0,
                "unique_students": internship_apps.get("unique_students") or 0,
                "avg_per_internship": avg_internship_apps
            },
            "portfolio_completion_rate": portfolio_completion_rate,
            "portfolio_completed_students": completed_portfolios,
            "active_opportunities": {
                "hackathons": active_opps.get("active_hackathons") or 0,
                "internships": active_opps.get("active_internships") or 0
            }
        }), 200
    except Exception as e:
        logging.error(f"Error fetching KPIs: {e}")
        return jsonify({"error": "Failed to load KPI metrics"}), 500
    finally:
        cursor.close()
