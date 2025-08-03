import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiUsers, FiArrowLeft, FiEdit, FiUserPlus, FiUserMinus, FiSearch, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const TeamDetail = () => {
  const { user } = useAuth();
  const { teamId } = useParams();
  const navigate = useNavigate();
  const [team, setTeam] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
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
    { name: 'Teal', value: 'teal', class: 'bg-teal-500' },
    { name: 'Indigo', value: 'indigo', class: 'bg-indigo-500' },
    { name: 'Pink', value: 'pink', class: 'bg-pink-500' }
  ];

  useEffect(() => {
    loadTeamData();
  }, [teamId]);

  const loadTeamData = async () => {
    try {
      setLoading(true);
      const [teamsResponse, usersResponse] = await Promise.all([
        api.teams.getTeams(),
        api.users.getUsers()
      ]);
      
      const currentTeam = teamsResponse.teams.find(t => t.id === parseInt(teamId));
      if (currentTeam) {
        setTeam(currentTeam);
        setFormData({
          name: currentTeam.name,
          description: currentTeam.description,
          members: currentTeam.members.map(m => m.id),
          color: currentTeam.color
        });
      }
      setUsers(usersResponse.users || []);
    } catch (error) {
      console.error('Failed to load team data:', error);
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
      await api.teams.updateTeam(parseInt(teamId), formData);
      await loadTeamData(); // Reload team data
      setShowEditModal(false);
    } catch (error) {
      console.error('Failed to update team:', error);
      alert('Failed to update team. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!team) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Team not found</h2>
          <button
            onClick={() => navigate('/teams')}
            className="text-blue-600 hover:text-blue-700"
          >
            Back to Teams
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/teams')}
                className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <FiArrowLeft className="h-5 w-5" />
              </button>
              <div className="flex items-center space-x-3">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getTeamColorClass(team.color)}`}>
                  <span className="text-white font-semibold text-lg">
                    {team.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <h1 className="text-3xl font-bold text-slate-900">{team.name}</h1>
                  <p className="text-slate-600">{team.description}</p>
                </div>
              </div>
            </div>
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowEditModal(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiEdit className="h-4 w-4" />
                <span>Edit Team</span>
              </button>
            )}
          </div>
        </div>

        {/* Team Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-blue-100 rounded-lg">
                <FiUsers className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Total Members</p>
                <p className="text-2xl font-bold text-slate-900">{team.members.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-green-100 rounded-lg">
                <div className={`w-6 h-6 rounded ${getTeamColorClass(team.color)}`}></div>
              </div>
              <div>
                <p className="text-sm text-slate-600">Team Color</p>
                <p className="text-2xl font-bold text-slate-900 capitalize">{team.color}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-purple-100 rounded-lg">
                <FiUserPlus className="h-6 w-6 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-slate-600">Available Users</p>
                <p className="text-2xl font-bold text-slate-900">{users.length - team.members.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Team Members */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200">
          <div className="p-6 border-b border-slate-200">
            <h2 className="text-xl font-semibold text-slate-900">Team Members</h2>
            <p className="text-slate-600 mt-1">
              {user?.role === 'admin' ? 'Manage team members and their roles' : 'View team members'}
            </p>
          </div>
          
          <div className="p-6">
            {team.members.length === 0 ? (
              <div className="text-center py-8">
                <FiUsers className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p className="text-slate-500">No members in this team yet</p>
                {user?.role === 'admin' ? (
                  <p className="text-sm text-slate-400">Click "Edit Team" to add members</p>
                ) : (
                  <p className="text-sm text-slate-400">Contact an admin to add team members</p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {team.members.map(member => {
                  const memberName = member.name || member.user?.name || 'Unknown User';
                  const memberEmail = member.email || member.user?.email || 'unknown@example.com';
                  return (
                    <div key={member.id || member.user_id} className="flex items-center space-x-3 p-3 bg-slate-50 rounded-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          {memberName.split(' ').map(n => n[0]).join('')}
                        </span>
                      </div>
                      <div className="flex-1">
                        <p className="font-medium text-slate-900">{memberName}</p>
                        <p className="text-sm text-slate-500">{memberEmail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Edit Team Modal */}
        {showEditModal && user?.role === 'admin' && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-900">Edit Team</h2>
                  <button
                    onClick={() => setShowEditModal(false)}
                    className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
                  >
                    <FiX className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-6">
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
                    
                    {/* Search Current Members */}
                    {formData.members.length > 0 && (
                      <div className="mb-3">
                        <div className="relative">
                          <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                          <input
                            type="text"
                            placeholder="Search current members..."
                            className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                          />
                        </div>
                      </div>
                    )}
                    
                    {formData.members.length === 0 ? (
                      <p className="text-sm text-slate-500 italic">No members added yet</p>
                    ) : (
                      <div className="space-y-2">
                        {formData.members.map(memberId => {
                          const member = users.find(m => m.id === memberId);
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
                        {users.filter(user => !formData.members.includes(user.id) && 
                          user.name.toLowerCase().includes(memberSearchTerm.toLowerCase())).length} available
                      </span>
                    </div>
                    
                    {/* Search Users */}
                    <div className="mb-3">
                      <div className="relative">
                        <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
                        <input
                          type="text"
                          placeholder="Search users to add..."
                          value={memberSearchTerm}
                          onChange={(e) => setMemberSearchTerm(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                        />
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-32 overflow-y-auto">
                      {users
                        .filter(user => !formData.members.includes(user.id) && 
                          user.name.toLowerCase().includes(memberSearchTerm.toLowerCase()))
                        .map(user => (
                          <div key={user.id} className="flex items-center justify-between p-2 hover:bg-slate-100 rounded cursor-pointer">
                            <span className="text-sm text-slate-700">{user.name}</span>
                            <button
                              type="button"
                              onClick={() => setFormData(prev => ({ 
                                ...prev, 
                                members: [...prev.members, user.id] 
                              }))}
                              className="flex items-center space-x-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
                            >
                              <FiUserPlus className="h-3 w-3" />
                              <span>Add</span>
                            </button>
                          </div>
                        ))}
                    </div>
                    {users.filter(user => !formData.members.includes(user.id) && 
                      user.name.toLowerCase().includes(memberSearchTerm.toLowerCase())).length === 0 && (
                      <p className="text-sm text-slate-500 italic">No users found</p>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-3 pt-4">
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Update Team
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEditModal(false)}
                    className="px-4 py-2 text-slate-600 hover:text-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TeamDetail; 