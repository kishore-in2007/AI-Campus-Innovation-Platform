# app.py
from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
import logging
from db import close_db, init_db, mysql
from config import Config
from auth import auth_bp
from portfolio_ai import portfolio_bp
from analytics_api import analytics_bp
from chat_api import chat_bp
from network_api import network_bp
from student_records_api import student_records_bp
from linkedin_api import linkedin_bp
from opportunities_api import opportunities_bp
from notifications_api import notifications_bp
from mentor_match_api import mentor_bp

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    # Enable CORS
    CORS(app, origins=Config.CORS_ORIGINS, supports_credentials=True)

    # JWT Manager
    JWTManager(app)

    # Initialize MySQL
    mysql.init_app(app)

    # Register blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(portfolio_bp, url_prefix='/api/portfolio')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(chat_bp, url_prefix='/api/chat')
    app.register_blueprint(network_bp, url_prefix='/api/network')
    app.register_blueprint(student_records_bp, url_prefix='/api/student-records')
    app.register_blueprint(linkedin_bp, url_prefix='/api/linkedin')
    app.register_blueprint(opportunities_bp, url_prefix='/api/opportunities')
    app.register_blueprint(notifications_bp, url_prefix='/api/notifications')
    app.register_blueprint(mentor_bp, url_prefix='/api/mentor')

    # Teardown function for DB
    app.teardown_appcontext(close_db)

    # Health check endpoint
    @app.route('/api/health')
    def health_check():
        return jsonify({'status': 'healthy', 'message': 'Campus Platform API is running'}), 200

    @app.route('/uploads/<path:filename>')
    def serve_uploads(filename):
        return send_from_directory(app.config.get("UPLOAD_FOLDER", "uploads"), filename, as_attachment=False)

    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Resource not found'}), 404

    @app.errorhandler(500)
    def internal_error(error):
        logger.error(f"Internal server error: {error}")
        return jsonify({'error': 'Internal server error'}), 500

    return app


# Create Flask app
app = create_app()

# Initialize database immediately (Flask 2.3 compatible)
with app.app_context():
    try:
        init_db()
        logger.info("Database initialized successfully")
    except Exception as e:
        logger.error(f"Failed to initialize database: {e}")


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
