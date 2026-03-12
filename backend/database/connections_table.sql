-- Drop existing connections table if it exists
DROP TABLE IF EXISTS connections;

-- Create connections table (LinkedIn-style network)
CREATE TABLE connections (
    id INT PRIMARY KEY AUTO_INCREMENT,
    requester_id INT NOT NULL,
    receiver_id INT NOT NULL,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    -- Ensure unique connection pairs (no duplicate connections)
    UNIQUE KEY unique_connection_pair (requester_id, receiver_id),
    
    -- Foreign key constraints
    FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE,
    
    -- Indexes for better performance
    INDEX idx_requester_id (requester_id),
    INDEX idx_receiver_id (receiver_id),
    INDEX idx_status (status),
    INDEX idx_created_at (created_at)
);

-- Insert sample data (optional)
INSERT INTO connections (requester_id, receiver_id, status) VALUES
(1, 2, 'pending'),
(5, 1, 'pending');

-- Show table structure
DESCRIBE connections;
