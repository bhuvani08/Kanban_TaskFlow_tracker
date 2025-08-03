import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { FiGrid, FiUsers, FiCalendar, FiClock, FiPlus, FiShield, FiSave, FiUser, FiSettings, FiLogOut, FiBell, FiSun, FiMoon } from 'react-icons/fi';
import NotificationsModal from './NotificationsModal';
import BoardSettingsModal from './BoardSettingsModal';
import BoardModal from './BoardModal';
import { adminAPI, notificationsAPI } from '../services/api';

const Navbar = ({ children }) => {
  const { user, logout } = useAuth();
  const { isDarkMode, toggleTheme } = useTheme();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [showBoardModal, setShowBoardModal] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    loadNotificationCount();
  }, []);

  const loadNotificationCount = async () => {
    try {
      const response = await notificationsAPI.getNotifications();
      const unreadCount = (response.notifications || []).filter(n => !n.read).length;
      setNotificationCount(unreadCount);
    } catch (error) {
      console.error('Failed to load notification count:', error);
      setNotificationCount(0);
    }
  };

  const handleLogout = () => {
    logout();
  };

  const handleCreateBoard = async (boardData) => {
    try {
      console.log('Creating board:', boardData);
      console.log('Current user:', user);
      console.log('User role:', user?.role);
      
      // Call the admin API to create the board
      console.log('Calling adminAPI.createBoard...');
      const response = await adminAPI.createBoard(boardData);
      console.log('API response:', response);
      
      if (response.board) {
        console.log('Board created successfully:', response.board);
        alert(`Board "${response.board.name}" created successfully! You can now select it from the board dropdown.`);
        setShowBoardModal(false);
        
        // Log the created board for debugging
        console.log('Board created:', response.board);
        
        // Trigger a custom event to refresh board lists
        console.log('Dispatching boardCreated event...');
        // Add a small delay to ensure components are ready to receive the event
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('boardCreated', { detail: response.board }));
          console.log('boardCreated event dispatched');
          
          // Fallback: also call the global refresh function if available
          if (window.refreshBoardList) {
            console.log('Calling global refresh function as fallback...');
            window.refreshBoardList();
          } else {
            console.log('Global refresh function not available');
          }
        }, 100);
      } else {
        console.error('API response missing board data:', response);
        alert('Failed to create board. Please try again.');
      }
    } catch (error) {
      console.error('Failed to create board:', error);
      console.error('Error details:', error.message, error.stack);
      alert('Failed to create board. Please check the console for details.');
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-900">
      {/* Left Sidebar */}
      <div className="w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col">
        {/* Logo */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">TaskFlow</h1>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4">
          <div className="space-y-2">
            <Link
              to="/board"
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/board' || location.pathname === '/'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700'
              }`}
            >
              <FiGrid className="h-4 w-4" />
              <span>Kanban Board</span>
            </Link>
            <Link
              to="/teams"
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/teams'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700'
              }`}
            >
              <FiUsers className="h-4 w-4" />
              <span>Teams</span>
            </Link>
            <Link
              to="/calendar"
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/calendar'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700'
              }`}
            >
              <FiCalendar className="h-4 w-4" />
              <span>Calendar View</span>
            </Link>
            <Link
              to="/timeline"
              className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                location.pathname === '/timeline'
                  ? 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700'
              }`}
            >
              <FiClock className="h-4 w-4" />
              <span>Timeline View</span>
            </Link>
            
            {/* Admin Section */}
            {user?.role === 'admin' && (
              <div className="mt-6">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                  Admin
                </h3>
                <div className="space-y-1">
                  <Link
                    to="/admin"
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === '/admin'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FiShield className="h-4 w-4" />
                    <span>Admin Panel</span>
                  </Link>
                  <button
                    onClick={() => setShowBoardModal(true)}
                    className="flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 w-full text-left"
                  >
                    <FiPlus className="h-4 w-4" />
                    <span>Add Board</span>
                  </button>
                  <Link
                    to="/board-settings"
                    className={`flex items-center space-x-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                      location.pathname === '/board-settings'
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-300'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                    }`}
                  >
                    <FiSave className="h-4 w-4" />
                    <span>Board Settings</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-700">
          <div className="space-y-3">
            {/* User Info */}
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center">
                <span className="text-white text-sm font-medium">
                  {user?.name?.split(' ').map(n => n[0]).join('') || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                  {user?.name || 'User'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {user?.role || 'Member'}
                </p>
              </div>
            </div>

            {/* User Controls */}
            <div className="flex items-center space-x-2">
              {/* Notifications */}
              <button 
                onClick={() => setShowNotifications(true)}
                className="relative p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all duration-200 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-700"
              >
                <FiBell className="h-4 w-4" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-4 w-4 flex items-center justify-center font-medium">
                    {notificationCount}
                  </span>
                )}
              </button>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all duration-200 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-700"
                title={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <FiSun className="h-4 w-4" /> : <FiMoon className="h-4 w-4" />}
              </button>

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setShowDropdown(!showDropdown)}
                  className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-all duration-200 dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-700"
                >
                  <FiUser className="h-4 w-4" />
                </button>

                {showDropdown && (
                  <div className="absolute bottom-full left-0 mb-2 w-48 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50 dark:bg-slate-800 dark:border-slate-700">
                    <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-700">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{user?.name || 'User'}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{user?.email || 'user@example.com'}</p>
                    </div>
                    
                    <Link
                      to="/profile"
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                      onClick={() => setShowDropdown(false)}
                    >
                      <FiUser className="h-4 w-4" />
                      <span>Profile</span>
                    </Link>
                    
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="flex items-center space-x-2 w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700"
                        onClick={() => setShowDropdown(false)}
                      >
                        <FiShield className="h-4 w-4" />
                        <span>Admin Panel</span>
                      </Link>
                    )}
                    
                    <button className="flex items-center space-x-2 w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700">
                      <FiSettings className="h-4 w-4" />
                      <span>Settings</span>
                    </button>
                    
                    <hr className="my-2 dark:border-slate-700" />
                    
                    <button
                      onClick={handleLogout}
                      className="flex items-center space-x-2 w-full px-4 py-2 text-left text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-900/20"
                    >
                      <FiLogOut className="h-4 w-4" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Header */}
        <header className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                {location.pathname === '/board' && 'Kanban Board'}
                {location.pathname === '/teams' && 'Teams'}
                {location.pathname === '/calendar' && 'Calendar View'}
                {location.pathname === '/timeline' && 'Timeline View'}
                {location.pathname === '/profile' && 'Profile'}
                {location.pathname === '/admin' && 'Admin Panel'}
                {location.pathname.includes('/task/') && 'Task Details'}
                {location.pathname.includes('/teams/') && 'Team Details'}
              </h2>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="flex-1 overflow-auto">
          {/* This will be filled by the page components */}
          {children}
        </div>
      </div>
      
      <NotificationsModal
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        onNotificationUpdate={loadNotificationCount}
      />

      <BoardSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
      />

      <BoardModal
        isOpen={showBoardModal}
        onClose={() => setShowBoardModal(false)}
        onSubmit={handleCreateBoard}
      />
    </div>
  );
};

export default Navbar;
