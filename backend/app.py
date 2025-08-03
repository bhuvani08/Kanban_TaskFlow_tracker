from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from flask_bcrypt import Bcrypt
from werkzeug.security import generate_password_hash, check_password_hash
from datetime import datetime, timedelta
from functools import wraps
import os
import re
import time
import secrets
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = Flask(__name__)

# Security Configuration
app.config['SECRET_KEY'] = os.getenv('SECRET_KEY', os.urandom(32).hex())
app.config['SQLALCHEMY_DATABASE_URI'] = os.getenv('DATABASE_URL', 'sqlite:///kanban.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', os.urandom(32).hex())
app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(hours=24)
app.config['JWT_TOKEN_LOCATION'] = ['headers']
app.config['JWT_HEADER_NAME'] = 'Authorization'
app.config['JWT_HEADER_TYPE'] = 'Bearer'

# Security headers
@app.after_request
def add_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    response.headers['X-Frame-Options'] = 'DENY'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains'
    response.headers['Content-Security-Policy'] = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:;"
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    response.headers['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=()'
    return response

# Input validation functions
def validate_email(email):
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None

def validate_password(password):
    return len(password) >= 8

def sanitize_input(text):
    if not text:
        return text
    # HTML escape to prevent XSS
    import html
    text = html.escape(str(text))
    # Remove potentially dangerous characters and patterns
    text = re.sub(r'[<>"\']', '', text)
    # Remove script tags and javascript: URLs
    text = re.sub(r'<script[^>]*>.*?</script>', '', text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r'javascript:', '', text, flags=re.IGNORECASE)
    # Remove SQL injection patterns
    text = re.sub(r'(\b(union|select|insert|update|delete|drop|create|alter)\b)', '', text, flags=re.IGNORECASE)
    return text

def validate_file_type(filename):
    """Validate file type for uploads"""
    allowed_extensions = {'.txt', '.pdf', '.doc', '.docx', '.png', '.jpg', '.jpeg', '.gif'}
    return any(filename.lower().endswith(ext) for ext in allowed_extensions)

def validate_file_size(file_size, max_size_mb=10):
    """Validate file size"""
    max_size_bytes = max_size_mb * 1024 * 1024
    return file_size <= max_size_bytes

# Initialize extensions
db = SQLAlchemy(app)
jwt = JWTManager(app)
bcrypt = Bcrypt(app)
CORS(app, origins=['http://localhost:3000'], supports_credentials=True)

# Rate limiting storage
request_counts = {}

# CSRF token storage (in production, use Redis or database)
csrf_tokens = {}

def generate_csrf_token():
    """Generate a secure CSRF token"""
    return secrets.token_urlsafe(32)

def validate_csrf_token(token):
    """Validate CSRF token"""
    return token in csrf_tokens.values()

def csrf_protect(f):
    """CSRF protection decorator"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        # Temporarily disable CSRF protection for development
        # TODO: Re-enable CSRF protection for production
        return f(*args, **kwargs)
    return decorated_function

def rate_limit(max_requests=5, window_seconds=60):
    """Simple rate limiting decorator"""
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            client_ip = request.remote_addr
            current_time = time.time()
            
            # Clean old entries
            if client_ip in request_counts:
                request_counts[client_ip] = [
                    req_time for req_time in request_counts[client_ip] 
                    if current_time - req_time < window_seconds
                ]
            else:
                request_counts[client_ip] = []
            
            # Check rate limit
            if len(request_counts[client_ip]) >= max_requests:
                return jsonify({'error': 'Rate limit exceeded. Please try again later.'}), 429
            
            # Add current request
            request_counts[client_ip].append(current_time)
            
            return f(*args, **kwargs)
        return decorated_function
    return decorator

# Database Models
class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default='contributor')
    avatar = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Relationships
    tasks_created = db.relationship('Task', backref='creator', lazy=True, foreign_keys='Task.creator_id')
    tasks_assigned = db.relationship('Task', backref='assignee', lazy=True, foreign_keys='Task.assignee_id')

class Board(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    visibility = db.Column(db.String(20), default='team')
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'))  # One team per board
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    tasks = db.relationship('Task', backref='board', lazy=True, cascade='all, delete-orphan')
    members = db.relationship('BoardMember', backref='board', lazy=True, cascade='all, delete-orphan')
    team = db.relationship('Team', backref='boards')

class BoardMember(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    board_id = db.Column(db.Integer, db.ForeignKey('board.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    role = db.Column(db.String(20), default='member')  # admin, member
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

class Team(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text)
    color = db.Column(db.String(20), default='blue')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    members = db.relationship('TeamMember', backref='team', lazy=True, cascade='all, delete-orphan')

class TeamMember(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    team_id = db.Column(db.Integer, db.ForeignKey('team.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

class Task(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)
    status = db.Column(db.String(20), default='todo')  # todo, inprogress, done
    priority = db.Column(db.String(20), default='medium')  # low, medium, high
    due_date = db.Column(db.DateTime)
    tags = db.Column(db.JSON)  # Store as JSON array
    position = db.Column(db.Integer, default=0)  # For drag and drop ordering
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Foreign Keys
    board_id = db.Column(db.Integer, db.ForeignKey('board.id'), nullable=False)
    creator_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    assignee_id = db.Column(db.Integer, db.ForeignKey('user.id'))
    
    # Relationships
    comments = db.relationship('Comment', backref='task', lazy=True, cascade='all, delete-orphan')

class Comment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Foreign Keys
    task_id = db.Column(db.Integer, db.ForeignKey('task.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    # Relationships
    user = db.relationship('User', backref='comments')

class Notification(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    type = db.Column(db.String(50), nullable=False)  # task_assigned, task_completed, comment_added, etc.
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    data = db.Column(db.JSON)  # Additional data for the notification
    read = db.Column(db.Boolean, default=False)
    priority = db.Column(db.String(20), default='medium')  # low, medium, high
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Foreign Keys
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    task_id = db.Column(db.Integer, db.ForeignKey('task.id'))  # Optional, for task-related notifications
    
    # Relationships
    user = db.relationship('User', backref='notifications')
    task = db.relationship('Task', backref='notifications')

class FileAttachment(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(255), nullable=False)
    original_filename = db.Column(db.String(255), nullable=False)
    file_path = db.Column(db.String(500), nullable=False)
    file_size = db.Column(db.Integer, nullable=False)  # Size in bytes
    mime_type = db.Column(db.String(100), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Foreign Keys
    task_id = db.Column(db.Integer, db.ForeignKey('task.id'), nullable=False)
    uploaded_by = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    # Relationships
    task = db.relationship('Task', backref='attachments')
    user = db.relationship('User', backref='uploaded_files')

class TimeEntry(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    description = db.Column(db.Text)
    hours = db.Column(db.Float, nullable=False)  # Hours spent (can be decimal)
    minutes = db.Column(db.Integer, default=0)  # Additional minutes
    date = db.Column(db.Date, nullable=False)  # Date when time was logged
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Foreign Keys
    task_id = db.Column(db.Integer, db.ForeignKey('task.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('user.id'), nullable=False)
    
    # Relationships
    task = db.relationship('Task', backref='time_entries')
    user = db.relationship('User', backref='time_logs')

# Helper Functions
def is_user_in_team(user_id, team_id):
    """Check if user is member of team"""
    if not user_id or not team_id:
        return False
    team_member = TeamMember.query.filter_by(user_id=user_id, team_id=team_id).first()
    return team_member is not None

def validate_task_assignment(task, board):
    """Validate if task assignee is still in the board's team"""
    if not task.assignee_id or not board.team_id:
        return True  # No assignee or no team, consider valid
    
    return is_user_in_team(task.assignee_id, board.team_id)

def get_valid_tasks_for_analytics(board_id):
    """Get tasks that have valid assignments for analytics"""
    board = Board.query.get(board_id)
    if not board or not board.team_id:
        return Task.query.filter_by(board_id=board_id).all()
    
    # Get all team member user IDs
    team_member_ids = [tm.user_id for tm in TeamMember.query.filter_by(team_id=board.team_id).all()]
    
    # Return tasks with valid assignees or no assignee
    return Task.query.filter(
        Task.board_id == board_id,
        (Task.assignee_id.is_(None) | Task.assignee_id.in_(team_member_ids))
    ).all()

# Authentication Routes
@app.route('/api/auth/register', methods=['POST'])
@rate_limit(max_requests=3, window_seconds=300)  # 3 attempts per 5 minutes
@csrf_protect
def register():
    data = request.get_json()
    
    if not data or not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing required fields'}), 400
    
    # Check if user already exists
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409
    
    # Hash password
    password_hash = bcrypt.generate_password_hash(data['password']).decode('utf-8')
    
    # Sanitize input data
    sanitized_name = sanitize_input(data['name'])
    sanitized_email = data['email'].lower().strip()  # Email should be normalized
    
    # Validate email format
    if not validate_email(sanitized_email):
        return jsonify({'error': 'Invalid email format'}), 400
    
    # Validate password strength
    if not validate_password(data['password']):
        return jsonify({'error': 'Password must be at least 8 characters long'}), 400
    
    # Create user
    user = User(
        name=sanitized_name,
        email=sanitized_email,
        password_hash=password_hash,
        role=data.get('role', 'contributor'),
        avatar=f"https://ui-avatars.com/api/?name={sanitized_name}&background=random"
    )
    
    db.session.add(user)
    db.session.commit()
    
    # Create access token with string identity
    access_token = create_access_token(identity=str(user.id))
    
    return jsonify({
        'message': 'User registered successfully',
        'access_token': access_token,
        'user': {
            'id': user.id,
            'name': user.name,
            'email': user.email,
            'role': user.role,
            'avatar': user.avatar
        }
    }), 201

@app.route('/api/auth/login', methods=['POST'])
@rate_limit(max_requests=5, window_seconds=300)  # 5 attempts per 5 minutes
@csrf_protect
def login():
    data = request.get_json()
    
    if not data or not data.get('email') or not data.get('password'):
        return jsonify({'error': 'Missing email or password'}), 400
    
    # Sanitize and normalize email
    sanitized_email = data['email'].lower().strip()
    
    # Validate email format
    if not validate_email(sanitized_email):
        return jsonify({'error': 'Invalid email format'}), 400
    
    user = User.query.filter_by(email=sanitized_email).first()
    
    if not user or not check_password_hash(user.password_hash, data['password']):
        return jsonify({'error': 'Invalid email or password'}), 401
    
    # Create access token with string identity
    access_token = create_access_token(identity=str(user.id))
    
    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'user': {
            'id': user.id,
            'name': user.name,
            'email': user.email,
            'role': user.role,
            'avatar': user.avatar
        }
    }), 200

# Board Routes
@app.route('/api/boards', methods=['GET'])
@jwt_required()
def get_boards():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if user.role == 'admin':
        # Admin users can see all boards
        boards = Board.query.all()
    else:
        # Regular users can only see boards where they are members
        member_boards = BoardMember.query.filter_by(user_id=user_id).all()
        board_ids = [mb.board_id for mb in member_boards]
        boards = Board.query.filter(Board.id.in_(board_ids)).all()
    
    return jsonify({
        'boards': [{
            'id': board.id,
            'name': board.name,
            'description': board.description,
            'visibility': board.visibility,
            'team_id': board.team_id,
            'team': {
                'id': board.team.id,
                'name': board.team.name,
                'description': board.team.description,
                'color': board.team.color
            } if board.team_id and board.team else None,
            'created_at': board.created_at.isoformat(),
            'updated_at': board.updated_at.isoformat()
        } for board in boards]
    }), 200

@app.route('/api/boards/<int:board_id>', methods=['GET'])
@jwt_required()
def get_board(board_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    board = Board.query.get_or_404(board_id)
    
    # Admin users can access any board, regular users need to be members
    if user.role != 'admin':
        member = BoardMember.query.filter_by(board_id=board_id, user_id=user_id).first()
        if not member:
            return jsonify({'error': 'Access denied'}), 403
    
    # Get team info
    team = None
    if board.team_id:
        team = Team.query.get(board.team_id)
    
    return jsonify({
        'board': {
            'id': board.id,
            'name': board.name,
            'description': board.description,
            'visibility': board.visibility,
            'team_id': board.team_id,
            'created_at': board.created_at.isoformat(),
            'updated_at': board.updated_at.isoformat(),
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color
            } if team else None
        }
    }), 200

@app.route('/api/boards', methods=['POST'])
@jwt_required()
@csrf_protect
def create_board():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    if not data or not data.get('name'):
        return jsonify({'error': 'Board name is required'}), 400
    
    board = Board(
        name=data['name'],
        description=data.get('description', ''),
        visibility=data.get('visibility', 'team')
    )
    
    db.session.add(board)
    db.session.commit()
    
    # Add creator as admin member
    member = BoardMember(
        board_id=board.id,
        user_id=user_id,
        role='admin'
    )
    
    db.session.add(member)
    
    # Give all users access to the newly created board
    all_users = User.query.all()
    for user in all_users:
        # Skip the creator since we already added them above
        if user.id != user_id:
            # Check if user already has access to this board
            existing_membership = BoardMember.query.filter_by(
                board_id=board.id, 
                user_id=user.id
            ).first()
            
            if not existing_membership:
                # Create board membership for this user
                membership = BoardMember(
                    board_id=board.id,
                    user_id=user.id,
                    role='admin' if user.role == 'admin' else 'member',
                    joined_at=datetime.utcnow()
                )
                db.session.add(membership)
    
    db.session.commit()
    
    return jsonify({
        'message': 'Board created successfully',
        'board': {
            'id': board.id,
            'name': board.name,
            'description': board.description,
            'visibility': board.visibility,
            'created_at': board.created_at.isoformat()
        }
    }), 201

# Task Routes
@app.route('/api/boards/<int:board_id>/tasks', methods=['GET'])
@jwt_required()
def get_tasks(board_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    # Admin users can access any board, regular users need to be members
    if user.role != 'admin':
        member = BoardMember.query.filter_by(board_id=board_id, user_id=user_id).first()
        if not member:
            return jsonify({'error': 'Access denied'}), 403
    
    board = Board.query.get(board_id)
    tasks = Task.query.filter_by(board_id=board_id).order_by(Task.position).all()
    
    # Group tasks by status
    columns = {
        'todo': [],
        'inprogress': [],
        'done': []
    }
    
    for task in tasks:
        # Validate task assignment
        is_valid_assignment = validate_task_assignment(task, board)
        
        task_data = {
            'id': task.id,
            'title': task.title,
            'description': task.description,
            'status': task.status,
            'priority': task.priority,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'tags': task.tags or [],
            'position': task.position,
            'created_at': task.created_at.isoformat(),
            'updated_at': task.updated_at.isoformat(),
            'creator': {
                'id': task.creator.id,
                'name': task.creator.name,
                'avatar': task.creator.avatar
            } if task.creator else None,
            'assignee': {
                'id': task.assignee.id,
                'name': task.assignee.name,
                'avatar': task.assignee.avatar,
                'is_valid': is_valid_assignment
            } if task.assignee else None,
            'has_invalid_assignment': not is_valid_assignment,
            'comments': [{
                'id': comment.id,
                'content': comment.content,
                'created_at': comment.created_at.isoformat(),
                'user': {
                    'id': comment.user.id,
                    'name': comment.user.name,
                    'avatar': comment.user.avatar
                }
            } for comment in task.comments]
        }
        
        columns[task.status].append(task_data)
    
    return jsonify({'columns': columns}), 200

@app.route('/api/boards/<int:board_id>/tasks', methods=['POST'])
@jwt_required()
@csrf_protect
def create_task(board_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    data = request.get_json()
    
    # Admin users can create tasks on any board, regular users need to be members
    if user.role != 'admin':
        member = BoardMember.query.filter_by(board_id=board_id, user_id=user_id).first()
        if not member:
            return jsonify({'error': 'Access denied'}), 403
    
    if not data or not data.get('title'):
        return jsonify({'error': 'Task title is required'}), 400
    
    # Get max position for the status
    max_position = db.session.query(db.func.max(Task.position)).filter_by(
        board_id=board_id, status=data.get('status', 'todo')
    ).scalar() or 0
    
    task = Task(
        title=data['title'],
        description=data.get('description', ''),
        status=data.get('status', 'todo'),
        priority=data.get('priority', 'medium'),
        due_date=datetime.fromisoformat(data['due_date']) if data.get('due_date') else None,
        tags=data.get('tags', []),
        position=max_position + 1,
        board_id=board_id,
        creator_id=user_id,
        assignee_id=data.get('assignee_id')
    )
    
    db.session.add(task)
    db.session.commit()
    
    return jsonify({
        'message': 'Task created successfully',
        'task': {
            'id': task.id,
            'title': task.title,
            'description': task.description,
            'status': task.status,
            'priority': task.priority,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'tags': task.tags,
            'position': task.position,
            'created_at': task.created_at.isoformat()
        }
    }), 201

@app.route('/api/tasks/<int:task_id>', methods=['PUT'])
@jwt_required()
@csrf_protect
def update_task(task_id):
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    data = request.get_json()
    
    task = Task.query.get_or_404(task_id)
    
    # Admin users can update tasks on any board, regular users need to be members
    if user.role != 'admin':
        member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
        if not member:
            return jsonify({'error': 'Access denied'}), 403
    
    # Update task fields
    if 'title' in data:
        task.title = data['title']
    if 'description' in data:
        task.description = data['description']
    if 'status' in data:
        task.status = data['status']
    if 'priority' in data:
        task.priority = data['priority']
    if 'due_date' in data:
        task.due_date = datetime.fromisoformat(data['due_date']) if data['due_date'] else None
    if 'tags' in data:
        task.tags = data['tags']
    if 'assignee_id' in data:
        task.assignee_id = data['assignee_id']
    
    task.updated_at = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': 'Task updated successfully',
        'task': {
            'id': task.id,
            'title': task.title,
            'description': task.description,
            'status': task.status,
            'priority': task.priority,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'tags': task.tags,
            'updated_at': task.updated_at.isoformat()
        }
    }), 200

@app.route('/api/tasks/<int:task_id>', methods=['GET'])
@jwt_required()
def get_task(task_id):
    user_id = int(get_jwt_identity())
    
    task = Task.query.get_or_404(task_id)
    
    # Check if user is member of board
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    # Get assignee details
    assignee = None
    if task.assignee_id:
        assignee_user = User.query.get(task.assignee_id)
        if assignee_user:
            board = Board.query.get(task.board_id)
            is_valid = True
            if board and board.team_id:
                team_member = TeamMember.query.filter_by(team_id=board.team_id, user_id=task.assignee_id).first()
                is_valid = team_member is not None
            
            assignee = {
                'id': assignee_user.id,
                'name': assignee_user.name,
                'avatar': assignee_user.avatar,
                'is_valid': is_valid
            }
    
    # Get comments
    comments = []
    for comment in task.comments:
        comment_user = User.query.get(comment.user_id)
        comments.append({
            'id': comment.id,
            'content': comment.content,
            'created_at': comment.created_at.isoformat(),
            'user': {
                'id': comment_user.id,
                'name': comment_user.name,
                'avatar': comment_user.avatar
            } if comment_user else None
        })
    
    return jsonify({
        'task': {
            'id': task.id,
            'taskId': f'TASK-{task.id:04d}',
            'title': task.title,
            'description': task.description,
            'status': task.status,
            'priority': task.priority,
            'due_date': task.due_date.isoformat() if task.due_date else None,
            'tags': task.tags or [],
            'position': task.position,
            'created_at': task.created_at.isoformat(),
            'updated_at': task.updated_at.isoformat(),
            'board_id': task.board_id,
            'creator_id': task.creator_id,
            'assignee': assignee,
            'comments': comments
        }
    }), 200

@app.route('/api/tasks/<int:task_id>', methods=['DELETE'])
@jwt_required()
def delete_task(task_id):
    user_id = int(get_jwt_identity())
    
    task = Task.query.get_or_404(task_id)
    
    # Check if user is member of board
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    db.session.delete(task)
    db.session.commit()
    
    return jsonify({'message': 'Task deleted successfully'}), 200

@app.route('/api/tasks/move', methods=['POST'])
@jwt_required()
def move_task():
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    if not data or 'task_id' not in data or 'source' not in data or 'destination' not in data:
        return jsonify({'error': 'Missing required fields'}), 400
    
    task = Task.query.get_or_404(data['task_id'])
    
    # Check if user is member of board
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    source = data['source']
    destination = data['destination']
    
    # Update task status and position
    task.status = destination['droppableId']
    task.position = destination['index']
    task.updated_at = datetime.utcnow()
    
    # Reorder other tasks in the destination column
    tasks_in_dest = Task.query.filter_by(
        board_id=task.board_id, 
        status=destination['droppableId']
    ).filter(Task.id != task.id).order_by(Task.position).all()
    
    for i, t in enumerate(tasks_in_dest):
        if i >= destination['index']:
            t.position = i + 1
        else:
            t.position = i
    
    db.session.commit()
    
    return jsonify({'message': 'Task moved successfully'}), 200

# Comment Routes
@app.route('/api/tasks/<int:task_id>/comments', methods=['POST'])
@jwt_required()
@csrf_protect
def add_comment(task_id):
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    task = Task.query.get_or_404(task_id)
    
    # Check if user is member of board
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    if not data or not data.get('content'):
        return jsonify({'error': 'Comment content is required'}), 400
    
    comment = Comment(
        content=data['content'],
        task_id=task_id,
        user_id=user_id
    )
    
    db.session.add(comment)
    db.session.commit()
    
    return jsonify({
        'message': 'Comment added successfully',
        'comment': {
            'id': comment.id,
            'content': comment.content,
            'created_at': comment.created_at.isoformat(),
            'user': {
                'id': comment.user.id,
                'name': comment.user.name,
                'avatar': comment.user.avatar
            }
        }
    }), 201

@app.route('/api/comments/<int:comment_id>', methods=['PUT'])
@jwt_required()
def update_comment(comment_id):
    user_id = int(get_jwt_identity())
    data = request.get_json()
    
    if not data or not data.get('content'):
        return jsonify({'error': 'Comment content is required'}), 400
    
    comment = Comment.query.get_or_404(comment_id)
    
    # Check if user is the comment author or board member
    task = Task.query.get(comment.task_id)
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    comment.content = data['content']
    db.session.commit()
    
    return jsonify({
        'message': 'Comment updated successfully',
        'comment': {
            'id': comment.id,
            'content': comment.content,
            'created_at': comment.created_at.isoformat(),
            'user': {
                'id': comment.user.id,
                'name': comment.user.name,
                'avatar': comment.user.avatar
            }
        }
    }), 200

@app.route('/api/comments/<int:comment_id>', methods=['DELETE'])
@jwt_required()
def delete_comment(comment_id):
    user_id = int(get_jwt_identity())
    
    comment = Comment.query.get_or_404(comment_id)
    
    # Check if user is the comment author or board member
    task = Task.query.get(comment.task_id)
    member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    db.session.delete(comment)
    db.session.commit()
    
    return jsonify({'message': 'Comment deleted successfully'}), 200

# Notification Routes
@app.route('/api/notifications', methods=['GET'])
@jwt_required()
def get_notifications():
    user_id = int(get_jwt_identity())
    
    notifications = Notification.query.filter_by(user_id=user_id).order_by(Notification.created_at.desc()).all()
    
    return jsonify({
        'notifications': [{
            'id': notification.id,
            'type': notification.type,
            'title': notification.title,
            'message': notification.message,
            'data': notification.data,
            'read': notification.read,
            'priority': notification.priority,
            'created_at': notification.created_at.isoformat(),
            'task_id': notification.task_id
        } for notification in notifications]
    }), 200

@app.route('/api/notifications/<int:notification_id>/read', methods=['PUT'])
@jwt_required()
def mark_notification_read(notification_id):
    user_id = int(get_jwt_identity())
    
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if not notification:
        return jsonify({'error': 'Notification not found'}), 404
    
    notification.read = True
    db.session.commit()
    
    return jsonify({'message': 'Notification marked as read'}), 200

@app.route('/api/notifications/read-all', methods=['PUT'])
@jwt_required()
def mark_all_notifications_read():
    user_id = int(get_jwt_identity())
    
    Notification.query.filter_by(user_id=user_id, read=False).update({'read': True})
    db.session.commit()
    
    return jsonify({'message': 'All notifications marked as read'}), 200

@app.route('/api/notifications/<int:notification_id>', methods=['DELETE'])
@jwt_required()
def delete_notification(notification_id):
    user_id = int(get_jwt_identity())
    
    notification = Notification.query.filter_by(id=notification_id, user_id=user_id).first()
    if not notification:
        return jsonify({'error': 'Notification not found'}), 404
    
    db.session.delete(notification)
    db.session.commit()
    
    return jsonify({'message': 'Notification deleted'}), 200

# User Routes
@app.route('/api/users', methods=['GET'])
@jwt_required()
def get_users():
    users = User.query.all()
    
    return jsonify({
        'users': [{
            'id': user.id,
            'name': user.name,
            'email': user.email,
            'role': user.role,
            'avatar': user.avatar
        } for user in users]
    }), 200

# Team Routes
@app.route('/api/teams', methods=['GET'])
@jwt_required()
def get_teams():
    try:
        teams = Team.query.all()
        return jsonify({
            'teams': [
                {
                    'id': team.id,
                    'name': team.name,
                    'description': team.description,
                    'color': team.color,
                    'member_count': len(team.members),
                    'members': [
                        {
                            'id': member.user_id,
                            'name': User.query.get(member.user_id).name if User.query.get(member.user_id) else 'Unknown User',
                            'email': User.query.get(member.user_id).email if User.query.get(member.user_id) else 'unknown@example.com'
                        }
                        for member in team.members
                    ],
                    'created_at': team.created_at.isoformat() if team.created_at else None,
                    'updated_at': team.updated_at.isoformat() if team.updated_at else None
                }
                for team in teams
            ]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/teams/<int:team_id>', methods=['GET'])
@jwt_required()
def get_team(team_id):
    try:
        team = db.session.get(Team, team_id)
        if not team:
            return jsonify({'error': 'Team not found'}), 404
        
        # Use direct query instead of relationship to ensure we get the data
        team_members = TeamMember.query.filter_by(team_id=team_id).all()
        print(f"DEBUG: Found {len(team_members)} team members for team {team_id}")
        
        members_list = []
        for member in team_members:
            user = db.session.get(User, member.user_id)
            if user:
                members_list.append({
                    'id': member.user_id,
                    'name': user.name,
                    'email': user.email
                })
                print(f"DEBUG: Added user {user.name} (ID: {user.id}) to team")
            else:
                print(f"DEBUG: User with ID {member.user_id} not found")
        
        return jsonify({
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color,
                'member_count': len(team_members),
                'members': members_list,
                'created_at': team.created_at.isoformat() if team.created_at else None,
                'updated_at': team.updated_at.isoformat() if team.updated_at else None
            }
        }), 200
    except Exception as e:
        print(f"DEBUG: Error in get_team: {str(e)}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/teams', methods=['POST'])
@jwt_required()
def create_team():
    try:
        data = request.get_json()
        current_user_id = int(get_jwt_identity())
        
        # Create team
        team = Team(
            name=data['name'],
            description=data.get('description', ''),
            color=data.get('color', 'blue')
        )
        db.session.add(team)
        db.session.flush()  # Get the team ID
        
        # Add team members (deduplicated)
        unique_user_ids = set()
        for member in data.get('members', []):
            # Handle both user ID (integer) and user object
            if isinstance(member, dict):
                user_id = member.get('id')
            else:
                user_id = member
            
            # Only add if user_id is valid and not already added
            if user_id and user_id not in unique_user_ids:
                unique_user_ids.add(user_id)
                team_member = TeamMember(
                    team_id=team.id,
                    user_id=user_id
                )
                db.session.add(team_member)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Team created successfully',
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color,
                'member_count': len(data.get('members', [])),
                'created_at': team.created_at.isoformat() if team.created_at else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/teams/<int:team_id>', methods=['PUT'])
@jwt_required()
def update_team(team_id):
    try:
        data = request.get_json()
        current_user_id = int(get_jwt_identity())
        
        team = Team.query.get(team_id)
        if not team:
            return jsonify({'error': 'Team not found'}), 404
        
        # Update team details
        team.name = data.get('name', team.name)
        team.description = data.get('description', team.description)
        team.color = data.get('color', team.color)
        
        # Update team members
        if 'members' in data:
            # Remove existing members
            TeamMember.query.filter_by(team_id=team_id).delete()
            
            # Deduplicate members and add new ones
            unique_user_ids = set()
            for member in data['members']:
                # Handle both user ID (integer) and user object
                if isinstance(member, dict):
                    user_id = member.get('id')
                else:
                    user_id = member
                
                # Only add if user_id is valid and not already added
                if user_id and user_id not in unique_user_ids:
                    unique_user_ids.add(user_id)
                    team_member = TeamMember(
                        team_id=team_id,
                        user_id=user_id
                    )
                    db.session.add(team_member)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Team updated successfully',
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color,
                'member_count': len(data.get('members', [])),
                'updated_at': team.updated_at.isoformat() if team.updated_at else None
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/teams/<int:team_id>', methods=['DELETE'])
@jwt_required()
def delete_team(team_id):
    try:
        team = Team.query.get(team_id)
        if not team:
            return jsonify({'error': 'Team not found'}), 404
        
        db.session.delete(team)
        db.session.commit()
        
        return jsonify({'message': 'Team deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Board Settings Routes
@app.route('/api/boards/<int:board_id>/settings', methods=['GET'])
@jwt_required()
def get_board_settings(board_id):
    try:
        board = Board.query.get(board_id)
        if not board:
            return jsonify({'error': 'Board not found'}), 404
        
        return jsonify({
            'board': {
                'id': board.id,
                'name': board.name,
                'description': board.description,
                'visibility': board.visibility,
                'team_id': board.team_id,
                'created_at': board.created_at.isoformat() if board.created_at else None,
                'updated_at': board.updated_at.isoformat() if board.updated_at else None
            }
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/boards/<int:board_id>/settings', methods=['PUT'])
@jwt_required()
def update_board_settings(board_id):
    try:
        data = request.get_json()
        current_user_id = int(get_jwt_identity())
        
        board = Board.query.get(board_id)
        if not board:
            return jsonify({'error': 'Board not found'}), 404
        
        # Update basic settings
        board.name = data.get('name', board.name)
        board.description = data.get('description', board.description)

        # If team was changed, sync team members using current board members
        if 'team_id' in data:
            board.team_id = data['team_id']
            # Gather board members
            board_member_user_ids = [bm.user_id for bm in board.members]
            if board_member_user_ids:
                _sync_team_members(board.team_id, board_member_user_ids)

        db.session.commit()
        
        return jsonify({
            'message': 'Board settings updated successfully',
            'board': {
                'id': board.id,
                'name': board.name,
                'description': board.description,
                'visibility': board.visibility,
                'team_id': board.team_id,
                'updated_at': board.updated_at.isoformat() if board.updated_at else None
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# Analytics Routes
@app.route('/api/boards/<int:board_id>/analytics', methods=['GET'])
@jwt_required()
def get_board_analytics(board_id):
    user_id = int(get_jwt_identity())
    
    # Check if user is member of board
    member = BoardMember.query.filter_by(board_id=board_id, user_id=user_id).first()
    if not member:
        return jsonify({'error': 'Access denied'}), 403
    
    # Get all tasks for task-related metrics (including tasks with invalid assignments)
    all_tasks = Task.query.filter_by(board_id=board_id).all()
    
    # Get valid tasks for user performance metrics (only tasks with valid assignments)
    valid_tasks = get_valid_tasks_for_analytics(board_id)
    
    # Calculate task-related analytics (using all tasks)
    total_tasks = len(all_tasks)
    tasks_by_status = {
        'todo': len([t for t in all_tasks if t.status == 'todo']),
        'inprogress': len([t for t in all_tasks if t.status == 'inprogress']),
        'done': len([t for t in all_tasks if t.status == 'done'])
    }
    
    tasks_by_priority = {
        'low': len([t for t in all_tasks if t.priority == 'low']),
        'medium': len([t for t in all_tasks if t.priority == 'medium']),
        'high': len([t for t in all_tasks if t.priority == 'high'])
    }
    
    # User analytics (only valid assignments)
    user_analytics = {}
    for task in valid_tasks:
        if task.assignee_id:
            user_id = task.assignee_id
            if user_id not in user_analytics:
                user_analytics[user_id] = {
                    'total_tasks': 0,
                    'tasks_by_status': {'todo': 0, 'inprogress': 0, 'done': 0},
                    'tasks_by_priority': {'low': 0, 'medium': 0, 'high': 0}
                }
            
            user_analytics[user_id]['total_tasks'] += 1
            user_analytics[user_id]['tasks_by_status'][task.status] += 1
            user_analytics[user_id]['tasks_by_priority'][task.priority] += 1
    
    # Get user details for analytics
    user_details = {}
    for user_id in user_analytics.keys():
        user = User.query.get(user_id)
        if user:
            user_details[user_id] = {
                'id': user.id,
                'name': user.name,
                'avatar': user.avatar
            }
    
    return jsonify({
        'board_id': board_id,
        'total_tasks': total_tasks,
        'tasks_by_status': tasks_by_status,
        'tasks_by_priority': tasks_by_priority,
        'user_analytics': user_analytics,
        'user_details': user_details
    }), 200

# Admin Routes
@app.route('/api/admin/users', methods=['GET'])
@jwt_required()
def get_all_users_admin():
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    users = User.query.all()
    return jsonify({
        'users': [{
            'id': user.id,
            'name': user.name,
            'email': user.email,
            'role': user.role,
            'avatar': user.avatar,
            'created_at': user.created_at.isoformat() if user.created_at else None
        } for user in users]
    }), 200

@app.route('/api/admin/users/<int:user_id>/role', methods=['PUT'])
@jwt_required()
def update_user_role(user_id):
    admin_id = int(get_jwt_identity())
    admin_user = User.query.get(admin_id)
    
    if not admin_user or admin_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    target_user = User.query.get(user_id)
    if not target_user:
        return jsonify({'error': 'User not found'}), 404
    
    data = request.get_json()
    if not data or 'role' not in data:
        return jsonify({'error': 'Role is required'}), 400
    
    new_role = data['role']
    if new_role not in ['admin', 'contributor']:
        return jsonify({'error': 'Invalid role. Must be admin or contributor'}), 400
    
    # Prevent admin from removing their own admin role
    if target_user.id == admin_id and new_role != 'admin':
        return jsonify({'error': 'Cannot remove your own admin role'}), 400
    
    target_user.role = new_role
    db.session.commit()
    
    return jsonify({
        'message': f'User role updated successfully',
        'user': {
            'id': target_user.id,
            'name': target_user.name,
            'email': target_user.email,
            'role': target_user.role
        }
    }), 200

@app.route('/api/admin/boards', methods=['GET'])
@jwt_required()
def get_all_boards_admin():
    """Get all boards for admin panel"""
    try:
        # Check if user is admin
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user or user.role != 'admin':
            return jsonify({'error': 'Admin privileges required'}), 403
        
        # Get all boards with team information
        boards = Board.query.all()
        boards_data = []
        
        for board in boards:
            # Get task count
            task_count = Task.query.filter_by(board_id=board.id).count()
            
            # Get member count
            member_count = BoardMember.query.filter_by(board_id=board.id).count()
            
            board_data = {
                'id': board.id,
                'name': board.name,
                'description': board.description,
                'visibility': board.visibility,
                'team_id': board.team_id,
                'created_at': board.created_at.isoformat() if board.created_at else None,
                'updated_at': board.updated_at.isoformat() if board.updated_at else None,
                'task_count': task_count,
                'member_count': member_count,
                'team': {
                    'id': board.team.id,
                    'name': board.team.name
                } if board.team else None
            }
            boards_data.append(board_data)
        
        return jsonify({'boards': boards_data}), 200
        
    except Exception as e:
        print(f"Error getting all boards: {e}")
        return jsonify({'error': 'Failed to get boards'}), 500

@app.route('/api/admin/boards/<int:board_id>', methods=['PUT'])
@jwt_required()
def update_board_admin(board_id):
    """Update board settings for admin panel"""
    try:
        # Check if user is admin
        current_user_id = get_jwt_identity()
        user = User.query.get(current_user_id)
        
        if not user or user.role != 'admin':
            return jsonify({'error': 'Admin privileges required'}), 403
        
        # Get board
        board = Board.query.get(board_id)
        if not board:
            return jsonify({'error': 'Board not found'}), 404
        
        data = request.get_json()
        
        # Update board fields
        if 'name' in data:
            board.name = data['name']
        if 'description' in data:
            board.description = data['description']
        if 'visibility' in data:
            board.visibility = data['visibility']
        if 'teamId' in data:
            board.team_id = data['teamId'] if data['teamId'] else None
        
        board.updated_at = datetime.utcnow()
        
        db.session.commit()
        
        return jsonify({
            'message': 'Board updated successfully',
            'board': {
                'id': board.id,
                'name': board.name,
                'description': board.description,
                'visibility': board.visibility,
                'team_id': board.team_id,
                'updated_at': board.updated_at.isoformat()
            }
        }), 200
        
    except Exception as e:
        print(f"Error updating board: {e}")
        db.session.rollback()
        return jsonify({'error': 'Failed to update board'}), 500

@app.route('/api/admin/boards', methods=['POST'])
@jwt_required()
def create_board_admin():
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    data = request.get_json()
    if not data or not data.get('name'):
        return jsonify({'error': 'Board name is required'}), 400
    
    try:
        board = Board(
            name=data['name'],
            description=data.get('description', ''),
            visibility=data.get('visibility', 'team'),
            team_id=data.get('team_id')
        )
        db.session.add(board)
        db.session.commit()
        
        # Give all users access to the newly created board
        all_users = User.query.all()
        for user in all_users:
            # Check if user already has access to this board
            existing_membership = BoardMember.query.filter_by(
                board_id=board.id, 
                user_id=user.id
            ).first()
            
            if not existing_membership:
                # Create board membership for this user
                membership = BoardMember(
                    board_id=board.id,
                    user_id=user.id,
                    role='admin' if user.role == 'admin' else 'member',
                    joined_at=datetime.utcnow()
                )
                db.session.add(membership)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Board created successfully',
            'board': {
                'id': board.id,
                'name': board.name,
                'description': board.description,
                'visibility': board.visibility,
                'team_id': board.team_id,
                'created_at': board.created_at.isoformat() if board.created_at else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/teams', methods=['POST'])
@jwt_required()
def create_team_admin():
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    data = request.get_json()
    if not data or not data.get('name'):
        return jsonify({'error': 'Team name is required'}), 400
    
    try:
        team = Team(
            name=data['name'],
            description=data.get('description', ''),
            color=data.get('color', 'blue')
        )
        db.session.add(team)
        db.session.commit()
        
        return jsonify({
            'message': 'Team created successfully',
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color,
                'created_at': team.created_at.isoformat() if team.created_at else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/teams/<int:team_id>', methods=['PUT'])
@jwt_required()
def update_team_admin(team_id):
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    team = Team.query.get(team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404
    
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    try:
        if 'name' in data:
            team.name = data['name']
        if 'description' in data:
            team.description = data['description']
        if 'color' in data:
            team.color = data['color']
        
        team.updated_at = datetime.utcnow()
        db.session.commit()
        
        return jsonify({
            'message': 'Team updated successfully',
            'team': {
                'id': team.id,
                'name': team.name,
                'description': team.description,
                'color': team.color,
                'updated_at': team.updated_at.isoformat() if team.updated_at else None
            }
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/teams/<int:team_id>', methods=['DELETE'])
@jwt_required()
def delete_team_admin(team_id):
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    team = Team.query.get(team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404
    
    try:
        db.session.delete(team)
        db.session.commit()
        
        return jsonify({'message': 'Team deleted successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/teams/<int:team_id>/members', methods=['POST'])
@jwt_required()
def add_team_member_admin(team_id):
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    team = Team.query.get(team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404
    
    data = request.get_json()
    if not data or not data.get('user_id'):
        return jsonify({'error': 'User ID is required'}), 400
    
    target_user = User.query.get(data['user_id'])
    if not target_user:
        return jsonify({'error': 'User not found'}), 404
    
    # Check if user is already a member
    existing_member = TeamMember.query.filter_by(team_id=team_id, user_id=data['user_id']).first()
    if existing_member:
        return jsonify({'error': 'User is already a member of this team'}), 400
    
    try:
        team_member = TeamMember(team_id=team_id, user_id=data['user_id'])
        db.session.add(team_member)
        db.session.commit()
        
        return jsonify({
            'message': 'User added to team successfully',
            'member': {
                'id': team_member.id,
                'user_id': team_member.user_id,
                'team_id': team_member.team_id,
                'joined_at': team_member.joined_at.isoformat() if team_member.joined_at else None
            }
        }), 201
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

@app.route('/api/admin/teams/<int:team_id>/members/<int:member_id>', methods=['DELETE'])
@jwt_required()
def remove_team_member_admin(team_id, member_id):
    user_id = int(get_jwt_identity())
    current_user = User.query.get(user_id)
    
    if not current_user or current_user.role != 'admin':
        return jsonify({'error': 'Access denied. Admin privileges required.'}), 403
    
    team = Team.query.get(team_id)
    if not team:
        return jsonify({'error': 'Team not found'}), 404
    
    team_member = TeamMember.query.filter_by(team_id=team_id, id=member_id).first()
    if not team_member:
        return jsonify({'error': 'Team member not found'}), 404
    
    try:
        db.session.delete(team_member)
        db.session.commit()
        
        return jsonify({'message': 'User removed from team successfully'}), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500

# CSRF token endpoint
@app.route('/api/csrf-token', methods=['GET'])
def get_csrf_token():
    """Get CSRF token for form protection"""
    token = generate_csrf_token()
    # Store token with a session-based approach for development
    client_id = request.headers.get('X-Client-ID', request.remote_addr)
    csrf_tokens[client_id] = token
    return jsonify({'csrf_token': token})

# Health check
@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Kanban API is running'}), 200

@app.route('/api/test-cors', methods=['GET'])
def test_cors():
    return jsonify({
        'message': 'CORS is working!',
        'origin': request.headers.get('Origin', 'No origin header')
    }), 200

@app.route('/api/tasks/<int:task_id>/attachments', methods=['POST'])
@jwt_required()
@rate_limit(max_requests=10, window_seconds=60)  # 10 uploads per minute
def upload_attachment(task_id):
    user_id = int(get_jwt_identity())
    
    # Check if task exists and user has access
    task = Task.query.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    
    # Check if user has access to the task's board
    board_member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided'}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    # Validate file type
    if not validate_file_type(file.filename):
        return jsonify({'error': 'Invalid file type. Allowed: txt, pdf, doc, docx, png, jpg, jpeg, gif'}), 400
    
    # Validate file size (max 10MB)
    file.seek(0, 2)  # Seek to end
    file_size = file.tell()
    file.seek(0)  # Reset to beginning
    
    if not validate_file_size(file_size, max_size_mb=10):
        return jsonify({'error': 'File too large. Maximum size is 10MB'}), 400
    
    # Create uploads directory if it doesn't exist
    upload_dir = os.path.join(os.path.dirname(__file__), 'uploads', 'attachments')
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename
    import uuid
    if file.filename:
        file_extension = os.path.splitext(file.filename)[1]
        unique_filename = f"{uuid.uuid4()}{file_extension}"
    else:
        unique_filename = f"{uuid.uuid4()}"
    file_path = os.path.join(upload_dir, unique_filename)
    
    try:
        # Save file
        file.save(file_path)
        
        # Create database record
        attachment = FileAttachment(
            filename=unique_filename,
            original_filename=file.filename,
            file_path=file_path,
            file_size=file_size,
            mime_type=file.content_type or 'application/octet-stream',
            task_id=task_id,
            uploaded_by=user_id
        )
        
        db.session.add(attachment)
        db.session.commit()
        
        return jsonify({
            'message': 'File uploaded successfully',
            'attachment': {
                'id': attachment.id,
                'filename': attachment.original_filename,
                'file_size': attachment.file_size,
                'mime_type': attachment.mime_type,
                'created_at': attachment.created_at.isoformat(),
                'uploaded_by': user_id
            }
        }), 201
        
    except Exception as e:
        # Clean up file if database save fails
        if os.path.exists(file_path):
            os.remove(file_path)
        return jsonify({'error': str(e)}), 500

@app.route('/api/tasks/<int:task_id>/attachments', methods=['GET'])
@jwt_required()
def get_task_attachments(task_id):
    user_id = int(get_jwt_identity())
    
    # Check if task exists and user has access
    task = Task.query.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    
    # Check if user has access to the task's board
    board_member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    attachments = FileAttachment.query.filter_by(task_id=task_id).all()
    
    return jsonify({
        'attachments': [{
            'id': attachment.id,
            'filename': attachment.original_filename,
            'file_size': attachment.file_size,
            'mime_type': attachment.mime_type,
            'created_at': attachment.created_at.isoformat(),
            'uploaded_by': attachment.uploaded_by
        } for attachment in attachments]
    }), 200

@app.route('/api/attachments/<int:attachment_id>/download', methods=['GET'])
@jwt_required()
def download_attachment(attachment_id):
    user_id = int(get_jwt_identity())
    
    attachment = FileAttachment.query.get(attachment_id)
    if not attachment:
        return jsonify({'error': 'Attachment not found'}), 404
    
    # Check if user has access to the task
    board_member = BoardMember.query.filter_by(board_id=attachment.task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    if not os.path.exists(attachment.file_path):
        return jsonify({'error': 'File not found on server'}), 404
    
    return send_file(
        attachment.file_path,
        as_attachment=True,
        download_name=attachment.original_filename,
        mimetype=attachment.mime_type
    )

@app.route('/api/attachments/<int:attachment_id>', methods=['DELETE'])
@jwt_required()
def delete_attachment(attachment_id):
    user_id = int(get_jwt_identity())
    
    attachment = FileAttachment.query.get(attachment_id)
    if not attachment:
        return jsonify({'error': 'Attachment not found'}), 404
    
    # Check if user has access to the task
    board_member = BoardMember.query.filter_by(board_id=attachment.task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    try:
        # Delete file from disk
        if os.path.exists(attachment.file_path):
            os.remove(attachment.file_path)
        
        # Delete from database
        db.session.delete(attachment)
        db.session.commit()
        
        return jsonify({'message': 'Attachment deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/tasks/<int:task_id>/time-entries', methods=['POST'])
@jwt_required()
def add_time_entry(task_id):
    user_id = int(get_jwt_identity())
    
    # Check if task exists and user has access
    task = Task.query.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    
    # Check if user has access to the task's board
    board_member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    try:
        # Parse date
        from datetime import datetime
        date_str = data.get('date')
        if not date_str:
            return jsonify({'error': 'Date is required'}), 400
        
        date = datetime.strptime(date_str, '%Y-%m-%d').date()
        
        # Validate hours and minutes
        hours = float(data.get('hours', 0))
        minutes = int(data.get('minutes', 0))
        
        if hours < 0 or minutes < 0:
            return jsonify({'error': 'Hours and minutes must be positive'}), 400
        
        if minutes >= 60:
            return jsonify({'error': 'Minutes must be less than 60'}), 400
        
        # Create time entry
        time_entry = TimeEntry(
            description=data.get('description', ''),
            hours=hours,
            minutes=minutes,
            date=date,
            task_id=task_id,
            user_id=user_id
        )
        
        db.session.add(time_entry)
        db.session.commit()
        
        return jsonify({
            'message': 'Time entry added successfully',
            'time_entry': {
                'id': time_entry.id,
                'description': time_entry.description,
                'hours': time_entry.hours,
                'minutes': time_entry.minutes,
                'date': time_entry.date.isoformat(),
                'created_at': time_entry.created_at.isoformat(),
                'user_id': time_entry.user_id
            }
        }), 201
        
    except ValueError as e:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/tasks/<int:task_id>/time-entries', methods=['GET'])
@jwt_required()
def get_task_time_entries(task_id):
    user_id = int(get_jwt_identity())
    
    # Check if task exists and user has access
    task = Task.query.get(task_id)
    if not task:
        return jsonify({'error': 'Task not found'}), 404
    
    # Check if user has access to the task's board
    board_member = BoardMember.query.filter_by(board_id=task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    time_entries = TimeEntry.query.filter_by(task_id=task_id).order_by(TimeEntry.date.desc(), TimeEntry.created_at.desc()).all()
    
    # Calculate total time
    total_hours = sum(entry.hours for entry in time_entries)
    total_minutes = sum(entry.minutes for entry in time_entries)
    
    # Convert excess minutes to hours
    total_hours += total_minutes // 60
    total_minutes = total_minutes % 60
    
    return jsonify({
        'time_entries': [{
            'id': entry.id,
            'description': entry.description,
            'hours': entry.hours,
            'minutes': entry.minutes,
            'date': entry.date.isoformat(),
            'created_at': entry.created_at.isoformat(),
            'user_id': entry.user_id
        } for entry in time_entries],
        'total_time': {
            'hours': total_hours,
            'minutes': total_minutes
        }
    }), 200

@app.route('/api/time-entries/<int:entry_id>', methods=['PUT'])
@jwt_required()
def update_time_entry(entry_id):
    user_id = int(get_jwt_identity())
    
    time_entry = TimeEntry.query.get(entry_id)
    if not time_entry:
        return jsonify({'error': 'Time entry not found'}), 404
    
    # Check if user has access to the task
    board_member = BoardMember.query.filter_by(board_id=time_entry.task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400
    
    try:
        if 'description' in data:
            time_entry.description = data['description']
        
        if 'hours' in data:
            hours = float(data['hours'])
            if hours < 0:
                return jsonify({'error': 'Hours must be positive'}), 400
            time_entry.hours = hours
        
        if 'minutes' in data:
            minutes = int(data['minutes'])
            if minutes < 0 or minutes >= 60:
                return jsonify({'error': 'Minutes must be between 0 and 59'}), 400
            time_entry.minutes = minutes
        
        if 'date' in data:
            from datetime import datetime
            date = datetime.strptime(data['date'], '%Y-%m-%d').date()
            time_entry.date = date
        
        db.session.commit()
        
        return jsonify({
            'message': 'Time entry updated successfully',
            'time_entry': {
                'id': time_entry.id,
                'description': time_entry.description,
                'hours': time_entry.hours,
                'minutes': time_entry.minutes,
                'date': time_entry.date.isoformat(),
                'created_at': time_entry.created_at.isoformat(),
                'user_id': time_entry.user_id
            }
        }), 200
        
    except ValueError as e:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/time-entries/<int:entry_id>', methods=['DELETE'])
@jwt_required()
def delete_time_entry(entry_id):
    user_id = int(get_jwt_identity())
    
    time_entry = TimeEntry.query.get(entry_id)
    if not time_entry:
        return jsonify({'error': 'Time entry not found'}), 404
    
    # Check if user has access to the task
    board_member = BoardMember.query.filter_by(board_id=time_entry.task.board_id, user_id=user_id).first()
    if not board_member:
        return jsonify({'error': 'Access denied'}), 403
    
    try:
        db.session.delete(time_entry)
        db.session.commit()
        
        return jsonify({'message': 'Time entry deleted successfully'}), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

def _sync_team_members(team_id, user_ids):
    """Ensure TeamMember table exactly reflects *user_ids* for *team_id*.
    Idempotent – will remove extras and add missing ones."""
    # Remove users that are no longer in the list
    TeamMember.query.filter(TeamMember.team_id == team_id, ~TeamMember.user_id.in_(user_ids)).delete(synchronize_session=False)
    # Add missing users
    existing_user_ids = {tm.user_id for tm in TeamMember.query.filter_by(team_id=team_id).all()}
    for uid in user_ids:
        if uid not in existing_user_ids:
            db.session.add(TeamMember(team_id=team_id, user_id=uid))

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=True, host='0.0.0.0', port=5000) 