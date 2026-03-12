from flask import Blueprint, request, jsonify
from models import User, Skill, LoginHistory  # Added Skill import
import jwt
from functools import wraps
from datetime import datetime, timedelta
from config import Config

auth_bp = Blueprint('auth', __name__)

def _get_request_data():
    """Safely read JSON or form data."""
    data = request.get_json(silent=True)
    if data is None:
        data = request.form.to_dict()
    return data or {}

def generate_token(user_id, role):
    """Generate JWT token"""
    payload = {
        'user_id': user_id,
        'role': role,
        'exp': datetime.utcnow() + Config.JWT_ACCESS_TOKEN_EXPIRES
    }
    return jwt.encode(payload, Config.JWT_SECRET_KEY, algorithm='HS256')

def token_required(f):
    """Decorator to require valid JWT token"""
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            if auth_header.startswith('Bearer '):
                token = auth_header.split(' ')[1]
        
        if not token:
            return jsonify({'message': 'Token is missing'}), 401
        
        try:
            data = jwt.decode(token, Config.JWT_SECRET_KEY, algorithms=['HS256'])
            current_user = User.find_by_id(data['user_id'])
            if not current_user:
                return jsonify({'message': 'Invalid token'}), 401
        except jwt.ExpiredSignatureError:
            return jsonify({'message': 'Token has expired'}), 401
        except jwt.InvalidTokenError:
            return jsonify({'message': 'Invalid token'}), 401
        
        return f(current_user, *args, **kwargs)
    
    return decorated

def role_required(allowed_roles):
    """Decorator to require specific role"""
    def decorator(f):
        @wraps(f)
        def decorated_function(current_user, *args, **kwargs):
            if current_user['role'] not in allowed_roles:
                return jsonify({'message': 'Access forbidden: insufficient permissions'}), 403
            return f(current_user, *args, **kwargs)
        return decorated_function
    return decorator

@auth_bp.route('/register', methods=['POST'])
def register():
    """Register a new user"""
    data = _get_request_data()
    
    # Validate required fields
    required_fields = ['name', 'email', 'password']
    if not all(field in data for field in required_fields):
        return jsonify({'message': 'Missing required fields'}), 400

    data['email'] = data['email'].strip().lower()
    
    # Check if user already exists
    existing_user = User.find_by_email(data['email'])
    if existing_user:
        return jsonify({'message': 'Email already registered'}), 409
    
    # Create user
    user_id = User.create(
        name=data['name'],
        email=data['email'],
        password=data['password'],
        role=data.get('role', 'student'),
        college=data.get('college'),
        bio=data.get('bio'),
        linkedin_url=data.get('linkedin_url') or data.get('linkedinUrl'),
        instagram_url=data.get('instagram_url') or data.get('instagramUrl'),
        facebook_url=data.get('facebook_url') or data.get('facebookUrl'),
        phone=data.get('phone')
    )
    
    if user_id:
        return jsonify({
            'message': 'User registered successfully',
            'user_id': user_id
        }), 201
    else:
        return jsonify({'message': 'Registration failed'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    data = _get_request_data()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'message': 'Email and password required'}), 400

    data['email'] = data['email'].strip().lower()
    
    ip_address = request.headers.get('X-Forwarded-For', request.remote_addr)
    if ip_address and ',' in ip_address:
        ip_address = ip_address.split(',')[0].strip()
    user_agent = request.headers.get('User-Agent')

    user = User.find_by_email(data['email'])
    
    if not user or not User.verify_password(user['password'], data['password']):
        LoginHistory.record_attempt(
            email=data.get('email'),
            success=False,
            user_id=user['id'] if user else None,
            ip_address=ip_address,
            user_agent=user_agent
        )
        return jsonify({'message': 'Invalid credentials'}), 401
    
    # Generate token
    token = generate_token(user['id'], user['role'])

    LoginHistory.record_attempt(
        email=user['email'],
        success=True,
        user_id=user['id'],
        ip_address=ip_address,
        user_agent=user_agent
    )
    
    return jsonify({
        'message': 'Login successful',
        'token': token,
        'user': {
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'linkedin_url': user.get('linkedin_url'),
            'instagram_url': user.get('instagram_url'),
            'facebook_url': user.get('facebook_url'),
            'phone': user.get('phone')
        }
    }), 200

@auth_bp.route('/login-history', methods=['GET'])
@token_required
def get_login_history(current_user):
    """Get login history for the current user (or all for admin)."""
    limit = request.args.get('limit', 50, type=int)
    if limit < 1:
        limit = 50
    if limit > 200:
        limit = 200

    if current_user['role'] == 'admin':
        requested_user_id = request.args.get('user_id', type=int)
        if requested_user_id:
            history = LoginHistory.get_by_user(requested_user_id, limit=limit)
        else:
            history = LoginHistory.get_all(limit=limit)
    else:
        history = LoginHistory.get_by_user(current_user['id'], limit=limit)

    return jsonify({'history': history}), 200

@auth_bp.route('/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    """Get current user profile"""
    skills = Skill.get_user_skills(current_user['id'])
    from models import LinkedInData
    linkedin = LinkedInData.get_by_user(current_user['id']) or {}
    
    return jsonify({
        'id': current_user['id'],
        'name': current_user['name'],
        'email': current_user['email'],
        'role': current_user['role'],
        'college': current_user['college'],
        'bio': current_user['bio'],
        'linkedin_url': current_user.get('linkedin_url'),
        'instagram_url': current_user.get('instagram_url'),
        'facebook_url': current_user.get('facebook_url'),
        'phone': current_user.get('phone'),
        'linkedin_data': linkedin,
        'skills': skills,
        'profile_completed': current_user.get('profile_completed', False)
    }), 200

@auth_bp.route('/profile', methods=['PUT'])
@token_required
def update_profile(current_user):
    """Update user profile"""
    data = request.json
    
    # Update user info
    user_updated = User.update_profile(current_user['id'], data)
    
    # Update skills if provided
    if 'skills' in data and isinstance(data['skills'], list):
        # Clear existing skills and add new ones
        Skill.add_skills(current_user['id'], data['skills'])
    
    return jsonify({'message': 'Profile updated successfully'}), 200

@auth_bp.route('/skills', methods=['POST'])
@token_required
def add_skills(current_user):
    """Add skills to user profile"""
    data = request.json
    
    if not data or 'skills' not in data:
        return jsonify({'message': 'Skills list required'}), 400
    
    count = Skill.add_skills(current_user['id'], data['skills'])
    
    return jsonify({
        'message': f'Added {count} skills',
        'skills_added': count
    }), 200

@auth_bp.route('/skills/<skill_name>', methods=['DELETE'])
@token_required
def remove_skill(current_user, skill_name):
    """Remove a skill from user profile"""
    removed = Skill.remove_skill(current_user['id'], skill_name)
    
    if removed:
        return jsonify({'message': 'Skill removed successfully'}), 200
    else:
        return jsonify({'message': 'Skill not found'}), 404
