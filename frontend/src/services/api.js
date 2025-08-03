const API_BASE_URL = 'http://localhost:5000/api';

// Helper function to get auth token
const getAuthToken = () => {
  return localStorage.getItem('token');
};

// Helper function to set auth token
const setAuthToken = (token) => {
  localStorage.setItem('token', token);
};

// Helper function to remove auth token
const removeAuthToken = () => {
  localStorage.removeItem('token');
};

// Helper function to get CSRF token
const getCSRFToken = () => {
  return localStorage.getItem('csrf_token');
};

// Helper function to set CSRF token
const setCSRFToken = (token) => {
  localStorage.setItem('csrf_token', token);
};

// Helper function to fetch CSRF token (temporarily disabled)
const fetchCSRFToken = async () => {
  // CSRF token fetching temporarily disabled for development
  // TODO: Re-enable CSRF protection for production
  return null;
};

// Helper function for API requests
const apiRequest = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const isStateChanging = ['POST', 'PUT', 'DELETE', 'PATCH'].includes(options.method);
  
  // CSRF token handling temporarily disabled for development
  // TODO: Re-enable CSRF protection for production
  
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers,
    },
    ...options,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    // CSRF retry logic temporarily disabled for development
    // TODO: Re-enable CSRF protection for production
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('API request failed:', error);
    throw error;
  }
};

// Authentication API
export const authAPI = {
  register: async (userData) => {
    const response = await apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    
    if (response.access_token) {
      setAuthToken(response.access_token);
    }
    
    return response;
  },

  login: async (credentials) => {
    const response = await apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    
    if (response.access_token) {
      setAuthToken(response.access_token);
    }
    
    return response;
  },

  logout: () => {
    removeAuthToken();
  },

  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },
};

// Boards API
export const boardsAPI = {
  getBoards: async () => {
    return await apiRequest('/boards');
  },

  getBoard: async (boardId) => {
    return await apiRequest(`/boards/${boardId}`);
  },

  createBoard: async (boardData) => {
    return await apiRequest('/boards', {
      method: 'POST',
      body: JSON.stringify(boardData),
    });
  },
};

// Tasks API
export const tasksAPI = {
  getTasks: async (boardId) => {
    return await apiRequest(`/boards/${boardId}/tasks`);
  },

  getTask: async (taskId) => {
    return await apiRequest(`/tasks/${taskId}`);
  },

  createTask: async (boardId, taskData) => {
    return await apiRequest(`/boards/${boardId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(taskData),
    });
  },

  updateTask: async (taskId, taskData) => {
    return await apiRequest(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(taskData),
    });
  },

  deleteTask: async (taskId) => {
    return await apiRequest(`/tasks/${taskId}`, {
      method: 'DELETE',
    });
  },

  moveTask: async (moveData) => {
    return await apiRequest('/tasks/move', {
      method: 'POST',
      body: JSON.stringify(moveData),
    });
  },
};

// Comments API
export const commentsAPI = {
  addComment: async (taskId, commentData) => {
    return await apiRequest(`/tasks/${taskId}/comments`, {
      method: 'POST',
      body: JSON.stringify(commentData),
    });
  },

  updateComment: async (commentId, commentData) => {
    return await apiRequest(`/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify(commentData),
    });
  },

  deleteComment: async (commentId) => {
    return await apiRequest(`/comments/${commentId}`, {
      method: 'DELETE',
    });
  },
};

// Notifications API
export const notificationsAPI = {
  getNotifications: async () => {
    return await apiRequest('/notifications');
  },

  markAsRead: async (notificationId) => {
    return await apiRequest(`/notifications/${notificationId}/read`, {
      method: 'PUT',
    });
  },

  markAllAsRead: async () => {
    return await apiRequest('/notifications/read-all', {
      method: 'PUT',
    });
  },

  deleteNotification: async (notificationId) => {
    return await apiRequest(`/notifications/${notificationId}`, {
      method: 'DELETE',
    });
  },
};

export const adminAPI = {
  getAllUsers: async () => {
    return await apiRequest('/admin/users');
  },

  getAllBoards: async () => {
    return await apiRequest('/admin/boards');
  },

  updateBoard: async (boardId, boardData) => {
    return await apiRequest(`/admin/boards/${boardId}`, {
      method: 'PUT',
      body: JSON.stringify(boardData),
    });
  },

  updateUserRole: async (userId, role) => {
    return await apiRequest(`/admin/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  },

  createBoard: async (boardData) => {
    return await apiRequest('/admin/boards', {
      method: 'POST',
      body: JSON.stringify(boardData),
    });
  },

  createTeam: async (teamData) => {
    return await apiRequest('/admin/teams', {
      method: 'POST',
      body: JSON.stringify(teamData),
    });
  },

  updateTeam: async (teamId, teamData) => {
    return await apiRequest(`/admin/teams/${teamId}`, {
      method: 'PUT',
      body: JSON.stringify(teamData),
    });
  },

  deleteTeam: async (teamId) => {
    return await apiRequest(`/admin/teams/${teamId}`, {
      method: 'DELETE',
    });
  },

  addTeamMember: async (teamId, userId) => {
    return await apiRequest(`/admin/teams/${teamId}/members`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  },

  removeTeamMember: async (teamId, memberId) => {
    return await apiRequest(`/admin/teams/${teamId}/members/${memberId}`, {
      method: 'DELETE',
    });
  },
};

// Users API
export const usersAPI = {
  getUsers: async () => {
    return await apiRequest('/users');
  },
};

// Teams API
export const teamsAPI = {
  getTeams: async () => {
    return await apiRequest('/teams');
  },

  createTeam: async (teamData) => {
    return await apiRequest('/teams', {
      method: 'POST',
      body: JSON.stringify(teamData),
    });
  },

  updateTeam: async (teamId, teamData) => {
    return await apiRequest(`/teams/${teamId}`, {
      method: 'PUT',
      body: JSON.stringify(teamData),
    });
  },

  deleteTeam: async (teamId) => {
    return await apiRequest(`/teams/${teamId}`, {
      method: 'DELETE',
    });
  },
};

// Board Settings API
export const boardSettingsAPI = {
  getBoardSettings: async (boardId) => {
    return await apiRequest(`/boards/${boardId}/settings`);
  },

  updateBoardSettings: async (boardId, settingsData) => {
    return await apiRequest(`/boards/${boardId}/settings`, {
      method: 'PUT',
      body: JSON.stringify(settingsData),
    });
  },
};

// Analytics API
export const analyticsAPI = {
  getBoardAnalytics: async (boardId) => {
    return await apiRequest(`/boards/${boardId}/analytics`);
  },
};

// Attachments API
export const attachmentsAPI = {
  uploadAttachment: async (taskId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }
    
    return await apiRequest(`/tasks/${taskId}/attachments`, {
      method: 'POST',
      body: formData,
      headers: {
        'Authorization': `Bearer ${token}`,
        // Don't set Content-Type for FormData, let browser set it
      },
    });
  },

  getTaskAttachments: async (taskId) => {
    return await apiRequest(`/tasks/${taskId}/attachments`);
  },

  downloadAttachment: async (attachmentId) => {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await fetch(`${API_BASE_URL}/attachments/${attachmentId}/download`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Return the blob directly for binary files
    return await response.blob();
  },

  deleteAttachment: async (attachmentId) => {
    return await apiRequest(`/attachments/${attachmentId}`, {
      method: 'DELETE',
    });
  },
};

// Time Tracking API
export const timeTrackingAPI = {
  addTimeEntry: async (taskId, timeData) => {
    return await apiRequest(`/tasks/${taskId}/time-entries`, {
      method: 'POST',
      body: JSON.stringify(timeData),
    });
  },

  getTaskTimeEntries: async (taskId) => {
    return await apiRequest(`/tasks/${taskId}/time-entries`);
  },

  updateTimeEntry: async (entryId, timeData) => {
    return await apiRequest(`/time-entries/${entryId}`, {
      method: 'PUT',
      body: JSON.stringify(timeData),
    });
  },

  deleteTimeEntry: async (entryId) => {
    return await apiRequest(`/time-entries/${entryId}`, {
      method: 'DELETE',
    });
  },
};

const api = {
  auth: authAPI,
  boards: boardsAPI,
  tasks: tasksAPI,
  comments: commentsAPI,
  users: usersAPI,
  teams: teamsAPI,
  boardSettings: boardSettingsAPI,
  analytics: analyticsAPI,
  attachments: attachmentsAPI,
  timeTracking: timeTrackingAPI,
};

export default api; 