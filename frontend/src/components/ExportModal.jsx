import React, { useState } from 'react';
import { FiDownload, FiX, FiFileText, FiGrid } from 'react-icons/fi';

const ExportModal = ({ isOpen, onClose, tasks, members }) => {
  const [exportFormat, setExportFormat] = useState('csv');
  const [includeFilters, setIncludeFilters] = useState(false);
  const [selectedColumns, setSelectedColumns] = useState([
    'taskId', 'title', 'description', 'status', 'priority', 'assignee', 'dueDate', 'tags'
  ]);

  const columnOptions = [
    { key: 'taskId', label: 'Task ID', default: true },
    { key: 'title', label: 'Title', default: true },
    { key: 'description', label: 'Description', default: true },
    { key: 'status', label: 'Status', default: true },
    { key: 'priority', label: 'Priority', default: true },
    { key: 'assignee', label: 'Assignee', default: true },
    { key: 'dueDate', label: 'Due Date', default: true },
    { key: 'tags', label: 'Tags', default: true },
    { key: 'createdAt', label: 'Created Date', default: false },
    { key: 'updatedAt', label: 'Updated Date', default: false },
    { key: 'comments', label: 'Comments Count', default: false }
  ];

  const formatDate = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  };

  const formatTags = (tags) => {
    if (!tags || !Array.isArray(tags)) return '';
    return tags.join(', ');
  };

  const formatAssignee = (assignee) => {
    if (!assignee) return 'Unassigned';
    return assignee.name || 'Unknown';
  };

  const exportToCSV = () => {
    const headers = selectedColumns.map(col => {
      const option = columnOptions.find(opt => opt.key === col);
      return option ? option.label : col;
    });

    const csvContent = [
      headers.join(','),
      ...tasks.map(task => {
        return selectedColumns.map(col => {
          let value = '';
          switch (col) {
            case 'taskId':
              value = task.taskId || `TASK-${String(task.id).padStart(4, '0')}`;
              break;
            case 'title':
              value = task.title || '';
              break;
            case 'description':
              value = (task.description || '').replace(/"/g, '""');
              break;
            case 'status':
              value = task.status || '';
              break;
            case 'priority':
              value = task.priority || '';
              break;
            case 'assignee':
              value = formatAssignee(task.assignee);
              break;
            case 'dueDate':
              value = formatDate(task.dueDate || task.due_date);
              break;
            case 'tags':
              value = formatTags(task.tags);
              break;
            case 'createdAt':
              value = formatDate(task.createdAt || task.created_at);
              break;
            case 'updatedAt':
              value = formatDate(task.updatedAt || task.updated_at);
              break;
            case 'comments':
              value = task.comments ? task.comments.length : 0;
              break;
            default:
              value = task[col] || '';
          }
          // Escape commas and quotes
          if (value.includes(',') || value.includes('"') || value.includes('\n')) {
            value = `"${value}"`;
          }
          return value;
        }).join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `tasks_export_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportToExcel = () => {
    // For Excel export, we'll use a library like xlsx
    // For now, we'll create a CSV that Excel can open
    exportToCSV();
  };

  const handleExport = () => {
    if (exportFormat === 'csv') {
      exportToCSV();
    } else {
      exportToExcel();
    }
    onClose();
  };

  const toggleColumn = (columnKey) => {
    setSelectedColumns(prev => 
      prev.includes(columnKey) 
        ? prev.filter(col => col !== columnKey)
        : [...prev, columnKey]
    );
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <FiDownload className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900">Export Tasks</h2>
              <p className="text-sm text-slate-600">
                Export {tasks.length} task{tasks.length !== 1 ? 's' : ''} to your preferred format
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <FiX className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Export Format */}
          <div>
            <h3 className="text-sm font-medium text-slate-900 mb-3">Export Format</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setExportFormat('csv')}
                className={`flex items-center space-x-3 p-3 rounded-lg border-2 transition-colors ${
                  exportFormat === 'csv'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <FiFileText className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-medium">CSV</div>
                  <div className="text-xs text-slate-500">Compatible with Excel</div>
                </div>
              </button>
              
              <button
                onClick={() => setExportFormat('excel')}
                className={`flex items-center space-x-3 p-3 rounded-lg border-2 transition-colors ${
                  exportFormat === 'excel'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <FiGrid className="h-5 w-5" />
                <div className="text-left">
                  <div className="font-medium">Excel</div>
                  <div className="text-xs text-slate-500">Native Excel format</div>
                </div>
              </button>
            </div>
          </div>

          {/* Columns Selection */}
          <div>
            <h3 className="text-sm font-medium text-slate-900 mb-3">Select Columns</h3>
            <div className="grid grid-cols-2 gap-2">
              {columnOptions.map((option) => (
                <label key={option.key} className="flex items-center space-x-2 p-2 hover:bg-slate-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedColumns.includes(option.key)}
                    onChange={() => toggleColumn(option.key)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm text-slate-700">{option.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Export Options */}
          <div>
            <h3 className="text-sm font-medium text-slate-900 mb-3">Export Options</h3>
            <label className="flex items-center space-x-2 p-2 hover:bg-slate-50 rounded cursor-pointer">
              <input
                type="checkbox"
                checked={includeFilters}
                onChange={(e) => setIncludeFilters(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
              <span className="text-sm text-slate-700">Include current filters in export</span>
            </label>
          </div>

          {/* Preview */}
          <div>
            <h3 className="text-sm font-medium text-slate-900 mb-3">Preview</h3>
            <div className="bg-slate-50 rounded-lg p-4 max-h-40 overflow-y-auto">
              <div className="text-xs text-slate-600 mb-2">
                Showing first 3 tasks of {tasks.length} total
              </div>
              <div className="space-y-2">
                {tasks.slice(0, 3).map((task, index) => (
                  <div key={index} className="text-xs text-slate-700">
                    <strong>{task.taskId || `TASK-${String(task.id).padStart(4, '0')}`}</strong> - {task.title}
                  </div>
                ))}
                {tasks.length > 3 && (
                  <div className="text-xs text-slate-500 italic">
                    ... and {tasks.length - 3} more tasks
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-slate-200">
          <button
            onClick={onClose}
            className="px-4 py-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleExport}
            className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <FiDownload className="h-4 w-4" />
            <span>Export {exportFormat.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal; 