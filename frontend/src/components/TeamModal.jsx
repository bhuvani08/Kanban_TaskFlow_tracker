import React, { useState, useEffect } from 'react';
import { FiX, FiUsers, FiPlus, FiTrash2, FiEdit, FiUserPlus, FiUserMinus } from 'react-icons/fi';
import api from '../services/api';

const TeamModal = ({ isOpen, onClose, members }) => {
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    members: [],
    color: 'blue'
  });

  const teamColors = [
    { name: 'Blue', value: 'blue', class: 'bg-blue-500' },
    { name: 'Green', value: 'green', class: 'bg-green-500' },
    { name: 'Purple', value: 'purple', class: 'bg-purple-500' },
    { name: 'Orange', value: 'orange', class: 'bg-orange-500' },
    { name: 'Red', value: 'red', class: 'bg-red-500' },
    { name: 'Teal', value: 'teal', class: 'bg-teal-500' }
  ];

  // Load teams when modal opens
  useEffect(() => {
    if (isOpen) {
      loadTeams();
    }
  }, [isOpen]);

  const loadTeams = async () => {
    try {
      setLoading(true);
      const response = await api.teams.getTeams();
      setTeams(response.teams || []);
    } catch (error) {
      console.error('Failed to load teams:', error);
      // Fallback to mock data if API fails
      setTeams([
        {
          id: 1,
          name: 'Development Team',
          description: 'Core development team',
          members: [1, 2, 3, 4],
          color: 'blue'
        },
        {
          id: 2,
          name: 'Design Team',
          description: 'UI/UX design team',
          members: [3, 4, 5],
          color: 'purple'
        },
        {
          id: 3,
          name: 'QA Team',
          description: 'Quality assurance team',
          members: [5, 6, 7],
          color: 'green'
        },
        {
          id: 4,
          name: 'Marketing Team',
          description: 'Marketing and content team',
          members: [7, 8, 9],
          color: 'orange'
        },
        {
          id: 5,
          name: 'DevOps Team',
          description: 'Infrastructure and deployment team',
          members: [1, 2, 8, 9],
          color: 'red'
        },
        {
          id: 6,
          name: 'Product Team',
          description: 'Product management team',
          members: [1, 4, 6, 10],
          color: 'indigo'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const getTeamColorClass = (color) => {
    const colorObj = teamColors.find(c => c.value === color);
    return colorObj ? colorObj.class : 'bg-blue-500';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingTeam) {
        // Update existing team
        await api.teams.updateTeam(editingTeam.id, formData);
        setTeams(prev => prev.map(team => 
          team.id === editingTeam.id 
            ? { ...team, ...formData }
            : team
        ));
        setEditingTeam(null);
      } else {
        // Create new team
        const response = await api.teams.createTeam(formData);
        const newTeam = {
          id: response.team.id,
          ...formData
        };
        setTeams(prev => [...prev, newTeam]);
      }
      
      setFormData({
        name: '',
        description: '',
        members: [],
        color: 'blue'
      });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Failed to save team:', error);
      alert('Failed to save team. Please try again.');
    }
  };

  const handleEdit = (team) => {
    setEditingTeam(team);
    setFormData({
      name: team.name,
      description: team.description,
      members: team.members.map(member => member.id), // Extract just the IDs
      color: team.color
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (teamId) => {
    try {
      await api.teams.deleteTeam(teamId);
      setTeams(prev => prev.filter(team => team.id !== teamId));
    } catch (error) {
      console.error('Failed to delete team:', error);
      alert('Failed to delete team. Please try again.');
    }
  };

  const getMemberNames = (memberIds) => {
    return memberIds.map(id => {
      const member = members.find(m => m.id === id);
      return member ? member.name : 'Unknown User';
    });
  };

  const allTeams = teams;

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <FiUsers className="h-5 w-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">Team Management</h2>
              <p className="text-slate-600 text-sm">Manage global teams for all boards</p>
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
          {/* Create Team Button */}
          {!showCreateForm && (
            <div className="mb-6">
              <button
                onClick={() => setShowCreateForm(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiPlus className="h-4 w-4" />
                <span>Create New Team</span>
              </button>
            </div>
          )}

          {/* Create/Edit Team Form */}
          {showCreateForm && (
            <div className="mb-6 p-4 bg-slate-50 rounded-xl">
              <h3 className="text-lg font-semibold text-slate-900 mb-4">
                {editingTeam ? 'Edit Team' : 'Create New Team'}
              </h3>
              
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Team Name
                    </label>
                    <input
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">
                      Color
                    </label>
                    <select
                      value={formData.color}
                      onChange={(e) => setFormData(prev => ({ ...prev, color: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {teamColors.map(color => (
                        <option key={color.value} value={color.value}>
                          {color.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows="3"
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Team Members
                  </label>
                  
                  {/* Current Team Members */}
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-slate-700">Current Members</h4>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {formData.members.length} member{formData.members.length !== 1 ? 's' : ''}
                      </span>
                    </div>
                    {formData.members.length === 0 ? (
                      <p className="text-sm text-slate-500 italic">No members added yet</p>
                    ) : (
                      <div className="space-y-2">
                        {formData.members.map(memberId => {
                          const member = members.find(m => m.id === memberId);
                          return member ? (
                            <div key={memberId} className="flex items-center justify-between p-2 bg-slate-50 rounded-lg">
                              <span className="text-sm text-slate-700">{member.name}</span>
                              <button
                                type="button"
                                onClick={() => setFormData(prev => ({ 
                                  ...prev, 
                                  members: prev.members.filter(id => id !== memberId) 
                                }))}
                                className="flex items-center space-x-1 text-red-600 hover:text-red-700 text-sm font-medium"
                              >
                                <FiUserMinus className="h-3 w-3" />
                                <span>Remove</span>
                              </button>
                            </div>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>
                  
                  {/* Add New Members */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-sm font-medium text-slate-700">Add Members</h4>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">
                        {members.filter(member => !formData.members.includes(member.id)).length} available
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {members
                        .filter(member => !formData.members.includes(member.id))
                        .map(member => (
                          <div key={member.id} className="flex items-center justify-between p-2 hover:bg-slate-100 rounded cursor-pointer">
                            <span className="text-sm text-slate-700">{member.name}</span>
                                                         <button
                               type="button"
                               onClick={() => setFormData(prev => ({ 
                                 ...prev, 
                                 members: [...prev.members, member.id] 
                               }))}
                               className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
                             >
                               <FiUserPlus className="h-3 w-3" />
                               <span>Add</span>
                             </button>
                          </div>
                        ))}
                    </div>
                    {members.filter(member => !formData.members.includes(member.id)).length === 0 && (
                      <p className="text-sm text-slate-500 italic">All users are already in this team</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    {editingTeam ? 'Update Team' : 'Create Team'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingTeam(null);
                      setFormData({
                        name: '',
                        description: '',
                        members: [],
                        color: 'blue'
                      });
                    }}
                    className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Teams List */}
          <div>
            <h3 className="text-lg font-semibold text-slate-900 mb-4">
              All Teams ({allTeams.length})
            </h3>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              </div>
            ) : allTeams.length === 0 ? (
              <div className="text-center py-8 text-slate-500">
                <FiUsers className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p>No teams created yet</p>
                <p className="text-sm">Create your first team to get started</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-96 overflow-y-auto">
                {allTeams.map(team => (
                  <div key={team.id} className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${getTeamColorClass(team.color)}`}>
                          <span className="text-white font-semibold text-sm">
                            {team.name.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-slate-900">{team.name}</h4>
                          <p className="text-slate-600 text-sm mb-2">{team.description}</p>
                          <div className="flex items-center space-x-2">
                            <span className="text-xs text-slate-500">
                              {team.members.length} member{team.members.length !== 1 ? 's' : ''}
                            </span>
                            <span className="text-xs text-slate-400">•</span>
                            <span className="text-xs text-slate-500">
                              {getMemberNames(team.members).join(', ')}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(team)}
                          className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                          title="Edit team"
                        >
                          <FiEdit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(team.id)}
                          className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete team"
                        >
                          <FiTrash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
        </div>
        </div>
      </div>
    </div>
  );
};

export default TeamModal; 