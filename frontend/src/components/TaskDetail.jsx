import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { FiEdit, FiTrash2, FiCalendar, FiClock, FiTag, FiDownload, FiUpload, FiMessageSquare, FiArrowLeft, FiSave, FiX, FiFile } from 'react-icons/fi';
import { format } from 'date-fns';
import { tasksAPI, usersAPI, boardsAPI, commentsAPI, attachmentsAPI } from '../services/api';
import { useBoard } from '../context/BoardContext';
import TimeTracking from './TimeTracking';

const TaskDetail = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { refreshBoardData } = useBoard();
  
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [users, setUsers] = useState([]);
  const [allUsers, setAllUsers] = useState([]); // For creator lookup
  const [board, setBoard] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [editingComment, setEditingComment] = useState(null);
  const [editCommentText, setEditCommentText] = useState('');
  const [uploading, setUploading] = useState(false);
  const [filteredUsers, setFilteredUsers] = useState([]); // New state for filtered assignees
  const [searchTerm, setSearchTerm] = useState(''); // State for search input
  const [showDropdown, setShowDropdown] = useState(false); // State for dropdown visibility

  const loadTask = useCallback(async () => {
    try {
      setLoading(true);
      
      const taskResponse = await tasksAPI.getTask(taskId);
      
      // Load all users for creator lookup
      const allUsersResponse = await usersAPI.getUsers();
      setAllUsers(allUsersResponse.users || []);
      
      // Load team-based members if we have board_id
      if (taskResponse.task.board_id) {
        try {
          // Get board details to find team_id
          const boardResponse = await boardsAPI.getBoard(taskResponse.task.board_id);
          const board = boardResponse.board;
          
          if (board && board.team_id) {
            // Load team members
            const teamResponse = await fetch(`/api/teams/${board.team_id}`, {
              headers: {
                'Authorization': `Bearer ${localStorage.getItem('token')}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (teamResponse.ok) {
              const teamData = await teamResponse.json();
              const teamMembers = teamData.team?.members || [];
              
              // Team members loaded successfully
              
              setUsers(teamMembers);
            } else {
              // Team not found, show no users (only "Unassigned" option)
              setUsers([]);
            }
          } else {
            // No team assigned, show no users (only "Unassigned" option)
            setUsers([]);
          }
        } catch (error) {
          console.error('Failed to load team members:', error);
          // Show no users on error (only "Unassigned" option)
          setUsers([]);
        }
      } else {
        // No board_id, show no users (only "Unassigned" option)
        setUsers([]);
      }
      
      setTask(taskResponse.task);
      
      // Load attachments
      try {
        const attachmentsResponse = await attachmentsAPI.getTaskAttachments(taskId);
        setAttachments(attachmentsResponse.attachments || []);
      } catch (attachmentErr) {
        console.error('Failed to load attachments:', attachmentErr);
        setAttachments([]);
      }
      
      // Load board info if we have the board_id
      if (taskResponse.task.board_id) {
        try {
          const boardResponse = await boardsAPI.getBoard(taskResponse.task.board_id);
          setBoard(boardResponse.board);
        } catch (boardErr) {
          console.error('Failed to load board:', boardErr);
        }
      }
      
      // Set edit mode by default and initialize edit form
      setIsEditMode(true);
      
      // Format due date for datetime-local input (yyyy-MM-ddThh:mm)
      let formattedDueDate = '';
      if (taskResponse.task.due_date) {
        const date = new Date(taskResponse.task.due_date);
        if (!isNaN(date.getTime())) {
          formattedDueDate = date.toISOString().slice(0, 16); // Format: yyyy-MM-ddThh:mm
        }
      }
      
      setEditForm({
        title: taskResponse.task.title || '',
        description: taskResponse.task.description || '',
        status: taskResponse.task.status || 'todo',
        priority: taskResponse.task.priority || 'medium',
        due_date: formattedDueDate,
        assignee_id: taskResponse.task.assignee?.id || null,
        assigneeName: taskResponse.task.assignee?.name || '',
        tags: taskResponse.task.tags || []
      });
      
      // Set initial search term to show current assignee
      if (taskResponse.task.assignee?.name) {
        setSearchTerm(taskResponse.task.assignee.name);
      }
      // Due date formatted for input
    } catch (err) {
      setError('Failed to load task details');
      console.error('Error loading task:', err);
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  // Note: Team members are loaded in loadTask function, no need for separate loadUsers

  // Handle click outside to close dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showDropdown && !event.target.closest('.assignee-dropdown')) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showDropdown]);

  useEffect(() => {
    loadTask();
  }, [loadTask]);

  const handleEdit = () => {
    // Toggle edit mode and initialize edit form with current task data
    setIsEditMode(true);
    setEditForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      priority: task.priority || 'medium',
      due_date: task.due_date || '',
      assignee_id: task.assignee?.id || null,
      tags: task.tags || []
    });
  };

  const handleSave = async () => {
    try {
      await tasksAPI.updateTask(taskId, editForm);
      setTask({ ...task, ...editForm });
      setIsEditMode(false);
      setEditForm({});
      // Refresh board data to ensure consistency
      await refreshBoardData();
    } catch (err) {
      console.error('Error updating task:', err);
      alert('Failed to update task');
    }
  };

  const handleCancel = () => {
    setIsEditMode(false);
    setEditForm({});
  };

  const handleInputChange = (field, value) => {
    setEditForm(prev => ({ ...prev, [field]: value }));
  };

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    
    try {
      await commentsAPI.addComment(taskId, { content: newComment });
      // Reload task to get updated comments
      await loadTask();
      setNewComment('');
    } catch (err) {
      console.error('Error adding comment:', err);
      alert('Failed to add comment');
    }
  };

  const handleTagInput = (e) => {
    if (e.key === 'Enter' && e.target.value.trim()) {
      const newTag = e.target.value.trim();
      const currentTags = editForm.tags || task.tags || [];
      if (!currentTags.includes(newTag)) {
        setEditForm(prev => ({
          ...prev,
          tags: [...currentTags, newTag]
        }));
      }
      e.target.value = '';
    }
  };

  const removeTag = (tagToRemove) => {
    const currentTags = editForm.tags || task.tags || [];
    setEditForm(prev => ({
      ...prev,
      tags: currentTags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleEditComment = (comment) => {
    setEditingComment(comment.id);
    setEditCommentText(comment.content);
  };

  const handleSaveComment = async (commentId) => {
    try {
      await commentsAPI.updateComment(commentId, { content: editCommentText });
      await loadTask();
      setEditingComment(null);
      setEditCommentText('');
    } catch (err) {
      console.error('Error updating comment:', err);
      alert('Failed to update comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Are you sure you want to delete this comment?')) {
      return;
    }
    
    try {
      await commentsAPI.deleteComment(commentId);
      // Reload task to get updated comments
      await loadTask();
    } catch (err) {
      console.error('Error deleting comment:', err);
      alert('Failed to delete comment');
    }
  };

  const handleFileUpload = async (files) => {
    if (!files || files.length === 0) return;

    try {
      setUploading(true);
      
      for (const file of files) {
        await attachmentsAPI.uploadAttachment(taskId, file);
      }
      
      // Reload task to get updated attachments
      await loadTask();
    } catch (error) {
      console.error('Failed to upload file:', error);
      alert('Failed to upload file. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (event) => {
    const files = event.target.files;
    handleFileUpload(files);
  };

  const handleDownloadAttachment = async (attachment) => {
    try {
      const blob = await attachmentsAPI.downloadAttachment(attachment.id);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = attachment.filename;
      document.body.appendChild(a);
      a.click();
      
      // Clean up
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Failed to download file:', error);
      alert('Failed to download file. Please try again.');
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    if (!window.confirm('Are you sure you want to delete this file?')) {
      return;
    }

    try {
      await attachmentsAPI.deleteAttachment(attachmentId);
      await loadTask();
    } catch (error) {
      console.error('Failed to delete file:', error);
      alert('Failed to delete file. Please try again.');
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        await tasksAPI.deleteTask(taskId);
        navigate('/board');
      } catch (err) {
        console.error('Error deleting task:', err);
        alert('Failed to delete task');
      }
    }
  };

  const getPriorityStyles = (priority) => {
    const styles = {
      high: {
        bg: 'bg-red-100',
        text: 'text-red-700',
        border: 'border-red-200',
        dot: 'bg-red-500'
      },
      medium: {
        bg: 'bg-yellow-100',
        text: 'text-yellow-700',
        border: 'border-yellow-200',
        dot: 'bg-yellow-500'
      },
      low: {
        bg: 'bg-green-100',
        text: 'text-green-700',
        border: 'border-green-200',
        dot: 'bg-green-500'
      }
    };
    return styles[priority] || styles.medium;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading task details...</p>
        </div>
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 rounded-full h-16 w-16 flex items-center justify-center mx-auto mb-4">
            <FiMessageSquare className="h-8 w-8 text-red-600" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Task Not Found</h2>
          <p className="text-slate-600 mb-4">{error || 'The requested task could not be found.'}</p>
          <Link
            to="/board"
            className="inline-flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FiArrowLeft className="h-4 w-4" />
            <span>Back to Board</span>
          </Link>
        </div>
      </div>
    );
  }

  const priorityStyles = getPriorityStyles(task.priority);
  const isOverdue = task.due_date && new Date(task.due_date) < new Date();

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100">
      {/* Top Navigation */}
      <div className="bg-white/80 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Link
              to="/board"
              className="flex items-center space-x-2 px-3 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <FiArrowLeft className="h-4 w-4" />
              <span className="text-sm font-medium">Back to Board</span>
            </Link>
            <div className="flex items-center space-x-2">
              {isEditMode ? (
                <>
                  <button
                    onClick={handleSave}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <FiSave className="h-4 w-4" />
                    <span>Save</span>
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex items-center space-x-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    <FiX className="h-4 w-4" />
                    <span>Cancel</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={handleEdit}
                    className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    <FiEdit className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                  >
                    <FiTrash2 className="h-4 w-4" />
                    <span>Delete</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Task Content */}
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          {/* Task Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-4">
              <span className="text-base font-mono text-slate-500 bg-slate-100 px-3 py-1 rounded">
                {task.taskId}
              </span>
              {isEditMode ? (
                <input
                  type="text"
                  value={editForm.title || task.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="text-xl font-bold text-slate-900 bg-transparent border-b-2 border-blue-500 focus:outline-none focus:border-blue-600 flex-1"
                  placeholder="Enter task title..."
                />
              ) : (
                <h1 className="text-xl font-bold text-slate-900 flex-1">{task.title}</h1>
              )}
            </div>
          </div>

          {/* Task Info Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Details Section */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Status */}
                  <div>
                    <h4 className="text-xs font-medium text-slate-600 mb-1">Status</h4>
                    {isEditMode ? (
                      <select
                        value={editForm.status || task.status}
                        onChange={(e) => handleInputChange('status', e.target.value)}
                        className="w-full p-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="todo">To Do</option>
                        <option value="inprogress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {task.status.charAt(0).toUpperCase() + task.status.slice(1)}
                      </span>
                    )}
                  </div>
                  
                  {/* Priority */}
                  <div>
                    <h4 className="text-xs font-medium text-slate-600 mb-1">Priority</h4>
                    {isEditMode ? (
                      <select
                        value={editForm.priority || task.priority}
                        onChange={(e) => handleInputChange('priority', e.target.value)}
                        className="w-full p-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    ) : (
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityStyles.bg} ${priorityStyles.text} ${priorityStyles.border} border`}>
                        <div className={`w-2 h-2 ${priorityStyles.dot} rounded-full mr-1`}></div>
                        {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                      </span>
                    )}
                  </div>
                  
                  {/* Assignee */}
                  <div>
                    <h4 className="text-xs font-medium text-slate-600 mb-1">Assignee</h4>
                    {isEditMode ? (
                      <div>
                        <div className="relative assignee-dropdown">
                          <div className="relative">
                            <input
                              type="text"
                              placeholder="Search and select user..."
                              value={searchTerm || task.assignee?.name || editForm.assignee?.name || ''}
                              className="w-full p-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent pr-8"
                              onChange={(e) => {
                                const newSearchTerm = e.target.value;
                                setSearchTerm(newSearchTerm);
                                const searchTermLower = newSearchTerm.toLowerCase();
                                if (searchTermLower === '') {
                                  // If search is empty, clear filtered users to show all
                                  setFilteredUsers([]);
                                } else {
                                  // Filter users based on search term
                                  const filteredUsers = users.filter(user => 
                                    user.name.toLowerCase().includes(searchTermLower)
                                  );
                                  setFilteredUsers(filteredUsers);
                                }
                              }}
                              onFocus={() => setShowDropdown(true)}
                            />
                            {searchTerm && (
                              <button
                                onClick={() => {
                                  setSearchTerm('');
                                  setFilteredUsers([]);
                                }}
                                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                              >
                                <FiX className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                          
                          {/* Dropdown Options */}
                          {showDropdown && (
                            <div className="absolute z-50 w-full mt-1 bg-white border border-slate-300 rounded-lg shadow-lg max-h-48 overflow-y-auto">
                              <div className="p-1">
                                {/* Unassigned Option */}
                                <button
                                  onClick={() => {
                                    handleInputChange('assignee_id', null);
                                    setSearchTerm('');
                                    setFilteredUsers([]);
                                    setShowDropdown(false);
                                  }}
                                  className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-slate-100 ${
                                    (!editForm.assignee_id && !task.assignee?.id && !task.assignee_id) ? 'bg-blue-100 text-blue-800' : 'text-slate-700'
                                  }`}
                                >
                                  Unassigned
                                </button>
                                
                                {/* User Options */}
                                {(() => {
                                  // Simplified logic: if we have a search term and filtered results, use them; otherwise use all users
                                  let finalUsers = users;
                                  if (searchTerm && searchTerm.trim() !== '' && filteredUsers.length > 0) {
                                    finalUsers = filteredUsers;
                                  }
                                  
                                  return finalUsers.map(user => (
                                    <button
                                      key={user.id}
                                      onClick={() => {
                                        handleInputChange('assignee_id', user.id);
                                        setSearchTerm(user.name);
                                        setFilteredUsers([]);
                                        setShowDropdown(false);
                                      }}
                                      className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-slate-100 ${
                                        (editForm.assignee_id === user.id || task.assignee?.id === user.id || task.assignee_id === user.id) ? 'bg-blue-100 text-blue-800' : 'text-slate-700'
                                      }`}
                                    >
                                      {user.name}
                                    </button>
                                  ));
                                })()}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        {task.assignee?.name || 'Unassigned'}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Task Description */}
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <h3 className="text-sm font-semibold text-slate-700 mb-3">Description</h3>
                {isEditMode ? (
                  <textarea
                    value={editForm.description || task.description || ''}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={4}
                    placeholder="Enter task description..."
                  />
                ) : (
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {task.description || 'No description provided.'}
                  </p>
                )}
              </div>

              {/* Comments */}
              <div>
                <h3 className="text-lg font-semibold text-slate-900 mb-3">Comments</h3>
                {task.comments && task.comments.length > 0 ? (
                  <div className="space-y-3 mb-4">
                    {task.comments.map((comment, index) => (
                      <div key={index} className="bg-slate-50 rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center space-x-2">
                            <div className="w-6 h-6 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
                              <span className="text-white text-xs font-medium">
                                {comment.user?.name?.split(' ').map(n => n[0]).join('') || 'U'}
                              </span>
                            </div>
                            <span className="text-sm font-medium text-slate-900">{comment.user?.name || 'Unknown User'}</span>
                            <span className="text-xs text-slate-500">
                              {format(new Date(comment.created_at), 'MMM dd, yyyy HH:mm')}
                            </span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={() => handleEditComment(comment)}
                              className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                              title="Edit comment"
                            >
                              <FiEdit className="h-3 w-3" />
                            </button>
                            <button
                              onClick={() => handleDeleteComment(comment.id)}
                              className="p-1 text-red-400 hover:text-red-600 transition-colors"
                              title="Delete comment"
                            >
                              <FiTrash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        {editingComment === comment.id ? (
                          <div className="space-y-2">
                            <textarea
                              value={editCommentText}
                              onChange={(e) => setEditCommentText(e.target.value)}
                              className="w-full p-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                              rows={2}
                            />
                            <div className="flex items-center space-x-2">
                              <button
                                onClick={() => handleSaveComment(comment.id)}
                                className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => {
                                  setEditingComment(null);
                                  setEditCommentText('');
                                }}
                                className="px-3 py-1 bg-gray-600 text-white text-xs rounded hover:bg-gray-700 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <p className="text-slate-700">{comment.content}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-slate-500 italic mb-4">No comments yet.</p>
                )}
                
                {/* Add Comment */}
                <div className="bg-slate-50 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-slate-700 mb-2">Add Comment</h4>
                  <div className="space-y-3">
                    <div className="flex space-x-2">
                      <textarea
                        value={newComment}
                        onChange={(e) => setNewComment(e.target.value)}
                        placeholder="Write a comment..."
                        className="flex-1 p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                        rows={2}
                      />
                      <div className="flex flex-col space-y-2">
                        <label
                          htmlFor="file-upload-comment"
                          className="flex items-center justify-center w-10 h-10 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                          title="Upload files"
                        >
                          <FiUpload className="h-4 w-4" />
                        </label>
                        <input
                          id="file-upload-comment"
                          type="file"
                          multiple
                          onChange={handleFileSelect}
                          className="hidden"
                          disabled={uploading}
                        />
                        <button
                          onClick={handleAddComment}
                          disabled={!newComment.trim()}
                          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    </div>
                    {uploading && (
                      <div className="flex items-center space-x-2 text-sm text-blue-600">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                        <span>Uploading files...</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Team & Creator */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Team & Creator</h4>
                <div className="space-y-2">
                  <div>
                    <span className="text-xs text-slate-600">Team:</span>
                    <p className="text-sm font-medium text-slate-900">
                      {board?.team?.name || 'No team assigned'}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs text-slate-600">Created by:</span>
                    <p className="text-sm font-medium text-slate-900">
                      {allUsers.find(u => u.id === task.creator_id)?.name || 'Unknown'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Due Date */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Due Date</h4>
                {isEditMode ? (
                  <input
                    type="datetime-local"
                    value={editForm.due_date || (task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : '')}
                    onChange={(e) => handleInputChange('due_date', e.target.value)}
                    className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                ) : task.due_date ? (
                  <div className={`flex items-center space-x-2 ${isOverdue ? 'text-red-600' : 'text-slate-700'}`}>
                    {isOverdue ? <FiClock className="h-4 w-4" /> : <FiCalendar className="h-4 w-4" />}
                    <span className="text-sm font-medium">
                      {isOverdue ? 'Overdue' : format(new Date(task.due_date), 'MMM dd, yyyy')}
                    </span>
                  </div>
                ) : (
                  <span className="text-sm text-slate-500">No due date set</span>
                )}
              </div>

              {/* Tags */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Tags</h4>
                {isEditMode ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-2">
                      {(editForm.tags || task.tags || []).map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                        >
                          <FiTag className="h-3 w-3 mr-1" />
                          {tag}
                          <button
                            onClick={() => removeTag(tag)}
                            className="ml-1 text-blue-500 hover:text-blue-700"
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                    <input
                      type="text"
                      placeholder="Type tag and press Enter..."
                      onKeyPress={handleTagInput}
                      className="w-full p-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    />
                  </div>
                ) : task.tags && task.tags.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {task.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                      >
                        <FiTag className="h-3 w-3 mr-1" />
                        {tag}
                      </span>
                    ))}
                  </div>
                ) : (
                  <span className="text-sm text-slate-500">No tags</span>
                )}
              </div>

              {/* File Attachments */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">File Attachments</h4>
                <div className="space-y-2">
                  {attachments && attachments.length > 0 ? (
                    <div className="flex flex-col space-y-2">
                      {attachments.map((attachment, index) => (
                        <div key={index} className="flex items-center justify-between bg-white rounded-lg p-2 shadow-sm">
                          <div className="flex items-center space-x-2 min-w-0 flex-1">
                            <FiFile className="h-4 w-4 text-blue-500 flex-shrink-0" />
                            <div className="min-w-0 flex-1">
                              <span className="text-sm text-slate-700 truncate block">
                                {attachment.filename}
                              </span>
                              <span className="text-xs text-slate-500">
                                {formatFileSize(attachment.file_size)}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1">
                            <button
                              onClick={() => handleDownloadAttachment(attachment)}
                              className="p-1 text-blue-400 hover:text-blue-600 transition-colors"
                              title="Download file"
                            >
                              <FiDownload className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteAttachment(attachment.id)}
                              className="p-1 text-red-400 hover:text-red-600 transition-colors"
                              title="Delete file"
                            >
                              <FiTrash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-slate-500 italic">No attachments yet.</p>
                  )}
                </div>
              </div>

              {/* Time Tracking */}
              <div className="bg-slate-50 rounded-lg p-4">
                <TimeTracking 
                  taskId={taskId} 
                  onTimeUpdate={() => {
                    // Optionally refresh task data if needed
                  }}
                />
              </div>

              {/* Created Info */}
              <div className="bg-slate-50 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-700 mb-2">Created</h4>
                <p className="text-sm text-slate-600">
                  {format(new Date(task.created_at), 'MMM dd, yyyy HH:mm')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TaskDetail; 