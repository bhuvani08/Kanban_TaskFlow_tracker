import React, { useState, useEffect } from 'react';
import { FiClock, FiPlus, FiEdit2, FiTrash2, FiCalendar } from 'react-icons/fi';
import { timeTrackingAPI } from '../services/api';

const TimeTracking = ({ taskId, onTimeUpdate }) => {
  const [timeEntries, setTimeEntries] = useState([]);
  const [totalTime, setTotalTime] = useState({ hours: 0, minutes: 0 });
  const [loading, setLoading] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEntry, setEditingEntry] = useState(null);
  const [formData, setFormData] = useState({
    description: '',
    hours: '',
    minutes: '',
    date: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    loadTimeEntries();
  }, [taskId]);

  const loadTimeEntries = async () => {
    try {
      setLoading(true);
      const response = await timeTrackingAPI.getTaskTimeEntries(taskId);
      setTimeEntries(response.time_entries || []);
      setTotalTime(response.total_time || { hours: 0, minutes: 0 });
    } catch (error) {
      console.error('Failed to load time entries:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.hours && !formData.minutes) {
      alert('Please enter at least hours or minutes');
      return;
    }

    try {
      const timeData = {
        description: formData.description,
        hours: parseFloat(formData.hours) || 0,
        minutes: parseInt(formData.minutes) || 0,
        date: formData.date
      };

      if (editingEntry) {
        await timeTrackingAPI.updateTimeEntry(editingEntry.id, timeData);
      } else {
        await timeTrackingAPI.addTimeEntry(taskId, timeData);
      }

      // Reset form
      setFormData({
        description: '',
        hours: '',
        minutes: '',
        date: new Date().toISOString().split('T')[0]
      });
      setEditingEntry(null);
      setShowAddForm(false);

      // Reload time entries
      await loadTimeEntries();
      if (onTimeUpdate) {
        onTimeUpdate();
      }
    } catch (error) {
      console.error('Failed to save time entry:', error);
      alert('Failed to save time entry. Please try again.');
    }
  };

  const handleEdit = (entry) => {
    setEditingEntry(entry);
    setFormData({
      description: entry.description || '',
      hours: entry.hours.toString(),
      minutes: entry.minutes.toString(),
      date: entry.date
    });
    setShowAddForm(true);
  };

  const handleDelete = async (entryId) => {
    if (!window.confirm('Are you sure you want to delete this time entry?')) {
      return;
    }

    try {
      await timeTrackingAPI.deleteTimeEntry(entryId);
      await loadTimeEntries();
      if (onTimeUpdate) {
        onTimeUpdate();
      }
    } catch (error) {
      console.error('Failed to delete time entry:', error);
      alert('Failed to delete time entry. Please try again.');
    }
  };

  const handleCancel = () => {
    setFormData({
      description: '',
      hours: '',
      minutes: '',
      date: new Date().toISOString().split('T')[0]
    });
    setEditingEntry(null);
    setShowAddForm(false);
  };

  const formatTime = (hours, minutes) => {
    const totalHours = hours + Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (totalHours > 0 && remainingMinutes > 0) {
      return `${totalHours}h ${remainingMinutes}m`;
    } else if (totalHours > 0) {
      return `${totalHours}h`;
    } else {
      return `${remainingMinutes}m`;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString();
  };

  return (
    <div className="space-y-4">
      {/* Header with total time */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <FiClock className="h-5 w-5 text-blue-600" />
          <h4 className="text-sm font-medium text-slate-700">Time Tracking</h4>
        </div>
        <div className="text-sm text-slate-600">
          Total: {formatTime(totalTime.hours, totalTime.minutes)}
        </div>
      </div>

      {/* Add Time Entry Form */}
      {showAddForm && (
        <div className="bg-slate-50 rounded-lg p-4">
          <h5 className="text-sm font-medium text-slate-700 mb-3">
            {editingEntry ? 'Edit Time Entry' : 'Add Time Entry'}
          </h5>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Description
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="What did you work on?"
              />
            </div>
            
            <div className="grid grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Hours
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={formData.hours}
                  onChange={(e) => setFormData({ ...formData, hours: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>
              
              <div className="col-span-2">
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Minutes
                </label>
                <input
                  type="number"
                  min="0"
                  max="60"
                  value={formData.minutes}
                  onChange={(e) => {
                    const value = parseInt(e.target.value) || 0;
                    if (value >= 0 && value <= 60) {
                      setFormData({ ...formData, minutes: e.target.value });
                    }
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                />
              </div>
              
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Date
                </label>
                <input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700"
              >
                {editingEntry ? 'Update' : 'Add'}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 text-slate-600 text-sm border border-slate-300 rounded-md hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Time Entries List */}
      {loading ? (
        <div className="text-center py-4">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-sm text-slate-600 mt-2">Loading time entries...</p>
        </div>
      ) : timeEntries.length > 0 ? (
        <div className="space-y-2">
          {timeEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <FiCalendar className="h-4 w-4 text-slate-400" />
                  <span className="text-xs text-slate-500">
                    {formatDate(entry.date)}
                  </span>
                </div>
                {entry.description && (
                  <p className="text-sm text-slate-900 mt-1">
                    {entry.description}
                  </p>
                )}
                <p className="text-sm font-medium text-slate-700 mt-1">
                  {formatTime(entry.hours, entry.minutes)}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => handleEdit(entry)}
                  className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                  title="Edit"
                >
                  <FiEdit2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(entry.id)}
                  className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                  title="Delete"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-4">
          <FiClock className="h-8 w-8 mx-auto text-slate-300 mb-2" />
          <p className="text-sm text-slate-500">No time entries yet</p>
        </div>
      )}

      {/* Add Button */}
      {!showAddForm && (
        <button
          onClick={() => setShowAddForm(true)}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 border-2 border-dashed border-slate-300 rounded-lg text-slate-600 hover:text-slate-700 hover:border-slate-400 transition-colors"
        >
          <FiPlus className="h-4 w-4" />
          <span className="text-sm">Add Time Entry</span>
        </button>
      )}
    </div>
  );
};

export default TimeTracking; 