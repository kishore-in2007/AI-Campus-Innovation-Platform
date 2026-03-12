def _normalize_skills(skills):
    if not skills:
        return []
    if isinstance(skills, list):
        return [s.strip().lower() for s in skills if s and str(s).strip()]
    if isinstance(skills, str):
        parts = []
        for chunk in skills.replace(";", ",").split(","):
            chunk = chunk.strip()
            if chunk:
                parts.append(chunk.lower())
        return parts
    return []


def calculate_match(student_skills, mentor_skills):
    """Calculate percentage match between student and mentor skills."""
    student = _normalize_skills(student_skills)
    mentor = _normalize_skills(mentor_skills)

    if not student:
        return 0, []

    matched = sorted(set(student) & set(mentor))
    score = (len(matched) / len(student)) * 100
    return round(score, 2), matched

def find_best_mentors(student_skills, mentors, top_n=3):
    """Return top N mentors sorted by match_score."""
    results = []
    for mentor in mentors:
        score, matched = calculate_match(student_skills, mentor.get("skills"))
        results.append({
            "id": mentor["id"],
            "name": mentor["name"],
            "skills": mentor["skills"],
            "domain": mentor.get("domain", ""),
            "match_score": score,
            "matched_skills": matched,
        })
    
    # Sort descending by match_score
    results.sort(key=lambda x: x['match_score'], reverse=True)
    
    return results[:top_n]
