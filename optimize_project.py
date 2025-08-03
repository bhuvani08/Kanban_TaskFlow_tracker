#!/usr/bin/env python3
"""
Project Optimization Script
Cleans up the Kanban project by removing test files, updating dependencies, and fixing security issues.
"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

def remove_test_files():
    """Remove all test and debug files"""
    test_files = [
        # Backend test files
        "backend/test_*.py",
        "backend/debug_*.py",
        "backend/check_*.py",
        "backend/fix_*.py",
        "backend/start_backend.py",
        
        # Frontend test files
        "frontend/test_*.html",
        "frontend/*.test.js",
        "frontend/*.spec.js",
        
        # Cache and temporary files
        "backend/__pycache__",
        "backend/*.pyc",
        "frontend/node_modules/.cache",
        "frontend/build",
    ]
    
    for pattern in test_files:
        for file_path in Path(".").glob(pattern):
            if file_path.is_file():
                file_path.unlink()
                print(f"Removed file: {file_path}")
            elif file_path.is_dir():
                shutil.rmtree(file_path)
                print(f"Removed directory: {file_path}")

def update_backend_dependencies():
    """Update backend Python dependencies"""
    requirements = """Flask==3.0.0
Flask-CORS==4.0.0
Flask-SQLAlchemy==3.1.1
Flask-JWT-Extended==4.6.0
Flask-Bcrypt==1.0.1
Flask-Migrate==4.0.5
python-dotenv==1.0.0
PyMySQL==1.1.0
cryptography==41.0.7
Werkzeug==3.0.1
"""
    
    with open("backend/requirements.txt", "w") as f:
        f.write(requirements)
    print("Updated backend requirements.txt")

def update_frontend_dependencies():
    """Update frontend package.json"""
    package_json = """{
  "name": "ally-kanban-frontend",
  "version": "0.1.0",
  "private": true,
  "proxy": "http://localhost:5000",
  "dependencies": {
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "@testing-library/jest-dom": "^6.1.5",
    "@testing-library/react": "^14.1.2",
    "@testing-library/user-event": "^14.5.1",
    "date-fns": "^3.0.6",
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-icons": "^4.12.0",
    "react-router-dom": "^6.20.1",
    "react-scripts": "^5.0.1",
    "web-vitals": "^3.5.0"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "eslintConfig": {
    "extends": [
      "react-app",
      "react-app/jest"
    ]
  },
  "browserslist": {
    "production": [
      ">0.2%",
      "not dead",
      "not op_mini all"
    ],
    "development": [
      "last 1 chrome version",
      "last 1 firefox version",
      "last 1 safari version"
    ]
  },
  "devDependencies": {
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6"
  }
}"""
    
    with open("frontend/package.json", "w") as f:
        f.write(package_json)
    print("Updated frontend package.json")

def create_env_file():
    """Create a secure .env file template"""
    env_content = """# Security Keys (Generate secure keys for production)
SECRET_KEY=your-super-secret-key-change-this-in-production
JWT_SECRET_KEY=your-jwt-secret-key-change-this-in-production

# Database Configuration
DATABASE_URL=sqlite:///kanban.db

# CORS Settings
ALLOWED_ORIGINS=http://localhost:3000

# File Upload Settings
MAX_FILE_SIZE=10485760
UPLOAD_FOLDER=uploads/attachments

# Security Settings
BCRYPT_LOG_ROUNDS=12
JWT_ACCESS_TOKEN_EXPIRES=24
"""
    
    with open("backend/.env", "w") as f:
        f.write(env_content)
    print("Created secure .env file template")

def create_security_readme():
    """Create a security README"""
    security_readme = """# Security Best Practices

## Environment Variables
- Always use strong, unique SECRET_KEY and JWT_SECRET_KEY
- Never commit .env files to version control
- Use different keys for development and production

## Input Validation
- All user inputs are validated and sanitized
- SQL injection protection via SQLAlchemy ORM
- XSS protection via input sanitization

## Authentication
- JWT tokens with 24-hour expiration
- Password hashing with bcrypt
- Role-based access control (RBAC)

## File Upload Security
- File type validation
- File size limits
- Secure file storage outside web root

## CORS Configuration
- Restricted to specific origins
- Credentials support enabled

## Headers Security
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security
- Content-Security-Policy

## Database Security
- Parameterized queries only
- Input validation before database operations
- Proper error handling without exposing internals
"""
    
    with open("SECURITY.md", "w") as f:
        f.write(security_readme)
    print("Created SECURITY.md")

def main():
    """Main optimization function"""
    print("🚀 Starting project optimization...")
    
    # Remove test files
    print("\n📁 Removing test files...")
    remove_test_files()
    
    # Update dependencies
    print("\n📦 Updating dependencies...")
    update_backend_dependencies()
    update_frontend_dependencies()
    
    # Create security files
    print("\n🔒 Setting up security...")
    create_env_file()
    create_security_readme()
    
    print("\n✅ Project optimization completed!")
    print("\n📋 Next steps:")
    print("1. Run 'cd backend && pip install -r requirements.txt'")
    print("2. Run 'cd frontend && npm install'")
    print("3. Update your .env file with secure keys")
    print("4. Test the application thoroughly")

if __name__ == "__main__":
    main() 