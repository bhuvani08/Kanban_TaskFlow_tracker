import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { FiUser, FiMail, FiUsers, FiShield, FiCalendar } from 'react-icons/fi';
import api from '../services/api';

const Profile = () => {
  const { user } = useAuth();
  const [userTeams, setUserTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const loadUserTeams = async () => {
      try {
        setLoading(true);
        const teamsResponse = await api.teams.getTeams();
        
        // Filter teams where the current user is a member
        const userTeamsList = teamsResponse.teams.filter(team => 
          team.members.some(member => member.email === user?.email)
        );
        
        setUserTeams(userTeamsList);
      } catch (err) {
        console.error('Error loading user teams:', err);
        setError('Failed to load team information');
      } finally {
        setLoading(false);
      }
    };

    if (user) {
      loadUserTeams();
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading profile...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100">
      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-24 h-24 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-white text-2xl font-bold">
                {user?.name?.split(' ').map(n => n[0]).join('') || 'U'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mb-2">{user?.name || 'User'}</h1>
            <p className="text-slate-600">{user?.role || 'Member'}</p>
          </div>

          {/* User Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Personal Information</h2>
              
              <div className="space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <FiUser className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Full Name</p>
                    <p className="text-slate-900">{user?.name || 'Not provided'}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <FiMail className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Email Address</p>
                    <p className="text-slate-900">{user?.email || 'Not provided'}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <FiShield className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Role</p>
                    <p className="text-slate-900 capitalize">{user?.role || 'Member'}</p>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                    <FiCalendar className="h-5 w-5 text-orange-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-500">Member Since</p>
                    <p className="text-slate-900">
                      {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Team Memberships */}
            <div className="space-y-6">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Team Memberships</h2>
              
              {userTeams.length > 0 ? (
                <div className="space-y-4">
                  {userTeams.map((team) => (
                    <div key={team.id} className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-lg flex items-center justify-center">
                          <FiUsers className="h-5 w-5 text-white" />
                        </div>
                        <div className="flex-1">
                          <h3 className="font-medium text-slate-900">{team.name}</h3>
                          <p className="text-sm text-slate-600">{team.description}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {team.member_count} member{team.member_count !== 1 ? 's' : ''}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <FiUsers className="h-8 w-8 text-slate-400" />
                  </div>
                  <p className="text-slate-500">No team memberships found</p>
                  <p className="text-sm text-slate-400 mt-1">You haven't been added to any teams yet.</p>
                </div>
              )}
            </div>
          </div>

          {/* Statistics */}
          <div className="border-t border-slate-200 pt-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Activity Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-blue-50 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <FiUsers className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-blue-600">{userTeams.length}</p>
                    <p className="text-sm text-blue-600">Teams</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-purple-50 rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <FiShield className="h-4 w-4 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-purple-600 capitalize">{user?.role || 'Member'}</p>
                    <p className="text-sm text-purple-600">Role</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile; 