# Kanban Board Backend API

A comprehensive Flask-based REST API for a modern Kanban board application with advanced features including user authentication, task management, team collaboration, file attachments, time tracking, and analytics.

## 🚀 Features

### 🔐 Authentication & Security
- **JWT-based Authentication**: Secure token-based authentication
- **Password Hashing**: Bcrypt password encryption
- **CSRF Protection**: Cross-site request forgery protection
- **Rate Limiting**: Protection against brute force attacks
- **Input Sanitization**: XSS and SQL injection prevention
- **Security Headers**: Comprehensive security headers implementation
- **File Upload Security**: Type and size validation for attachments

### 👥 User Management
- **User Registration & Login**: Secure user account creation
- **Role-based Access Control**: Admin and contributor roles
- **User Profiles**: Avatar support and user information
- **Team Management**: Create and manage teams with members

### 📋 Board Management
- **Kanban Boards**: Create and manage multiple boards
- **Board Settings**: Customizable board configurations
- **Team Assignment**: Link boards to specific teams
- **Board Analytics**: Performance metrics and insights
- **Board Visibility**: Public and private board options

### 📝 Task Management
- **CRUD Operations**: Create, read, update, delete tasks
- **Drag & Drop**: Real-time task movement between columns
- **Task Assignment**: Assign tasks to team members
- **Priority Levels**: Low, medium, high priority settings
- **Due Dates**: Task deadline management
- **Tags & Labels**: Categorize tasks with custom tags
- **Task Status**: Todo, In Progress, Done workflow

### 💬 Collaboration Features
- **Comments System**: Add comments to tasks
- **Real-time Updates**: Live task status changes
- **Notifications**: Task assignment and completion alerts
- **File Attachments**: Upload and manage task files
- **Search & Filter**: Find tasks and users quickly

### ⏱️ Time Tracking
- **Time Entries**: Log time spent on tasks
- **Time Analytics**: Track productivity and efficiency
- **Time Reports**: Generate time-based reports
- **Billable Hours**: Track billable vs non-billable time

### 📊 Analytics & Reporting
- **Board Analytics**: Task completion rates and trends
- **Team Performance**: Member productivity metrics
- **Time Analytics**: Time tracking insights
- **Custom Reports**: Generate detailed reports

### 🔧 Advanced Features
- **File Management**: Secure file upload and download
- **Search Functionality**: Advanced search across tasks and users
- **Export Options**: Export board data in various formats
- **Calendar Integration**: Task scheduling and deadlines
- **Timeline View**: Visual task timeline representation

## 🛠️ Setup

### Prerequisites
- Python 3.8+
- pip package manager

### Installation

1. **Clone the Repository**:
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

3. **Environment Configuration**:
   Create a `.env` file in the backend directory:
   ```env
   SECRET_KEY=your-super-secret-key-here
   JWT_SECRET_KEY=your-jwt-secret-key-here
   DATABASE_URL=sqlite:///kanban.db
   FLASK_ENV=development
   FLASK_DEBUG=1
   ```

4. **Initialize Database**:
   ```bash
   python -c "from app import app, db; app.app_context().push(); db.create_all()"
   ```

5. **Run the Application**:
   ```bash
   python run.py
   ```

6. **Access the API**:
   - Base URL: `http://localhost:5000`
   - Health Check: `http://localhost:5000/api/health`
   - API Documentation: Available at `/api/health`

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/csrf-token` - Get CSRF token

### Boards
- `GET /api/boards` - Get user's boards
- `POST /api/boards` - Create new board
- `GET /api/boards/<board_id>` - Get specific board
- `PUT /api/boards/<board_id>/settings` - Update board settings
- `GET /api/boards/<board_id>/analytics` - Get board analytics

### Tasks
- `GET /api/boards/<board_id>/tasks` - Get tasks for a board
- `POST /api/boards/<board_id>/tasks` - Create new task
- `GET /api/tasks/<task_id>` - Get specific task
- `PUT /api/tasks/<task_id>` - Update task
- `DELETE /api/tasks/<task_id>` - Delete task
- `POST /api/tasks/move` - Move task between columns

### Comments
- `POST /api/tasks/<task_id>/comments` - Add comment to task
- `PUT /api/comments/<comment_id>` - Update comment
- `DELETE /api/comments/<comment_id>` - Delete comment

### File Attachments
- `POST /api/tasks/<task_id>/attachments` - Upload file attachment
- `GET /api/tasks/<task_id>/attachments` - Get task attachments
- `GET /api/attachments/<attachment_id>/download` - Download attachment
- `DELETE /api/attachments/<attachment_id>` - Delete attachment

### Time Tracking
- `POST /api/tasks/<task_id>/time-entries` - Add time entry
- `GET /api/tasks/<task_id>/time-entries` - Get time entries
- `PUT /api/time-entries/<entry_id>` - Update time entry
- `DELETE /api/time-entries/<entry_id>` - Delete time entry

### Teams
- `GET /api/teams` - Get all teams
- `POST /api/teams` - Create new team
- `GET /api/teams/<team_id>` - Get specific team
- `PUT /api/teams/<team_id>` - Update team
- `DELETE /api/teams/<team_id>` - Delete team

### Users
- `GET /api/users` - Get all users

### Notifications
- `GET /api/notifications` - Get user notifications
- `PUT /api/notifications/<notification_id>/read` - Mark notification as read
- `PUT /api/notifications/read-all` - Mark all notifications as read
- `DELETE /api/notifications/<notification_id>` - Delete notification

### Admin Endpoints
- `GET /api/admin/users` - Get all users (admin only)
- `PUT /api/admin/users/<user_id>/role` - Update user role
- `GET /api/admin/boards` - Get all boards (admin only)
- `POST /api/admin/boards` - Create board (admin only)
- `PUT /api/admin/boards/<board_id>` - Update board (admin only)
- `POST /api/admin/teams` - Create team (admin only)
- `PUT /api/admin/teams/<team_id>` - Update team (admin only)
- `DELETE /api/admin/teams/<team_id>` - Delete team (admin only)
- `POST /api/admin/teams/<team_id>/members` - Add team member (admin only)
- `DELETE /api/admin/teams/<team_id>/members/<member_id>` - Remove team member (admin only)

### System
- `GET /api/health` - Health check endpoint
- `GET /api/test-cors` - CORS test endpoint

## 🗄️ Database Models

### User
- `id` - Primary key
- `name` - User's full name
- `email` - Unique email address
- `password_hash` - Encrypted password
- `role` - User role (admin/contributor)
- `avatar` - Profile picture URL
- `created_at` - Account creation timestamp

### Board
- `id` - Primary key
- `name` - Board name
- `description` - Board description
- `visibility` - Board visibility setting
- `team_id` - Associated team
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### BoardMember
- `id` - Primary key
- `board_id` - Board reference
- `user_id` - User reference
- `role` - Member role (admin/member)
- `joined_at` - Join timestamp

### Team
- `id` - Primary key
- `name` - Team name
- `description` - Team description
- `color` - Team color theme
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### TeamMember
- `id` - Primary key
- `team_id` - Team reference
- `user_id` - User reference
- `joined_at` - Join timestamp

### Task
- `id` - Primary key
- `title` - Task title
- `description` - Task description
- `status` - Current status (todo/inprogress/done)
- `priority` - Priority level (low/medium/high)
- `due_date` - Task deadline
- `tags` - JSON array of tags
- `position` - Drag-and-drop position
- `board_id` - Board reference
- `creator_id` - Task creator
- `assignee_id` - Task assignee
- `created_at` - Creation timestamp
- `updated_at` - Last update timestamp

### Comment
- `id` - Primary key
- `content` - Comment text
- `task_id` - Task reference
- `user_id` - Comment author
- `created_at` - Creation timestamp

### Notification
- `id` - Primary key
- `type` - Notification type
- `title` - Notification title
- `message` - Notification message
- `data` - Additional JSON data
- `read` - Read status
- `priority` - Priority level
- `user_id` - Target user
- `task_id` - Related task (optional)
- `created_at` - Creation timestamp

### FileAttachment
- `id` - Primary key
- `filename` - Stored filename
- `original_filename` - Original filename
- `file_path` - File storage path
- `file_size` - File size in bytes
- `mime_type` - File MIME type
- `task_id` - Task reference
- `uploaded_by` - Uploader user
- `created_at` - Creation timestamp

### TimeEntry
- `id` - Primary key
- `description` - Time entry description
- `hours` - Hours spent (decimal)
- `minutes` - Additional minutes
- `date` - Date of time entry
- `task_id` - Task reference
- `user_id` - User reference
- `created_at` - Creation timestamp

## 🔒 Security Features

### Authentication & Authorization
- JWT token-based authentication
- Password hashing with bcrypt
- Role-based access control
- Protected API endpoints

### Input Validation & Sanitization
- Email format validation
- Password strength requirements
- HTML escaping for XSS prevention
- SQL injection pattern filtering
- Input length and format validation

### Rate Limiting
- Login attempts: 5 per 5 minutes
- Registration attempts: 3 per 5 minutes
- File uploads: 10 per minute
- Configurable rate limits per endpoint

### File Upload Security
- File type validation (txt, pdf, doc, docx, png, jpg, jpeg, gif)
- File size limits (10MB maximum)
- Secure file storage with unique filenames
- MIME type validation

### Security Headers
- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security: max-age=31536000
- Content-Security-Policy: Comprehensive CSP
- Referrer-Policy: strict-origin-when-cross-origin
- Permissions-Policy: Restricted permissions

### CSRF Protection
- CSRF token generation and validation
- Token-based form protection
- Secure token storage

## 🚀 Development

### Running in Development
```bash
python run.py
```

### Database Management
```bash
# Create database tables
python -c "from app import app, db; app.app_context().push(); db.create_all()"

# Reset database
rm instance/kanban.db
python -c "from app import app, db; app.app_context().push(); db.create_all()"
```

### Testing
```bash
# Test backend health
curl http://localhost:5000/api/health

# Test CORS
curl http://localhost:5000/api/test-cors
```

## 🔧 Configuration

### Environment Variables
- `SECRET_KEY`: Flask secret key
- `JWT_SECRET_KEY`: JWT signing key
- `DATABASE_URL`: Database connection string
- `FLASK_ENV`: Environment (development/production)
- `FLASK_DEBUG`: Debug mode (0/1)

### CORS Configuration
- Allowed origins: `http://localhost:3000`
- Credentials support enabled
- Configurable for production deployment

## 📱 Frontend Integration

The backend is designed to work seamlessly with the React frontend:

- **CORS Configuration**: Pre-configured for React development server
- **JWT Authentication**: Token-based auth for frontend
- **Real-time Updates**: WebSocket-ready architecture
- **File Upload**: Secure file handling for frontend
- **Search & Filter**: API endpoints for frontend search functionality

## 🚀 Production Deployment

### Security Considerations
- Use strong, unique secret keys
- Enable HTTPS in production
- Configure proper CORS origins
- Set up database backups
- Monitor rate limiting logs
- Implement proper logging

### Performance Optimization
- Database indexing for queries
- Caching for frequently accessed data
- CDN for file attachments
- Load balancing for high traffic
- Database connection pooling

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in the repository
- Check the API documentation at `/api/health`
- Review the security audit report 