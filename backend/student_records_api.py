from flask import Blueprint, jsonify, request, current_app
from db import get_db_cursor, get_db
from models import User
import os
import time
import urllib.parse
from werkzeug.utils import secure_filename

student_records_bp = Blueprint("student_records", __name__)

def _save_upload(file_storage, user_id):
    upload_root = current_app.config.get("UPLOAD_FOLDER", "uploads")
    safe_name = secure_filename(file_storage.filename)
    filename = f"{int(time.time())}_{safe_name}"
    user_dir = os.path.join(upload_root, "projects", str(user_id))
    os.makedirs(user_dir, exist_ok=True)
    file_path = os.path.join(user_dir, filename)
    file_storage.save(file_path)
    try:
        file_size = os.path.getsize(file_path)
    except Exception:
        file_size = None
    rel_path = os.path.relpath(file_path, upload_root).replace("\\", "/")
    return rel_path, file_size

@student_records_bp.route("/posters", methods=["GET"])
def get_posters():
    """
    Get all published posters with optional filtering
    Query params:
    - user_id: Filter by specific user
    - category: Filter by category
    - limit: Number of results to return
    """
    user_id = request.args.get("user_id")
    category = request.args.get("category")
    limit = request.args.get("limit", 20, type=int)
    
    cursor = get_db_cursor(dictionary=True)
    
    sql = """
        SELECT 
            sp.*,
            u.name as author_name,
            u.email as author_email,
            u.role as author_role,
            u.college as author_college,
            (SELECT COUNT(*) FROM poster_likes pl WHERE pl.poster_id = sp.id) as likes_count
        FROM student_posters sp
        JOIN users u ON sp.user_id = u.id
        WHERE sp.status = 'published'
    """
    
    params = []
    conditions = []
    
    if user_id:
        conditions.append("sp.user_id = %s")
        params.append(user_id)
    
    if category:
        conditions.append("sp.category = %s")
        params.append(category)
    
    if conditions:
        sql += " AND " + " AND ".join(conditions)
    
    sql += " ORDER BY sp.created_at DESC LIMIT %s"
    params.append(limit)
    
    cursor.execute(sql, tuple(params))
    posters = cursor.fetchall()
    cursor.close()
    
    return jsonify(posters), 200

@student_records_bp.route("/posters/<int:poster_id>", methods=["GET"])
def get_poster(poster_id):
    """Get a specific poster with full details"""
    cursor = get_db_cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            sp.*,
            u.name as author_name,
            u.email as author_email,
            u.role as author_role,
            u.college as author_college,
            (SELECT COUNT(*) FROM poster_likes pl WHERE pl.poster_id = sp.id) as likes_count
        FROM student_posters sp
        JOIN users u ON sp.user_id = u.id
        WHERE sp.id = %s AND sp.status = 'published'
    """, (poster_id,))
    
    poster = cursor.fetchone()
    cursor.close()
    
    if not poster:
        return jsonify({"error": "Poster not found"}), 404
    
    return jsonify(poster), 200

@student_records_bp.route("/achievements", methods=["GET"])
def get_achievements():
    """
    Get all achievements with optional filtering
    Query params:
    - user_id: Filter by specific user
    - type: Filter by achievement type
    - featured: Get only featured achievements
    """
    user_id = request.args.get("user_id")
    achievement_type = request.args.get("type")
    featured = request.args.get("featured", "false").lower() == "true"
    
    cursor = get_db_cursor(dictionary=True)
    
    sql = """
        SELECT 
            sa.*,
            u.name as student_name,
            u.email as student_email,
            u.role as student_role,
            u.college as student_college
        FROM student_achievements sa
        JOIN users u ON sa.user_id = u.id
    """
    
    params = []
    conditions = []
    
    if user_id:
        conditions.append("sa.user_id = %s")
        params.append(user_id)
    
    if achievement_type:
        conditions.append("sa.achievement_type = %s")
        params.append(achievement_type)
    
    if featured:
        conditions.append("sa.is_featured = %s")
        params.append(True)
    
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    
    sql += " ORDER BY sa.points DESC, sa.achievement_date DESC"
    
    cursor.execute(sql, tuple(params))
    achievements = cursor.fetchall()
    cursor.close()
    
    return jsonify(achievements), 200

@student_records_bp.route("/achievements/<int:achievement_id>", methods=["GET"])
def get_achievement(achievement_id):
    """Get a specific achievement with full details"""
    cursor = get_db_cursor(dictionary=True)
    
    cursor.execute("""
        SELECT 
            sa.*,
            u.name as student_name,
            u.email as student_email,
            u.role as student_role,
            u.college as student_college
        FROM student_achievements sa
        JOIN users u ON sa.user_id = u.id
        WHERE sa.id = %s
    """, (achievement_id,))
    
    achievement = cursor.fetchone()
    cursor.close()
    
    if not achievement:
        return jsonify({"error": "Achievement not found"}), 404
    
    return jsonify(achievement), 200


@student_records_bp.route("/achievements/<int:achievement_id>/share", methods=["POST"])
def share_achievement(achievement_id):
    """
    Mock social share endpoint for LinkedIn / Instagram.
    """
    data = request.json or {}
    user_email = data.get("userEmail")
    platform = (data.get("platform") or "").lower().strip()
    if platform not in {"linkedin", "instagram"}:
        return jsonify({"error": "platform must be linkedin or instagram"}), 400

    if not user_email:
        return jsonify({"error": "userEmail is required"}), 400

    current_user = User.find_by_email(user_email)
    if not current_user:
        return jsonify({"error": "User not found"}), 400

    cursor = get_db_cursor(dictionary=True)
    cursor.execute(
        """
        SELECT sa.*, u.name as student_name
        FROM student_achievements sa
        JOIN users u ON sa.user_id = u.id
        WHERE sa.id = %s
        """,
        (achievement_id,),
    )
    achievement = cursor.fetchone()
    cursor.close()

    if not achievement:
        return jsonify({"error": "Achievement not found"}), 404

    student_name = achievement.get("student_name") or "A student"
    title = achievement.get("title") or "an achievement"
    org = achievement.get("organization")
    date = achievement.get("achievement_date")

    message_parts = [f"{student_name} just achieved {title}."]
    if org:
        message_parts.append(f"Organization: {org}.")
    if date:
        message_parts.append(f"Date: {date}.")
    message_parts.append("#CampusInnovation #StudentSuccess")
    share_text = " ".join(message_parts)

    frontend_base = current_app.config.get("FRONTEND_URL", "http://localhost:3000")
    profile_url = f"{frontend_base}/student-records/{achievement.get('user_id')}"

    if platform == "linkedin":
        share_url = (
            "https://www.linkedin.com/sharing/share-offsite/?url="
            + urllib.parse.quote(profile_url)
        )
    else:
        share_url = "https://www.instagram.com/"

    return jsonify({
        "platform": platform,
        "share_url": share_url,
        "share_text": share_text,
        "mock": True,
    }), 200

@student_records_bp.route("/posters/<int:poster_id>/like", methods=["POST"])
def like_poster(poster_id):
    """Like or unlike a poster"""
    data = request.json or {}
    user_email = data.get("userEmail")
    
    if not user_email:
        return jsonify({"error": "userEmail is required"}), 400
    
    # Get user
    current_user = User.find_by_email(user_email)
    if not current_user:
        return jsonify({"error": "User not found"}), 400
    
    cursor = get_db_cursor(dictionary=True)
    
    try:
        # Check if already liked
        cursor.execute("""
            SELECT id FROM poster_likes 
            WHERE poster_id = %s AND user_id = %s
        """, (poster_id, current_user["id"]))
        
        existing_like = cursor.fetchone()
        
        if existing_like:
            # Unlike
            cursor.execute("""
                DELETE FROM poster_likes 
                WHERE poster_id = %s AND user_id = %s
            """, (poster_id, current_user["id"]))
            message = "Poster unliked"
            liked = False
        else:
            # Like
            cursor.execute("""
                INSERT INTO poster_likes (poster_id, user_id)
                VALUES (%s, %s)
            """, (poster_id, current_user["id"]))
            message = "Poster liked"
            liked = True
        
        cursor.connection.commit()
        cursor.close()
        
        print('✅ Enhanced student records API working!')
        if data.get('projects'):
            print('Sample projects:')
            for project in data['projects'][:3]:
                print('  -', project['title'])
        else:
            print('No projects found')
        
        return jsonify({
            "message": message,
            "liked": liked,
            "poster_id": poster_id
        }), 200
        
    except Exception as e:
        print('❌ Error:', e)
        cursor.connection.rollback()
        cursor.close()
        return jsonify({"error": str(e)}), 500

@student_records_bp.route("/student/<int:user_id>/records", methods=["GET"])
def get_student_records(user_id):
    """Get combined student records (posters + achievements + projects)"""
    cursor = get_db_cursor(dictionary=True)
    
    # Get user info
    cursor.execute("SELECT id, name, email, role, college FROM users WHERE id = %s", (user_id,))
    user = cursor.fetchone()
    
    if not user:
        return jsonify({"error": "Student not found"}), 404
    
    # Get posters
    cursor.execute("""
        SELECT 
            id, title, description, category, tags, likes_count, views_count, poster_image, created_at,
            'poster' as record_type
        FROM student_posters 
        WHERE user_id = %s AND status = 'published'
        ORDER BY created_at DESC
    """, (user_id,))
    posters = cursor.fetchall()
    
    # Get achievements
    cursor.execute("""
        SELECT 
            id, title, description, achievement_type, achievement_date, organization, 
            level, points, is_featured, certificate_image, created_at,
            'achievement' as record_type
        FROM student_achievements 
        WHERE user_id = %s
        ORDER BY points DESC, achievement_date DESC
    """, (user_id,))
    achievements = cursor.fetchall()
    
    # Get projects (from existing projects table)
    cursor.execute("""
        SELECT 
            id, title, description, status, created_at,
            project_type as record_type,
            project_file as tags,
            (SELECT COUNT(*) FROM project_likes pl WHERE pl.project_id = projects.id) as likes_count,
            project_file,
            NULL as views_count,
            file_size,
            original_filename
        FROM projects 
        WHERE user_id = %s AND status = 'submitted' AND project_type = 'project'
        ORDER BY created_at DESC
        LIMIT 10
    """, (user_id,))
    projects = cursor.fetchall()
    
    cursor.close()
    
    return jsonify({
        "student": user,
        "posters": posters,
        "achievements": achievements,
        "projects": projects,
        "total_posters": len(posters),
        "total_achievements": len(achievements),
        "total_projects": len(projects),
        "total_points": sum(a["points"] for a in achievements)
    }), 200

@student_records_bp.route("/projects", methods=["GET"])
def list_projects():
    user_id = request.args.get("user_id", type=int)
    limit = request.args.get("limit", 20, type=int)

    cursor = get_db_cursor(dictionary=True)
    sql = """
        SELECT 
            p.*,
            u.name as author_name,
            u.email as author_email,
            u.role as author_role,
            u.college as author_college,
            (SELECT COUNT(*) FROM project_likes pl WHERE pl.project_id = p.id) as likes_count,
            (SELECT COUNT(*) FROM project_comments pc WHERE pc.project_id = p.id) as comments_count
        FROM projects p
        JOIN users u ON p.user_id = u.id
        WHERE p.status = 'submitted' AND p.project_type = 'project'
    """
    params = []
    if user_id:
        sql += " AND p.user_id = %s"
        params.append(user_id)
    sql += " ORDER BY p.created_at DESC LIMIT %s"
    params.append(limit)

    cursor.execute(sql, tuple(params))
    rows = cursor.fetchall()
    cursor.close()
    return jsonify(rows), 200

@student_records_bp.route("/projects/upload", methods=["POST"])
def upload_project():
    data = request.form or {}
    user_email = data.get("userEmail")
    title = data.get("title")
    description = data.get("description")
    project_type = (data.get("project_type") or "project").lower()

    if not user_email or not title:
        return jsonify({"error": "userEmail and title are required"}), 400

    current_user = User.find_by_email(user_email)
    if not current_user:
        return jsonify({"error": "User not found"}), 400

    file = request.files.get("file")
    if not file or file.filename == "":
        return jsonify({"error": "file is required"}), 400

    allowed_types = {"project", "poster", "achievement"}
    if project_type not in allowed_types:
        project_type = "project"

    rel_path, file_size = _save_upload(file, current_user["id"])

    db = get_db()
    cursor = db.cursor()
    try:
        if project_type == "poster":
            cursor.execute("""
                INSERT INTO student_posters (user_id, title, description, poster_image, category, tags, status)
                VALUES (%s, %s, %s, %s, 'project', NULL, 'published')
            """, (
                current_user["id"],
                title,
                description,
                rel_path,
            ))
            db.commit()
            poster_id = cursor.lastrowid
            return jsonify({"message": "Poster uploaded", "poster_id": poster_id}), 201

        if project_type == "achievement":
            cursor.execute("""
                INSERT INTO student_achievements (
                    user_id, title, description, achievement_type, achievement_date,
                    certificate_image, organization, level, points, is_featured
                )
                VALUES (%s, %s, %s, 'academic', NULL, %s, NULL, 'bronze', 0, FALSE)
            """, (
                current_user["id"],
                title,
                description,
                rel_path,
            ))
            db.commit()
            achievement_id = cursor.lastrowid
            return jsonify({"message": "Achievement uploaded", "achievement_id": achievement_id}), 201

        cursor.execute("""
            INSERT INTO projects (user_id, title, description, project_file, project_type, original_filename, file_size, mime_type, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, 'submitted')
        """, (
            current_user["id"],
            title,
            description,
            rel_path,
            project_type,
            file.filename,
            file_size,
            file.mimetype,
        ))
        db.commit()
        project_id = cursor.lastrowid
        return jsonify({"message": "Project uploaded", "project_id": project_id}), 201
    except Exception as e:
        db.rollback()
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()

@student_records_bp.route("/projects/<int:project_id>/like", methods=["POST"])
def like_project(project_id):
    data = request.json or {}
    user_email = data.get("userEmail")
    if not user_email:
        return jsonify({"error": "userEmail is required"}), 400
    current_user = User.find_by_email(user_email)
    if not current_user:
        return jsonify({"error": "User not found"}), 400

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            SELECT id FROM project_likes
            WHERE project_id = %s AND user_id = %s
        """, (project_id, current_user["id"]))
        existing_like = cursor.fetchone()

        if existing_like:
            cursor.execute("""
                DELETE FROM project_likes
                WHERE project_id = %s AND user_id = %s
            """, (project_id, current_user["id"]))
            message = "Project unliked"
            liked = False
        else:
            cursor.execute("""
                INSERT INTO project_likes (project_id, user_id)
                VALUES (%s, %s)
            """, (project_id, current_user["id"]))
            message = "Project liked"
            liked = True

        cursor.connection.commit()
        cursor.close()
        return jsonify({"message": message, "liked": liked, "project_id": project_id}), 200
    except Exception as e:
        cursor.connection.rollback()
        cursor.close()
        return jsonify({"error": str(e)}), 500

@student_records_bp.route("/projects/<int:project_id>/comments", methods=["GET"])
def get_project_comments(project_id):
    cursor = get_db_cursor(dictionary=True)
    cursor.execute("""
        SELECT pc.id, pc.comment_text, pc.created_at, u.name as author_name, u.email as author_email
        FROM project_comments pc
        JOIN users u ON pc.user_id = u.id
        WHERE pc.project_id = %s
        ORDER BY pc.created_at DESC
    """, (project_id,))
    comments = cursor.fetchall()
    cursor.close()
    return jsonify(comments), 200

@student_records_bp.route("/projects/<int:project_id>/comment", methods=["POST"])
def add_project_comment(project_id):
    data = request.json or {}
    user_email = data.get("userEmail")
    comment_text = data.get("comment")
    if not user_email or not comment_text:
        return jsonify({"error": "userEmail and comment are required"}), 400

    current_user = User.find_by_email(user_email)
    if not current_user:
        return jsonify({"error": "User not found"}), 400

    cursor = get_db_cursor(dictionary=True)
    try:
        cursor.execute("""
            INSERT INTO project_comments (project_id, user_id, comment_text)
            VALUES (%s, %s, %s)
        """, (project_id, current_user["id"], comment_text))
        cursor.connection.commit()
        cursor.close()
        return jsonify({"message": "Comment added"}), 201
    except Exception as e:
        cursor.connection.rollback()
        cursor.close()
        return jsonify({"error": str(e)}), 500


@student_records_bp.route("/performance", methods=["GET"])
def get_student_performance():
    """
    Return monthly performance % for the student based on stored records.
    Query params:
    - user_id (required)
    - months (optional, default 6)
    """
    user_id = request.args.get("user_id", type=int)
    months = request.args.get("months", 6, type=int)
    if not user_id:
        return jsonify({"error": "user_id is required"}), 400

    # Keep months in a safe range
    if months < 1:
        months = 1
    if months > 24:
        months = 24

    cursor = get_db_cursor(dictionary=True)
    try:
        # Achievements points by month
        cursor.execute(
            """
            SELECT DATE_FORMAT(achievement_date, '%%Y-%%m') AS ym, SUM(points) AS points
            FROM student_achievements
            WHERE user_id = %s AND achievement_date IS NOT NULL
            GROUP BY ym
            """,
            (user_id,),
        )
        achievements = {row["ym"]: row["points"] or 0 for row in cursor.fetchall()}

        # Also count achievements by created_at (for items without achievement_date)
        cursor.execute(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS ym, COUNT(*) AS count
            FROM student_achievements
            WHERE user_id = %s
            GROUP BY ym
            """,
            (user_id,),
        )
        achievements_created = {row["ym"]: row["count"] or 0 for row in cursor.fetchall()}

        # Projects by month (submitted, project_type=project)
        cursor.execute(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS ym, COUNT(*) AS count
            FROM projects
            WHERE user_id = %s AND status = 'submitted' AND project_type = 'project'
            GROUP BY ym
            """,
            (user_id,),
        )
        projects = {row["ym"]: row["count"] or 0 for row in cursor.fetchall()}

        # Posters by month (published)
        cursor.execute(
            """
            SELECT DATE_FORMAT(created_at, '%%Y-%%m') AS ym, COUNT(*) AS count
            FROM student_posters
            WHERE user_id = %s AND status = 'published'
            GROUP BY ym
            """,
            (user_id,),
        )
        posters = {row["ym"]: row["count"] or 0 for row in cursor.fetchall()}

        # Build last N months labels in Python to avoid SQL limits
        from datetime import datetime
        from dateutil.relativedelta import relativedelta

        now = datetime.now()
        all_months = []
        for i in range(months - 1, -1, -1):
            dt = now - relativedelta(months=i)
            all_months.append(dt.strftime("%Y-%m"))

        # Compute raw score and normalize to 0-100
        raw_scores = []
        for ym in all_months:
            points = achievements.get(ym, 0)
            proj = projects.get(ym, 0)
            post = posters.get(ym, 0)
            ach_count = achievements_created.get(ym, 0)
            # baseline + weight for uploads to show visible increments
            score = 10 + points + (proj * 20) + (post * 10) + (ach_count * 5)
            raw_scores.append((ym, score))

        max_score = max([s for _, s in raw_scores] + [1])
        series = []
        for ym, score in raw_scores:
            pct = round((score / max_score) * 100, 2)
            series.append({
                "label": ym,
                "percentage": pct,
                "points": score,
            })

        return jsonify(series), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    finally:
        cursor.close()
