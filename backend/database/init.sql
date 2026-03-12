-- Create database
CREATE DATABASE IF NOT EXISTS campus_hackathon;
USE campus_hackathon;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('student', 'mentor', 'alumni', 'admin') DEFAULT 'student',
    college VARCHAR(100),
    bio TEXT,
    linkedin_url VARCHAR(255),
    instagram_url VARCHAR(255),
    facebook_url VARCHAR(255),
    phone VARCHAR(20),
    profile_completed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Skills table
CREATE TABLE IF NOT EXISTS skills (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    skill_name VARCHAR(50) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_skill (user_id, skill_name),
    INDEX idx_skills_user_id (user_id)
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    project_file VARCHAR(255),
    project_type ENUM('project', 'poster', 'achievement') DEFAULT 'project',
    original_filename VARCHAR(255),
    file_size BIGINT,
    mime_type VARCHAR(100),
    status ENUM('draft', 'submitted', 'reviewed') DEFAULT 'draft',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_projects_user_id (user_id)
);

-- Student posters table
CREATE TABLE IF NOT EXISTS student_posters (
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
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_student_posters_user_id (user_id),
    INDEX idx_student_posters_category (category),
    INDEX idx_student_posters_status (status),
    INDEX idx_student_posters_created_at (created_at),
    INDEX idx_student_posters_likes_count (likes_count)
);

-- Student achievements table
CREATE TABLE IF NOT EXISTS student_achievements (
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
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_student_achievements_user_id (user_id),
    INDEX idx_student_achievements_type (achievement_type),
    INDEX idx_student_achievements_level (level),
    INDEX idx_student_achievements_featured (is_featured),
    INDEX idx_student_achievements_date (achievement_date)
);

-- Poster likes table
CREATE TABLE IF NOT EXISTS poster_likes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    poster_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_like (poster_id, user_id),
    FOREIGN KEY (poster_id) REFERENCES student_posters(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_poster_likes_poster_id (poster_id),
    INDEX idx_poster_likes_user_id (user_id)
);

-- Hackathons table
CREATE TABLE IF NOT EXISTS hackathons (
    id INT PRIMARY KEY AUTO_INCREMENT,
    created_by INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    organizer VARCHAR(200),
    location VARCHAR(200),
    mode ENUM('online', 'offline', 'hybrid') DEFAULT 'online',
    start_date DATE,
    end_date DATE,
    deadline DATE,
    eligibility TEXT,
    rewards VARCHAR(255),
    prize_breakdown TEXT,
    judging_criteria TEXT,
    mentor_support BOOLEAN DEFAULT FALSE,
    certificates BOOLEAN DEFAULT FALSE,
    internship_opportunities BOOLEAN DEFAULT FALSE,
    past_winners TEXT,
    max_slots INT,
    early_bird_benefits TEXT,
    incentives TEXT,
    contact_email VARCHAR(100),
    application_link VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_hackathons_created_by (created_by),
    INDEX idx_hackathons_deadline (deadline)
);

-- Hackathon applications table
CREATE TABLE IF NOT EXISTS hackathon_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    hackathon_id INT NOT NULL,
    user_id INT NOT NULL,
    full_name VARCHAR(100),
    email VARCHAR(100),
    college VARCHAR(100),
    team_preference VARCHAR(50),
    skill_category VARCHAR(100),
    resume_link VARCHAR(255),
    statement TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_hackathon_application (hackathon_id, user_id),
    FOREIGN KEY (hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_hackathon_applications_hackathon_id (hackathon_id),
    INDEX idx_hackathon_applications_user_id (user_id)
);

-- Internships table
CREATE TABLE IF NOT EXISTS internships (
    id INT PRIMARY KEY AUTO_INCREMENT,
    created_by INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    company VARCHAR(200),
    location VARCHAR(200),
    mode ENUM('onsite', 'remote', 'hybrid') DEFAULT 'onsite',
    start_date DATE,
    end_date DATE,
    deadline DATE,
    stipend VARCHAR(100),
    eligibility TEXT,
    contact_email VARCHAR(100),
    application_link VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_internships_created_by (created_by),
    INDEX idx_internships_deadline (deadline)
);

-- Internship applications table
CREATE TABLE IF NOT EXISTS internship_applications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    internship_id INT NOT NULL,
    user_id INT NOT NULL,
    full_name VARCHAR(100),
    email VARCHAR(100),
    college VARCHAR(100),
    team_preference VARCHAR(50),
    skill_category VARCHAR(100),
    resume_link VARCHAR(255),
    statement TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_internship_application (internship_id, user_id),
    FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_internship_applications_internship_id (internship_id),
    INDEX idx_internship_applications_user_id (user_id)
);

-- Notifications table
CREATE TABLE IF NOT EXISTS notifications (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    hackathon_id INT NULL,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    reminder_type ENUM('D7', 'D3', 'D1', 'INFO') DEFAULT 'INFO',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_hackathon_reminder (user_id, hackathon_id, reminder_type),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (hackathon_id) REFERENCES hackathons(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_id (user_id),
    INDEX idx_notifications_created_at (created_at)
);

-- Mentorship requests table
CREATE TABLE IF NOT EXISTS mentorship_requests (
    id INT PRIMARY KEY AUTO_INCREMENT,
    student_id INT NOT NULL,
    mentor_id INT NOT NULL,
    project_id INT,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (mentor_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL,
    INDEX idx_mentorship_status (status)
);

-- Connections table (LinkedIn-style network)
CREATE TABLE IF NOT EXISTS connections (
    id INT PRIMARY KEY AUTO_INCREMENT,
    requester_id INT NOT NULL,
    receiver_id INT NOT NULL,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_connection_pair (requester_id, receiver_id),
    FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Startup ideas table
CREATE TABLE IF NOT EXISTS startup_ideas (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    seeking_investment BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- AI match predictions table
CREATE TABLE IF NOT EXISTS ai_predictions (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    mentor_match FLOAT,
    startup_match FLOAT,
    investor_match FLOAT,
    predicted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
);

-- Analytics tracking table
CREATE TABLE IF NOT EXISTS analytics (
    id INT PRIMARY KEY AUTO_INCREMENT,
    event_type VARCHAR(50) NOT NULL,
    user_id INT,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- Mentor-student chat messages
CREATE TABLE IF NOT EXISTS chat_messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sender_role ENUM('student', 'mentor', 'alumni', 'admin') NOT NULL,
    sender_name VARCHAR(100),
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_chat_created_at (created_at)
);

-- Login history table
CREATE TABLE IF NOT EXISTS login_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NULL,
    email VARCHAR(100) NOT NULL,
    success BOOLEAN NOT NULL,
    ip_address VARCHAR(45),
    user_agent VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_login_history_user_id (user_id),
    INDEX idx_login_history_email (email)
);

-- LinkedIn analysis data
CREATE TABLE IF NOT EXISTS linkedin_data (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL UNIQUE,
    headline VARCHAR(255),
    summary TEXT,
    achievements JSON,
    posts JSON,
    raw_json JSON,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Project likes and comments
CREATE TABLE IF NOT EXISTS project_likes (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_project_like (project_id, user_id),
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_project_likes_project_id (project_id)
);

CREATE TABLE IF NOT EXISTS project_comments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    project_id INT NOT NULL,
    user_id INT NOT NULL,
    comment_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_project_comments_project_id (project_id)
);
