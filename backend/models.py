from db import get_db, get_db_cursor
from werkzeug.security import generate_password_hash, check_password_hash
import logging
import json

class User:
    @staticmethod
    def create(name, email, password, role='student', college=None, bio=None, linkedin_url=None, instagram_url=None, facebook_url=None, phone=None):
        db = get_db()
        cursor = db.cursor()
        
        hashed_password = generate_password_hash(password)
        
        try:
            cursor.execute("""
                INSERT INTO users (name, email, password, role, college, bio, linkedin_url, instagram_url, facebook_url, phone)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (name, email, hashed_password, role, college, bio, linkedin_url, instagram_url, facebook_url, phone))
            
            db.commit()
            user_id = cursor.lastrowid
            return user_id
        except Exception as e:
            logging.error(f"Error creating user: {e}")
            db.rollback()
            return None
        finally:
            cursor.close()
    
    @staticmethod
    def find_by_email(email):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
            return user
        except Exception as e:
            logging.error(f"Error finding user by email: {e}")
            return None
        finally:
            cursor.close()
    
    @staticmethod
    def find_by_id(user_id):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("SELECT * FROM users WHERE id = %s", (user_id,))
            user = cursor.fetchone()
            return user
        except Exception as e:
            logging.error(f"Error finding user by id: {e}")
            return None
        finally:
            cursor.close()
    
    @staticmethod
    def update_profile(user_id, data):
        db = get_db()
        cursor = db.cursor()
        
        update_fields = []
        values = []
        
        allowed_fields = ['name', 'college', 'bio', 'profile_completed', 'linkedin_url', 'instagram_url', 'facebook_url', 'phone']
        for field in allowed_fields:
            if field in data:
                update_fields.append(f"{field} = %s")
                values.append(data[field])
        
        if not update_fields:
            return False
        
        values.append(user_id)
        query = f"UPDATE users SET {', '.join(update_fields)} WHERE id = %s"
        
        try:
            cursor.execute(query, values)
            db.commit()
            return True
        except Exception as e:
            logging.error(f"Error updating user: {e}")
            db.rollback()
            return False
        finally:
            cursor.close()
    
    @staticmethod
    def verify_password(stored_password, provided_password):
        return check_password_hash(stored_password, provided_password)
    
    @staticmethod
    def get_all_by_role(role):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("SELECT id, name, email, college, bio FROM users WHERE role = %s", (role,))
            users = cursor.fetchall()
            return users
        except Exception as e:
            logging.error(f"Error getting users by role: {e}")
            return []
        finally:
            cursor.close()

class Skill:
    @staticmethod
    def add_skills(user_id, skills):
        db = get_db()
        cursor = db.cursor()
        
        added_count = 0
        for skill in skills:
            try:
                cursor.execute("""
                    INSERT IGNORE INTO skills (user_id, skill_name)
                    VALUES (%s, %s)
                """, (user_id, skill))
                added_count += cursor.rowcount
            except Exception as e:
                logging.error(f"Error adding skill {skill}: {e}")
        
        db.commit()
        cursor.close()
        return added_count
    
    @staticmethod
    def get_user_skills(user_id):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("SELECT skill_name FROM skills WHERE user_id = %s", (user_id,))
            skills = [row['skill_name'] for row in cursor.fetchall()]
            return skills
        except Exception as e:
            logging.error(f"Error getting user skills: {e}")
            return []
        finally:
            cursor.close()
    
    @staticmethod
    def remove_skill(user_id, skill_name):
        db = get_db()
        cursor = db.cursor()
        
        try:
            cursor.execute("""
                DELETE FROM skills 
                WHERE user_id = %s AND skill_name = %s
            """, (user_id, skill_name))
            
            db.commit()
            return cursor.rowcount > 0
        except Exception as e:
            logging.error(f"Error removing skill: {e}")
            db.rollback()
            return False
        finally:
            cursor.close()
    
    @staticmethod
    def get_all_skills():
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("""
                SELECT skill_name, COUNT(*) as count 
                FROM skills 
                GROUP BY skill_name 
                ORDER BY count DESC 
                LIMIT 20
            """)
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting all skills: {e}")
            return []
        finally:
            cursor.close()

class Project:
    @staticmethod
    def create(user_id, title, description, project_file=None):
        db = get_db()
        cursor = db.cursor()
        
        try:
            cursor.execute("""
                INSERT INTO projects (user_id, title, description, project_file, status)
                VALUES (%s, %s, %s, %s, 'submitted')
            """, (user_id, title, description, project_file))
            
            db.commit()
            return cursor.lastrowid
        except Exception as e:
            logging.error(f"Error creating project: {e}")
            db.rollback()
            return None
        finally:
            cursor.close()
    
    @staticmethod
    def get_by_user(user_id):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("""
                SELECT * FROM projects 
                WHERE user_id = %s 
                ORDER BY created_at DESC
            """, (user_id,))
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting user projects: {e}")
            return []
        finally:
            cursor.close()
    
    @staticmethod
    def get_all_with_users():
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("""
                SELECT p.*, u.name as user_name, u.email 
                FROM projects p
                JOIN users u ON p.user_id = u.id
                ORDER BY p.created_at DESC
            """)
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting all projects: {e}")
            return []
        finally:
            cursor.close()
    
    @staticmethod
    def get_recent(limit=10):
        cursor = get_db_cursor(dictionary=True)
        
        try:
            cursor.execute("""
                SELECT p.*, u.name as user_name 
                FROM projects p
                JOIN users u ON p.user_id = u.id
                ORDER BY p.created_at DESC
                LIMIT %s
            """, (limit,))
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting recent projects: {e}")
            return []
        finally:
            cursor.close()

class Analytics:
    @staticmethod
    def track_event(event_type, user_id=None, metadata=None):
        db = get_db()
        cursor = db.cursor()
        
        metadata_json = json.dumps(metadata) if metadata else None
        
        try:
            cursor.execute("""
                INSERT INTO analytics (event_type, user_id, metadata)
                VALUES (%s, %s, %s)
            """, (event_type, user_id, metadata_json))
            
            db.commit()
        except Exception as e:
            logging.error(f"Error tracking event: {e}")
            db.rollback()
        finally:
            cursor.close()
    
    @staticmethod
    def get_user_counts():
        try:
            cursor = get_db_cursor(dictionary=True)
            cursor.execute("""
                SELECT 
                    SUM(CASE WHEN role = 'student' THEN 1 ELSE 0 END) as student,
                    SUM(CASE WHEN role = 'mentor' THEN 1 ELSE 0 END) as mentor,
                    SUM(CASE WHEN role = 'alumni' THEN 1 ELSE 0 END) as alumni,
                    SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admin
                FROM users
            """)
            counts = cursor.fetchone()
            return counts or {'student': 0, 'mentor': 0, 'alumni': 0, 'admin': 0}
        except Exception as e:
            logging.error(f"Error getting user counts: {e}")
            return {'student': 0, 'mentor': 0, 'alumni': 0, 'admin': 0}
        finally:
            try:
                cursor.close()
            except Exception:
                # Cursor may not exist if connection failed
                pass
    
    @staticmethod
    def get_engagement_alerts():
        cursor = get_db_cursor(dictionary=True)
        
        try:
            # Find users who haven't uploaded projects in last 30 days
            cursor.execute("""
                SELECT u.id, u.name, u.email
                FROM users u
                LEFT JOIN projects p ON u.id = p.user_id AND p.created_at > DATE_SUB(NOW(), INTERVAL 30 DAY)
                WHERE u.role = 'student' AND p.id IS NULL
                LIMIT 10
            """)
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting engagement alerts: {e}")
            return []
        finally:
            cursor.close()
    
    @staticmethod
    def get_top_skills():
        return Skill.get_all_skills()

class LoginHistory:
    @staticmethod
    def record_attempt(email, success, user_id=None, ip_address=None, user_agent=None):
        db = get_db()
        cursor = db.cursor()

        try:
            cursor.execute("""
                INSERT INTO login_history (user_id, email, success, ip_address, user_agent)
                VALUES (%s, %s, %s, %s, %s)
            """, (user_id, email, success, ip_address, user_agent))
            db.commit()
        except Exception as e:
            logging.error(f"Error recording login attempt: {e}")
            db.rollback()
        finally:
            cursor.close()

    @staticmethod
    def update_role(user_id, role):
        db = get_db()
        cursor = db.cursor()
        try:
            cursor.execute(
                "UPDATE users SET role = %s WHERE id = %s",
                (role, user_id),
            )
            db.commit()
            return True
        except Exception as e:
            logging.error(f"Error updating role: {e}")
            db.rollback()
            return False
        finally:
            cursor.close()

    @staticmethod
    def get_by_user(user_id, limit=50):
        cursor = get_db_cursor(dictionary=True)

        try:
            cursor.execute("""
                SELECT id, user_id, email, success, ip_address, user_agent, created_at
                FROM login_history
                WHERE user_id = %s
                ORDER BY created_at DESC
                LIMIT %s
            """, (user_id, limit))
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting login history for user: {e}")
            return []
        finally:
            cursor.close()

    @staticmethod
    def get_all(limit=200):
        cursor = get_db_cursor(dictionary=True)

        try:
            cursor.execute("""
                SELECT id, user_id, email, success, ip_address, user_agent, created_at
                FROM login_history
                ORDER BY created_at DESC
                LIMIT %s
            """, (limit,))
            return cursor.fetchall()
        except Exception as e:
            logging.error(f"Error getting all login history: {e}")
            return []
        finally:
            cursor.close()

class LinkedInData:
    @staticmethod
    def upsert(user_id, headline=None, summary=None, achievements=None, posts=None, raw_json=None):
        db = get_db()
        cursor = db.cursor()

        try:
            cursor.execute("""
                INSERT INTO linkedin_data (user_id, headline, summary, achievements, posts, raw_json)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    headline = VALUES(headline),
                    summary = VALUES(summary),
                    achievements = VALUES(achievements),
                    posts = VALUES(posts),
                    raw_json = VALUES(raw_json)
            """, (
                user_id,
                headline,
                summary,
                json.dumps(achievements) if achievements is not None else None,
                json.dumps(posts) if posts is not None else None,
                json.dumps(raw_json) if raw_json is not None else None,
            ))
            db.commit()
            return True
        except Exception as e:
            logging.error(f"Error upserting LinkedIn data: {e}")
            db.rollback()
            return False
        finally:
            cursor.close()

    @staticmethod
    def get_by_user(user_id):
        cursor = get_db_cursor(dictionary=True)

        try:
            cursor.execute("""
                SELECT headline, summary, achievements, posts, raw_json, updated_at
                FROM linkedin_data
                WHERE user_id = %s
            """, (user_id,))
            row = cursor.fetchone()
            if not row:
                return None

            for key in ("achievements", "posts", "raw_json"):
                val = row.get(key)
                if isinstance(val, str):
                    try:
                        row[key] = json.loads(val)
                    except Exception:
                        row[key] = None if key == "raw_json" else []
                elif val is None:
                    if key in ("achievements", "posts"):
                        row[key] = []
            return row
        except Exception as e:
            logging.error(f"Error getting LinkedIn data: {e}")
            return None
        finally:
            cursor.close()
