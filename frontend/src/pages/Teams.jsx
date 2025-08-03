import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiUsers, FiPlus, FiSearch, FiEdit, FiTrash2, FiUserPlus, FiUserMinus, FiArrowLeft, FiArrowRight, FiX } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Teams = () => {
  const { user } = useAuth();
  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [memberSearchTerm, setMemberSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    members: [],
    color: 'blue'
  });

  const teamsPerPage = 10;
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
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [teamsResponse, usersResponse] = await Promise.all([
        api.teams.getTeams(),
        api.users.getUsers()
      ]);
      
      setTeams(teamsResponse.teams || []);
      setUsers(usersResponse.users || []);
    } catch (error) {
      console.error('Failed to load data:', error);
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
        await api.teams.updateTeam(editingTeam.id, formData);
        setTeams(prev => prev.map(team => 
          team.id === editingTeam.id 
            ? { ...team, ...formData }
            : team
        ));
        setEditingTeam(null);
      } else {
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
      members: team.members.map(member => member.id),
      color: team.color
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (teamId) => {
    if (window.confirm('Are you sure you want to delete this team?')) {
      try {
        await api.teams.deleteTeam(teamId);
        setTeams(prev => prev.filter(team => team.id !== teamId));
      } catch (error) {
        console.error('Failed to delete team:', error);
        alert('Failed to delete team. Please try again.');
      }
    }
  };

  // Filter teams based on search term
  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    team.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredTeams.length / teamsPerPage);
  const startIndex = (currentPage - 1) * teamsPerPage;
  const endIndex = startIndex + teamsPerPage;
  const currentTeams = filteredTeams.slice(startIndex, endIndex);

  const goToPage = (page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Link
                to="/board"
                className="flex items-center space-x-2 px-3 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <FiArrowLeft className="h-4 w-4" />
                <span className="text-sm font-medium">Back to Boards</span>
              </Link>
              <div className="p-2 bg-blue-100 rounded-lg">
                <FiUsers className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-slate-900">Teams</h1>
                <p className="text-slate-600">
                  {user?.role === 'admin' ? 'Manage global teams for all boards' : 'View teams and their members'}
                </p>
              </div>
            </div>
            {user?.role === 'admin' && (
              <button
                onClick={() => setShowCreateForm(true)}
                className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiPlus className="h-4 w-4" />
                <span>Create New Team</span>
              </button>
            )}
          </div>
        </div>

        {/* Search and Filters */}
        <div className="mb-6">
          <div className="relative">
            <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Teams Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : currentTeams.length === 0 ? (
          <div className="text-center py-12">
            <FiUsers className="h-16 w-16 mx-auto mb-4 text-slate-300" />
            <h3 className="text-lg font-medium text-slate-900 mb-2">
              {searchTerm ? 'No teams found' : 'No teams available'}
            </h3>
            <p className="text-slate-600">
              {searchTerm ? 'Try adjusting your search terms' : user?.role === 'admin' ? 'Create your first team to get started' : 'No teams have been created yet'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentTeams.map(team => (
              <div key={team.id} className="bg-white rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getTeamColorClass(team.color)}`}>
                        <span className="text-white font-semibold text-sm">
                          {team.name.charAt(0).toUpperCase()}
                        </span>
                      </div>
                                             <div>
                         <Link 
                           to={`/teams/${team.id}`}
                           className="font-semibold text-slate-900 hover:text-blue-600 transition-colors cursor-pointer"
                         >
                           {team.name}
                         </Link>
                         <p className="text-sm text-slate-600">{team.description}</p>
                       </div>
                    </div>
                    {user?.role === 'admin' && (
                      <div className="flex items-center space-x-1">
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
                    )}
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">
                        {team.members.length} member{team.members.length !== 1 ? 's' : ''}
                      </span>
                      <span className="text-xs text-slate-400 bg-slate-100 px-2 py-1 rounded">
                        {team.color}
                      </span>
                    </div>
                    
                    {/* Team Members List */}
                    <div className="space-y-2">
                      <div className="text-xs font-medium text-slate-700">Members:</div>
                      {team.members && team.members.length > 0 ? (
                        <div className="space-y-1">
                          {team.members.map((member) => (
                            <div key={member.id || member.user_id} className="flex items-center space-x-2 text-xs">
                              <div className="w-4 h-4 bg-slate-200 rounded-full flex items-center justify-center">
                                <span className="text-xs font-medium text-slate-600">
                                  {member.name?.charAt(0) || member.user?.name?.charAt(0) || 'U'}
                                </span>
                              </div>
                              <span className="text-slate-600">
                                {member.name || member.user?.name || 'Unknown User'}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-400 italic">No members assigned</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-8">
            <div className="text-sm text-slate-600">
              Showing {startIndex + 1} to {Math.min(endIndex, filteredTeams.length)} of {filteredTeams.length} teams
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
                className="p-2 text-slate-600 hover:text-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <FiArrowLeft className="h-4 w-4" />
              </button>
              
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => goToPage(page)}
                  className={`px-3 py-2 text-sm rounded-lg transition-colors ${
                    page === currentPage
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {page}
                </button>
              ))}
              
              <button
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                className="p-2 text-slate-600 hover:text-slate-800 disabled:text-slate-400 disabled:cursor-not-allowed rounded-lg transition-colors"
              >
                <FiArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Create/Edit Team Modal */}
        {showCreateForm && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="p-6 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-slate-900">
                    {editingTeam ? 'Edit Team' : 'Create New Team'}
                  </h2>
                  <button
                    onClick={() => {
                      setShowCreateForm(false);
                      setEditingTeam(null);
                      setMemberSearchTerm('');
                      setFormData({
                        name: '',
                        description: '',
                        members: [],
                        color: 'blue'
                      });
                    }}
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
                    {users.filter(user => !formData.members.includes(user.id)).length === 0 && (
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
                       setMemberSearchTerm('');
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
          </div>
        )}
      </div>
    </div>
  );
};

export default Teams; 