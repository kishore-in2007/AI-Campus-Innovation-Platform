#!/usr/bin/env python3
"""
Script to reset and recreate the connections table
"""
import sys
import os

# Add the backend directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app import app
from db import get_db_cursor

def reset_connections_table():
    """Drop and recreate the connections table"""
    
    with app.app_context():
        cursor = get_db_cursor()
        
        try:
            # Drop the table if it exists
            print("Dropping existing connections table...")
            cursor.execute("DROP TABLE IF EXISTS connections")
            
            # Create the table with proper structure
            print("Creating connections table...")
            create_table_sql = """
            CREATE TABLE connections (
                id INT PRIMARY KEY AUTO_INCREMENT,
                requester_id INT NOT NULL,
                receiver_id INT NOT NULL,
                status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                
                -- Ensure unique connection pairs
                UNIQUE KEY unique_connection_pair (requester_id, receiver_id),
                
                -- Foreign key constraints
                FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
                
                -- Indexes for performance
                INDEX idx_requester_id (requester_id),
                INDEX idx_receiver_id (receiver_id),
                INDEX idx_status (status),
                INDEX idx_created_at (created_at)
            )
            """
            cursor.execute(create_table_sql)
            
            # Commit the changes
            cursor.connection.commit()
            
            print("✅ Connections table recreated successfully!")
            
            # Show the table structure
            cursor.execute("DESCRIBE connections")
            columns = cursor.fetchall()
            print("\nTable structure:")
            for col in columns:
                print(f"  {col}")
                
            # Insert sample data
            print("\nInserting sample data...")
            cursor.execute("""
                INSERT INTO connections (requester_id, receiver_id, status) VALUES
                (1, 2, 'pending'),
                (5, 1, 'pending')
            """)
            cursor.connection.commit()
            
            # Show the data
            cursor.execute("SELECT * FROM connections")
            data = cursor.fetchall()
            print("\nSample data:")
            for row in data:
                print(f"  {row}")
                
            print("\n🎉 Connections table reset completed!")
            
        except Exception as e:
            print(f"❌ Error: {e}")
            cursor.connection.rollback()
            return False
        finally:
            cursor.close()
            
        return True

if __name__ == "__main__":
    print("🔄 Resetting Connections Table")
    print("=" * 40)
    
    success = reset_connections_table()
    
    if success:
        print("\n✅ Success! You can now test the connection functionality.")
    else:
        print("\n❌ Failed to reset connections table.")
