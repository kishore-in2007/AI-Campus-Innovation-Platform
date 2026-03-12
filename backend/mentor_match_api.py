from flask import Blueprint, jsonify, request
from db import get_db
from matchservicing import find_best_mentors

mentor_bp = Blueprint("mentor", __name__)

def _student_where_clause(identifier):
    if identifier.isdigit():
        return "u.id = %s", int(identifier)
    if "@" in identifier:
        return "u.email = %s", identifier
    return "u.name = %s", identifier


@mentor_bp.route("/match-staff/<identifier>", methods=["GET"])
def match_staff(identifier):
    db = get_db()
    cursor = db.cursor(dictionary=True)

    where_clause, where_param = _student_where_clause(identifier)
    cursor.execute(f"""
        SELECT
            u.id,
            u.name,
            u.email,
            GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
        FROM users u
        LEFT JOIN skills s ON s.user_id = u.id
        WHERE {where_clause}
        GROUP BY u.id
        LIMIT 1
    """, (where_param,))
    student = cursor.fetchone()

    if not student:
        return jsonify({"error": "User not found"}), 404

    # Get mentors (mentor) and investors (alumni) with skills
    cursor.execute("""
        SELECT
            u.id,
            u.name,
            u.role AS domain,
            GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
        FROM users u
        LEFT JOIN skills s ON s.user_id = u.id
        WHERE u.role = 'mentor'
        GROUP BY u.id
    """)
    mentors = cursor.fetchall()

    cursor.execute("""
        SELECT
            u.id,
            u.name,
            u.role AS domain,
            GROUP_CONCAT(s.skill_name ORDER BY s.skill_name SEPARATOR ', ') AS skills
        FROM users u
        LEFT JOIN skills s ON s.user_id = u.id
        WHERE u.role = 'alumni'
        GROUP BY u.id
    """)
    investors = cursor.fetchall()

    cursor.close()

    student_skills = student.get("skills") or ""
    mentor_matches = find_best_mentors(student_skills, mentors, top_n=5)
    investor_matches = find_best_mentors(student_skills, investors, top_n=5)

    return jsonify({
        "student": {
            "id": student.get("id"),
            "name": student.get("name"),
            "email": student.get("email"),
            "skills": student_skills,
        },
        "mentor_matches": mentor_matches,
        "investor_matches": investor_matches,
    }), 200
