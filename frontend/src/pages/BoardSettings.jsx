import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiSave, FiArrowLeft } from 'react-icons/fi';
import { adminAPI, teamsAPI } from '../services/api';

const BoardSettings = () => {
  const { user } = useAuth();
  const [boards, setBoards] = useState([]);
  const [teams, setTeams] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState('');
  const [boardSettings, setBoardSettings] = useState({
    name: '',
    description: '',
    visibility: 'team',
    teamId: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    // Only allow admin users to access board settings
    if (user?.role === 'admin') {
      loadBoards();
      loadTeams();
      
      // Listen for board creation events
      const handleBoardCreated = () => {
        console.log('Board created event received, refreshing board list in settings...');
        loadBoards();
      };
      
      window.addEventListener('boardCreated', handleBoardCreated);
      
      return () => {
        window.removeEventListener('boardCreated', handleBoardCreated);
      };
    }
  }, [user]);

  const loadBoards = async () => {
    try {
      setLoading(true);
      // Use the same API endpoint as the main dashboard for consistency
      const response = await fetch('/api/boards', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`,
          'Content-Type': 'application/json'
        }
      });
      if (response.ok) {
        const data = await response.json();
        setBoards(data.boards || []);
      } else {
        // Fallback to admin API if regular boards API fails
        const adminResponse = await adminAPI.getAllBoards();
        setBoards(adminResponse.boards || []);
      }
    } catch (err) {
      console.error('Error loading boards:', err);
      // Fallback to admin API
      try {
        const adminResponse = await adminAPI.getAllBoards();
        setBoards(adminResponse.boards || []);
      } catch (adminErr) {
        console.error('Error loading boards from admin API:', adminErr);
      }
    } finally {
      setLoading(false);
    }
  };

  const loadTeams = async () => {
    try {
      const response = await teamsAPI.getTeams();
      setTeams(response.teams || []);
    } catch (err) {
      console.error('Error loading teams:', err);
    }
  };

  const handleBoardSelect = (boardId) => {
    setSelectedBoardId(boardId);
    if (boardId) {
      const board = boards.find(b => b.id === parseInt(boardId));
      if (board) {
        setBoardSettings({
          name: board.name || '',
          description: board.description || '',
          visibility: board.visibility || 'team',
          teamId: board.team_id ? String(board.team_id) : ''
        });
      }
    } else {
      setBoardSettings({
        name: '',
        description: '',
        visibility: 'team',
        teamId: ''
      });
    }
  };

  const handleBoardSettingsChange = (field, value) => {
    setBoardSettings(prev => ({
      ...prev,
      [field]: field === 'teamId' ? (value ? parseInt(value) : null) : value
    }));
  };

  const handleSaveBoardSettings = async () => {
    try {
      if (!selectedBoardId) {
        alert('Please select a board first');
        return;
      }
      
      setSaving(true);
      
      // Ensure teamId is properly formatted for the backend
      const settingsToSend = {
        ...boardSettings,
        teamId: boardSettings.teamId ? parseInt(boardSettings.teamId) : null
      };
      
      await adminAPI.updateBoard(parseInt(selectedBoardId), settingsToSend);
      
      // Update the boards list with new data
      setBoards(prev => prev.map(board => 
        board.id === parseInt(selectedBoardId)
          ? { ...board, name: boardSettings.name, description: boardSettings.description, visibility: boardSettings.visibility, team_id: boardSettings.teamId }
          : board
      ));
      
      alert('Board settings updated successfully!');
    } catch (error) {
      console.error('Failed to update board settings:', error);
      alert('Failed to update board settings');
    } finally {
      setSaving(false);
    }
  };

  if (user?.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="bg-white rounded-xl shadow-lg p-8 max-w-md w-full mx-4">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">Access Denied</h2>
            <p className="text-slate-600">You need admin privileges to access this page.</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading board settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100">
      <div className="max-w-4xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link
                to="/admin"
                className="flex items-center space-x-2 text-slate-600 hover:text-slate-900 transition-colors"
              >
                <FiArrowLeft className="h-5 w-5" />
                <span>Back to Admin</span>
              </Link>
            </div>
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FiSave className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Board Settings</h1>
                <p className="text-slate-600">Configure board preferences and team assignments</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          {/* Board Selection */}
          <div className="mb-8">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Board to Configure
            </label>
            <select
              value={selectedBoardId}
              onChange={(e) => handleBoardSelect(e.target.value)}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg"
            >
              <option value="">Choose a board...</option>
              {boards.map(board => (
                <option key={board.id} value={board.id}>
                  {board.name}
                </option>
              ))}
            </select>
          </div>

          {/* Board Settings Form */}
          {selectedBoardId && (
            <div className="space-y-6">
              <div className="border-b border-slate-200 pb-4">
                <h2 className="text-xl font-semibold text-slate-900">
                  Settings for: {boards.find(b => b.id === parseInt(selectedBoardId))?.name}
                </h2>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Left Column - Board Information */}
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-slate-900">Board Information</h3>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Board Name *
                    </label>
                    <input
                      type="text"
                      value={boardSettings.name}
                      onChange={(e) => handleBoardSettingsChange('name', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter board name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={boardSettings.description}
                      onChange={(e) => handleBoardSettingsChange('description', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      rows="4"
                      placeholder="Describe your board's purpose and goals"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-3">
                      Visibility
                    </label>
                    <div className="space-y-3">
                      <label className="flex items-center space-x-3">
                        <input 
                          type="radio" 
                          name="visibility" 
                          value="public" 
                          checked={boardSettings.visibility === 'public'}
                          onChange={(e) => handleBoardSettingsChange('visibility', e.target.value)}
                          className="text-blue-600 focus:ring-blue-500" 
                        />
                        <div>
                          <span className="text-sm font-medium text-slate-900">Public</span>
                          <p className="text-xs text-slate-500">Anyone can view this board</p>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3">
                        <input 
                          type="radio" 
                          name="visibility" 
                          value="team" 
                          checked={boardSettings.visibility === 'team'}
                          onChange={(e) => handleBoardSettingsChange('visibility', e.target.value)}
                          className="text-blue-600 focus:ring-blue-500" 
                        />
                        <div>
                          <span className="text-sm font-medium text-slate-900">Team</span>
                          <p className="text-xs text-slate-500">Only team members can view</p>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3">
                        <input 
                          type="radio" 
                          name="visibility" 
                          value="private" 
                          checked={boardSettings.visibility === 'private'}
                          onChange={(e) => handleBoardSettingsChange('visibility', e.target.value)}
                          className="text-blue-600 focus:ring-blue-500" 
                        />
                        <div>
                          <span className="text-sm font-medium text-slate-900">Private</span>
                          <p className="text-xs text-slate-500">Only you can view</p>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Assign Team
                    </label>
                    <select 
                      value={boardSettings.teamId}
                      onChange={(e) => handleBoardSettingsChange('teamId', e.target.value)}
                      className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="">No team assigned</option>
                      {teams.map(team => (
                        <option key={team.id} value={team.id}>
                          {team.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Right Column - Board Statistics */}
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-slate-900">Board Statistics</h3>
                  
                  <div className="space-y-4">
                    <div className="bg-slate-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Total Tasks</span>
                        <span className="text-2xl font-bold text-blue-600">
                          {boards.find(b => b.id === parseInt(selectedBoardId))?.task_count || 0}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Team Members</span>
                        <span className="text-2xl font-bold text-green-600">
                          {boards.find(b => b.id === parseInt(selectedBoardId))?.member_count || 0}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Created</span>
                        <span className="text-sm font-medium text-slate-600">
                          {boards.find(b => b.id === parseInt(selectedBoardId))?.created_at ? 
                            new Date(boards.find(b => b.id === parseInt(selectedBoardId)).created_at).toLocaleDateString() : 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-slate-700">Status</span>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="pt-4 border-t border-slate-200">
                    <h4 className="text-sm font-medium text-slate-900 mb-3">Quick Actions</h4>
                    <div className="space-y-2">
                      <button className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
                        Manage Board Members
                      </button>
                      <button className="w-full text-left px-3 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-md transition-colors">
                        View Board Analytics
                      </button>
                      <button className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md transition-colors">
                        Archive Board
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between pt-6 border-t border-slate-200">
                <div className="text-sm text-slate-500">
                  Last updated: {boards.find(b => b.id === parseInt(selectedBoardId))?.updated_at ? 
                    new Date(boards.find(b => b.id === parseInt(selectedBoardId)).updated_at).toLocaleString() : 'Never'}
                </div>
                <div className="flex items-center space-x-3">
                  <button
                    onClick={() => handleBoardSelect('')}
                    className="px-4 py-2 text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleSaveBoardSettings}
                    disabled={saving}
                    className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
                  >
                    {saving ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <FiSave className="h-4 w-4" />
                        <span>Save Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* No Board Selected */}
          {!selectedBoardId && (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FiSave className="h-8 w-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-2">Select a Board</h3>
              <p className="text-slate-600 max-w-md mx-auto">
                Choose a board from the dropdown above to configure its settings, visibility, and team assignments.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BoardSettings; 