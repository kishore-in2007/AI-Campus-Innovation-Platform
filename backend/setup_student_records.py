#!/usr/bin/env python3
"""
Setup script for student records database tables
"""
import sys
import os

# Add backend directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app
from db import get_db_cursor

def setup_student_records():
    """Setup student records tables"""
    
    with app.app_context():
        cursor = get_db_cursor()
        
        try:
            # Read and execute the SQL file
            sql_path = os.path.join(os.path.dirname(__file__), "database", "student_records.sql")
            
            with open(sql_path, "r", encoding="utf-8") as f:
                sql_content = f.read()
            
            # Split into individual statements and execute
            statements = sql_content.split(";")
            
            for statement in statements:
                stmt = statement.strip()
                if stmt and not stmt.startswith("--"):
                    print(f"Executing: {stmt[:50]}...")
                    cursor.execute(stmt)
            
            cursor.connection.commit()
            print("✅ Student records tables created successfully!")
            
            # Show table info
            tables = ["student_posters", "student_achievements", "poster_likes"]
            for table in tables:
                cursor.execute(f"SELECT COUNT(*) as count FROM {table}")
                count = cursor.fetchone()["count"]
                print(f"📊 {table}: {count} records")
                
        except Exception as e:
            print(f"❌ Error: {e}")
            cursor.connection.rollback()
            return False
        finally:
            cursor.close()
            
        return True

if __name__ == "__main__":
    print("Setting up Student Records Database")
    print("=" * 50)
    
    success = setup_student_records()
    
    if success:
        print("\nStudent records setup completed!")
        print("You can now access student records at:")
        print("  - /api/student-records/student/{id}/records")
        print("  - /api/student-records/posters")
        print("  - /api/student-records/achievements")
    else:
        print("\nSetup failed. Check the error above.")
