import React, { useState, useEffect } from 'react';
import { FiX, FiSettings, FiUsers, FiEye, FiEyeOff, FiSave } from 'react-icons/fi';
import api from '../services/api';

const BoardSettingsModal = ({ isOpen, onClose, currentBoardId, boardName }) => {
  const [settings, setSettings] = useState({
    name: '',
    description: '',
    visibility: 'team',
    team_id: null
  });
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load board settings and teams when modal opens
  useEffect(() => {
    if (isOpen && currentBoardId) {
      const loadData = async () => {
        try {
          setLoading(true);
          const response = await api.boardSettings.getBoardSettings(currentBoardId);
          setSettings({
            name: response.board.name || '',
            description: response.board.description || '',
            visibility: response.board.visibility || 'team',
            team_id: response.board.team_id
          });
        } catch (error) {
          console.error('Failed to load board settings:', error);
          // Set default values
          setSettings({
            name: boardName || '',
            description: '',
            visibility: 'team',
            team_id: null
          });
        } finally {
          setLoading(false);
        }

        try {
          const teamsResponse = await api.teams.getTeams();
          setTeams(teamsResponse.teams || []);
        } catch (error) {
          console.error('Failed to load teams:', error);
          setTeams([]);
        }
      };

      loadData();
    }
  }, [isOpen, currentBoardId, boardName]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      setSaving(true);
      await api.boardSettings.updateBoardSettings(currentBoardId, settings);
      alert('Board settings updated successfully!');
      onClose();
    } catch (error) {
      console.error('Failed to update board settings:', error);
      alert('Failed to update board settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <FiSettings className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Board Settings</h2>
              <p className="text-slate-600 text-sm">Configure board preferences and team assignment</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <FiX className="h-5 w-5 text-slate-600" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Board Name */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Board Name
                </label>
                <input
                  type="text"
                  value={settings.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter board name"
                  required
                />
              </div>

              {/* Board Description */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Description
                </label>
                <textarea
                  value={settings.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                  placeholder="Describe your board"
                />
              </div>

              {/* Visibility */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Visibility
                </label>
                <div className="space-y-2">
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="public"
                      checked={settings.visibility === 'public'}
                      onChange={(e) => handleInputChange('visibility', e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-2">
                      <FiEye className="h-4 w-4 text-slate-600" />
                      <span className="text-sm text-slate-700">Public - Anyone can view</span>
                    </div>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="team"
                      checked={settings.visibility === 'team'}
                      onChange={(e) => handleInputChange('visibility', e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-2">
                      <FiUsers className="h-4 w-4 text-slate-600" />
                      <span className="text-sm text-slate-700">Team - Only team members can view</span>
                    </div>
                  </label>
                  <label className="flex items-center space-x-3 cursor-pointer">
                    <input
                      type="radio"
                      name="visibility"
                      value="private"
                      checked={settings.visibility === 'private'}
                      onChange={(e) => handleInputChange('visibility', e.target.value)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <div className="flex items-center space-x-2">
                      <FiEyeOff className="h-4 w-4 text-slate-600" />
                      <span className="text-sm text-slate-700">Private - Only you can view</span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Team Assignment */}
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Assign Team
                </label>
                <select
                  value={settings.team_id || ''}
                  onChange={(e) => handleInputChange('team_id', e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-4 py-3 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">No team assigned</option>
                  {teams.map(team => (
                    <option key={team.id} value={team.id}>
                      {team.name} ({team.member_count} members)
                    </option>
                  ))}
                </select>
                <p className="text-xs text-slate-500 mt-1">
                  Select a team to assign to this board. Only one team can be assigned per board.
                </p>
              </div>

              {/* Additional Settings */}
              <div className="border-t border-slate-200 pt-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">Additional Settings</h3>
                
                {/* Auto-assign tasks */}
                <div className="flex items-center justify-between py-3">
                  <div>
                    <h4 className="font-medium text-slate-900">Auto-assign tasks</h4>
                    <p className="text-sm text-slate-600">Automatically assign new tasks to team members</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Notifications */}
                <div className="flex items-center justify-between py-3">
                  <div>
                    <h4 className="font-medium text-slate-900">Email notifications</h4>
                    <p className="text-sm text-slate-600">Receive email notifications for board updates</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>

                {/* Task templates */}
                <div className="flex items-center justify-between py-3">
                  <div>
                    <h4 className="font-medium text-slate-900">Task templates</h4>
                    <p className="text-sm text-slate-600">Use predefined task templates for quick creation</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" />
                    <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-end space-x-3 pt-6 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-6 py-2 text-slate-600 hover:text-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center space-x-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {saving ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  ) : (
                    <FiSave className="h-4 w-4" />
                  )}
                  <span>{saving ? 'Saving...' : 'Save Settings'}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default BoardSettingsModal; 