


























































-- Student Records Database Schema
-- Add tables for posters and achievements

-- Drop existing tables if they exist
DROP TABLE IF EXISTS student_posters;
DROP TABLE IF EXISTS student_achievements;

-- Student Posters table
CREATE TABLE student_posters (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    poster_image VARCHAR(255),
    category ENUM('academic', 'research', 'project', 'competition', 'workshop', 'other') DEFAULT 'project',
    tags VARCHAR(500),
    likes_count INT DEFAULT 0,
    views_count INT DEFAULT 0,
    status ENUM('draft', 'published', 'archived') DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Indexes for performance
    INDEX idx_user_id (user_id),
    INDEX idx_category (category),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at),
    INDEX idx_likes_count (likes_count)
);

-- Student Achievements table
CREATE TABLE student_achievements (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    achievement_type ENUM('academic', 'competition', 'research', 'leadership', 'technical', 'extracurricular', 'other') DEFAULT 'academic',
    achievement_date DATE,
    certificate_image VARCHAR(255),
    organization VARCHAR(200),
    level ENUM('bronze', 'silver', 'gold', 'platinum') DEFAULT 'bronze',
    points INT DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Foreign key constraint
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Indexes for performance
    INDEX idx_user_id (user_id),
    INDEX idx_type (achievement_type),
    INDEX idx_level (level),
    INDEX idx_featured (is_featured),
    INDEX idx_achievement_date (achievement_date)
);

-- Poster likes table
CREATE TABLE poster_likes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    poster_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Unique constraint (one like per user per poster)
    UNIQUE KEY unique_like (poster_id, user_id),
    
    -- Foreign key constraints
    FOREIGN KEY (poster_id) REFERENCES student_posters(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Indexes
    INDEX idx_poster_id (poster_id),
    INDEX idx_user_id (user_id)
);

-- Insert sample data
INSERT INTO student_posters (user_id, title, description, category, tags, status) VALUES
(1, 'Machine Learning in Healthcare', 'Developed an AI model for early disease detection using deep learning techniques.', 'research', 'machine learning, healthcare, AI, deep learning', 'published'),
(1, 'Web Development Competition', 'Won first place in inter-collegiate web development hackathon.', 'competition', 'web dev, hackathon, competition, winner', 'published'),
(2, 'Cloud Architecture Design', 'Designed scalable cloud infrastructure for enterprise applications.', 'project', 'cloud, architecture, AWS, scalability', 'published'),
(3, 'Research Paper Publication', 'Published research paper on renewable energy systems in international journal.', 'academic', 'research, renewable energy, publication', 'published');

INSERT INTO student_achievements (user_id, title, description, achievement_type, achievement_date, organization, level, points, is_featured) VALUES
(1, 'Academic Excellence', 'Maintained 9.5 GPA throughout Computer Science program', 'academic', '2024-05-15', 'CITIL Engineering College', 'gold', 100, TRUE),
(1, 'Hackathon Winner', 'First place in National Web Development Competition', 'competition', '2024-03-20', 'Tech Innovation Summit', 'gold', 50, TRUE),
(2, 'Research Publication', 'Published 3 papers in peer-reviewed journals', 'research', '2024-02-10', 'IEEE Publications', 'platinum', 150, TRUE),
(3, 'Leadership Award', 'Led student mentorship program for 50+ students', 'leadership', '2024-01-25', 'Student Affairs Council', 'silver', 75, FALSE);

-- Show table structures
DESCRIBE student_posters;
DESCRIBE student_achievements;
DESCRIBE poster_likes;
