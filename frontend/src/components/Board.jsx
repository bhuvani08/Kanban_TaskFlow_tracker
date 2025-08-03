import React, { useState, useEffect, useMemo } from 'react';
import { useBoard } from '../context/BoardContext';
import { FiGrid, FiFilter, FiPlus, FiRefreshCw, FiDownload } from 'react-icons/fi';
import Column from './Column';
import ListView from './ListView';
import Modal from './Modal';
import Analytics from './Analytics';
import ExportModal from './ExportModal';
import BoardModal from './BoardModal';
import BoardSettingsModal from './BoardSettingsModal';
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';

const Board = () => {
  const { columns, addTask, updateTask, loading, currentBoardId, setCurrentBoardId, members, deleteTask } = useBoard();
  const [viewType, setViewType] = useState('columns'); // columns, list
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilters, setActiveFilters] = useState({});
  const [showFilterDropdown, setShowFilterDropdown] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [editingTask, setEditingTask] = useState(null);
  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [assigneeSearchTerm, setAssigneeSearchTerm] = useState('');
  const [boards, setBoards] = useState([]);

  // Load boards for the dropdown
  useEffect(() => {
    const loadBoards = async () => {
      try {
        const token = localStorage.getItem('token');
        
        const response = await fetch('/api/boards', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setBoards(data.boards || []);
        } else {
          const errorText = await response.text();
          
          // Check if we got HTML instead of JSON
          if (errorText.includes('<!DOCTYPE') || errorText.includes('<html>')) {
            alert('Backend server is not responding. Please ensure the backend is running on port 5000.');
          }
          
          // Fallback to mock boards for testing
          setBoards([
            { id: 1, name: 'Main Project' },
            { id: 2, name: 'Design Sprint' },
            { id: 3, name: 'Testing & QA' }
          ]);
        }
      } catch (error) {
        console.error('Failed to load boards:', error);
        // Fallback to mock boards for testing
        setBoards([
          { id: 1, name: 'Main Project' },
          { id: 2, name: 'Design Sprint' },
          { id: 3, name: 'Testing & QA' }
        ]);
      }
    };
    
    loadBoards();
    
    // Make the refresh function globally available
    window.refreshBoardList = loadBoards;
    
    // Listen for board creation events
    const handleBoardCreated = () => {
      loadBoards();
    };
    
    window.addEventListener('boardCreated', handleBoardCreated);
    
    return () => {
      window.removeEventListener('boardCreated', handleBoardCreated);
    };
  }, []);

  // Close filter dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showFilterDropdown && !event.target.closest('.filter-dropdown')) {
        setShowFilterDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showFilterDropdown]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    
    if (!over) {
      return;
    }
    
    // Get the task being dragged
    const taskId = active.id;
    const sourceColumn = active.data.current?.sourceDroppableId;
    const destinationColumn = over.id;
    
    // Don't do anything if dropping in the same column
    if (sourceColumn === destinationColumn) {
      return;
    }
    
    // Find the task in the source column
    const sourceTasks = columns[sourceColumn] || [];
    const taskIndex = sourceTasks.findIndex(task => task.id.toString() === taskId.toString());
    
    if (taskIndex === -1) {
      console.error('Task not found in source column');
      return;
    }
    
    // Update the task status based on destination column
    const newStatus = destinationColumn;
    
    try {
      // Update the task status in the backend
      await updateTask(taskId, { status: newStatus });
    } catch (error) {
      console.error('Failed to update task status:', error);
    }
  };

  const handleAddTask = (newTask) => {
    addTask(newTask);
    setIsModalOpen(false);
    setEditingTask(null);
    setModalMode('create');
  };

  const handleEditTask = (task) => {
    setEditingTask(task);
    setModalMode('edit');
    setIsModalOpen(true);
  };

  const handleDeleteTask = (taskId) => {
    deleteTask(taskId);
  };

  const openCreateModal = (columnId) => {
    setEditingTask(null);
    setModalMode('create');
    setIsModalOpen(true);
  };

  const handleCreateBoard = async (boardData) => {
    try {
      // TODO: Implement board creation API call
      alert('Board creation feature coming soon!');
    } catch (error) {
      console.error('Failed to create board:', error);
    }
  };



  // Filter and search tasks
  const filteredColumns = useMemo(() => {
    const filtered = {};
    
    Object.keys(columns).forEach(columnKey => {
      let columnTasks = columns[columnKey] || [];
      
      // Apply search filter
      if (searchTerm) {
        columnTasks = columnTasks.filter(task => 
          task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          task.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          task.taskId?.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      // Apply status filter
      if (activeFilters.status && activeFilters.status.length > 0) {
        columnTasks = columnTasks.filter(task => 
          activeFilters.status.includes(task.status)
        );
      }
      
      // Apply priority filter
      if (activeFilters.priority && activeFilters.priority.length > 0) {
        columnTasks = columnTasks.filter(task => 
          activeFilters.priority.includes(task.priority)
        );
      }
      
      // Apply assignee filter
      if (activeFilters.assignee && activeFilters.assignee.length > 0) {
        columnTasks = columnTasks.filter(task => 
          task.assignee && activeFilters.assignee.includes(task.assignee.id)
        );
      }
      
      filtered[columnKey] = columnTasks;
    });

    return filtered;
  }, [columns, searchTerm, activeFilters]);

  // Memoize the flattened tasks array to prevent infinite re-renders
  const flattenedTasks = useMemo(() => {
    const tasks = Object.values(filteredColumns).flat();
    return tasks;
  }, [filteredColumns]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-cyan-50 via-blue-50 to-cyan-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading board...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-slate-900 dark:to-slate-800">
      <div className="flex flex-col h-full max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                {/* View Toggle */}
                <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
                  <button
                    onClick={() => setViewType('columns')}
                    className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                      viewType === 'columns'
                        ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                    title="Board View"
                  >
                    <FiGrid className="h-4 w-4" />
                  </button>
                </div>

                {/* Board View Toggle (only for board mode) */}
                {viewType === 'columns' && (
                  <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
                    <button
                      onClick={() => setViewType('columns')}
                      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                        viewType === 'columns'
                          ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      Columns
                    </button>
                    <button
                      onClick={() => setViewType('list')}
                      className={`px-3 py-1 rounded-md text-sm font-medium transition-colors ${
                        viewType === 'list'
                          ? 'bg-white dark:bg-slate-600 text-slate-900 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      List
                    </button>
                  </div>
                )}
              </div>

              {/* Search Bar */}
              {viewType === 'columns' && (
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Search tasks..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:border-slate-600 dark:text-white dark:placeholder-slate-400"
                    />
                    <svg className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                  
                  {/* Filter Button */}
                  <div className="relative">
                    <button
                      onClick={() => setShowFilterDropdown(!showFilterDropdown)}
                      className="flex items-center space-x-2 px-3 py-2 border border-slate-300 rounded-lg hover:bg-slate-50 dark:bg-slate-700 dark:border-slate-600 dark:hover:bg-slate-600 transition-colors"
                    >
                      <FiFilter className="h-4 w-4" />
                      <span className="text-sm">Filter</span>
                      {Object.keys(activeFilters).length > 0 && (
                        <span className="bg-blue-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {Object.keys(activeFilters).length}
                        </span>
                      )}
                    </button>
                    
                    {/* Filter Dropdown */}
                    {showFilterDropdown && (
                      <div className="filter-dropdown absolute top-full left-0 mt-2 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg z-50">
                        <div className="p-4 space-y-4">
                          {/* Status Filter */}
                          <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Status</label>
                            <div className="space-y-2">
                              {['todo', 'inprogress', 'done'].map(status => (
                                <label key={status} className="flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={activeFilters.status?.includes(status) || false}
                                    onChange={(e) => {
                                      const currentStatuses = activeFilters.status || [];
                                      if (e.target.checked) {
                                        setActiveFilters({
                                          ...activeFilters,
                                          status: [...currentStatuses, status]
                                        });
                                      } else {
                                        setActiveFilters({
                                          ...activeFilters,
                                          status: currentStatuses.filter(s => s !== status)
                                        });
                                      }
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-2 text-sm text-slate-700 dark:text-slate-300 capitalize">{status}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          
                          {/* Priority Filter */}
                          <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Priority</label>
                            <div className="space-y-2">
                              {['low', 'medium', 'high'].map(priority => (
                                <label key={priority} className="flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={activeFilters.priority?.includes(priority) || false}
                                    onChange={(e) => {
                                      const currentPriorities = activeFilters.priority || [];
                                      if (e.target.checked) {
                                        setActiveFilters({
                                          ...activeFilters,
                                          priority: [...currentPriorities, priority]
                                        });
                                      } else {
                                        setActiveFilters({
                                          ...activeFilters,
                                          priority: currentPriorities.filter(p => p !== priority)
                                        });
                                      }
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-2 text-sm text-slate-700 dark:text-slate-300 capitalize">{priority}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          
                          {/* Assignee Filter */}
                          <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Assignee</label>
                            
                            {/* Assignee Search */}
                            <div className="mb-3">
                              <input
                                type="text"
                                placeholder="Search assignees..."
                                value={assigneeSearchTerm}
                                onChange={(e) => setAssigneeSearchTerm(e.target.value)}
                                className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:text-white dark:placeholder-slate-400"
                              />
                            </div>
                            
                            <div className="space-y-2 max-h-32 overflow-y-auto">
                              {members
                                .filter(member => 
                                  member.name.toLowerCase().includes(assigneeSearchTerm.toLowerCase())
                                )
                                .sort((a, b) => a.name.localeCompare(b.name))
                                .map(member => (
                                <label key={member.id} className="flex items-center">
                                  <input
                                    type="checkbox"
                                    checked={activeFilters.assignee?.includes(member.id) || false}
                                    onChange={(e) => {
                                      const currentAssignees = activeFilters.assignee || [];
                                      if (e.target.checked) {
                                        setActiveFilters({
                                          ...activeFilters,
                                          assignee: [...currentAssignees, member.id]
                                        });
                                      } else {
                                        setActiveFilters({
                                          ...activeFilters,
                                          assignee: currentAssignees.filter(a => a !== member.id)
                                        });
                                      }
                                    }}
                                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                  />
                                  <span className="ml-2 text-sm text-slate-700 dark:text-slate-300">{member.name}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                          
                          {/* Clear Filters */}
                          {Object.keys(activeFilters).length > 0 && (
                            <button
                              onClick={() => setActiveFilters({})}
                              className="w-full px-3 py-2 text-sm text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 border border-red-200 dark:border-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            >
                              Clear All Filters
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3">
              {/* Board Selector */}
              <div className="relative">
                <select
                  value={currentBoardId ? String(currentBoardId) : ''}
                  onChange={(e) => setCurrentBoardId(e.target.value ? parseInt(e.target.value) : null)}
                  className="px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-slate-700 dark:border-slate-600 dark:text-white"
                >
                  <option value="">Select Board</option>
                  {boards.map(board => (
                    <option key={board.id} value={board.id}>{board.name}</option>
                  ))}
                </select>
              </div>

              {/* Refresh Boards Button */}
              <button
                onClick={() => {
                  try {
                    if (window.refreshBoardList) {
                      window.refreshBoardList();
                    } else {
                      // Call the loadBoards function directly if global function is not available
                      const loadBoards = async () => {
                        try {
                          const token = localStorage.getItem('token');
                          
                          const response = await fetch('/api/boards', {
                            headers: {
                              'Authorization': `Bearer ${token}`,
                              'Content-Type': 'application/json'
                            }
                          });
                          
                          if (response.ok) {
                            const data = await response.json();
                            setBoards(data.boards || []);
                          } else {
                            console.error('Failed to load boards, status:', response.status);
                          }
                        } catch (error) {
                          console.error('Failed to load boards:', error);
                        }
                      };
                      loadBoards();
                    }
                  } catch (error) {
                    console.error('Error in manual refresh:', error);
                  }
                }}
                className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors dark:text-slate-300 dark:hover:text-slate-100 dark:hover:bg-slate-700 cursor-pointer"
                title="Refresh board list"
              >
                <FiRefreshCw className="h-4 w-4" />
              </button>

              {/* Analytics Button */}
              <button
                onClick={() => setShowAnalytics(true)}
                className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiDownload className="h-4 w-4" />
                <span className="text-sm font-medium">Analytics</span>
              </button>

              {/* Export Button */}
              <button
                onClick={() => setShowExportModal(true)}
                className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <FiDownload className="h-4 w-4" />
                <span className="text-sm font-medium">Export</span>
              </button>

              {/* Add Task Button */}
              <button
                onClick={() => openCreateModal('todo')}
                className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <FiPlus className="h-4 w-4" />
                <span className="text-sm font-medium">Add Task</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          <div className="max-w-7xl mx-auto">
            {!currentBoardId ? (
              // No board selected
              <div className="flex items-center justify-center h-64">
                <div className="text-center">
                  <div className="text-6xl mb-4">📋</div>
                  <h3 className="text-xl font-semibold text-slate-700 dark:text-slate-300 mb-2">
                    No Board Selected
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 mb-4">
                    Please select a board from the dropdown above to view tasks
                  </p>
                </div>
              </div>
            ) : viewType === 'columns' ? (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <div className="flex space-x-6 p-6 overflow-x-auto">
                  <Column
                    id="todo"
                    title="To Do"
                    icon="📋"
                    tasks={filteredColumns.todo || []}
                    onEditTask={handleEditTask}
                    onDeleteTask={handleDeleteTask}
                  />
                  <Column
                    id="inprogress"
                    title="In Progress"
                    icon="⚡"
                    tasks={filteredColumns.inprogress || []}
                    onEditTask={handleEditTask}
                    onDeleteTask={handleDeleteTask}
                  />
                  <Column
                    id="done"
                    title="Done"
                    icon="✅"
                    tasks={filteredColumns.done || []}
                    onEditTask={handleEditTask}
                    onDeleteTask={handleDeleteTask}
                  />
                </div>
              </DndContext>
            ) : (
              <div className="p-6">
                <ListView tasks={flattenedTasks} onEditTask={handleEditTask} onDeleteTask={handleDeleteTask} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Analytics Modal */}
      {showAnalytics && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Analytics</h2>
              <button
                onClick={() => setShowAnalytics(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6">
              <Analytics boardId={currentBoardId} />
            </div>
          </div>
        </div>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <ExportModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          tasks={flattenedTasks}
        />
      )}

      {/* Task Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          mode={modalMode}
          task={editingTask}
          onSubmit={handleAddTask} // Changed to handleAddTask as per original logic
          members={members}
        />
      )}

      {/* Board Modal */}
      {isBoardModalOpen && (
        <BoardModal
          isOpen={isBoardModalOpen}
          onClose={() => setIsBoardModalOpen(false)}
          onSubmit={handleCreateBoard}
        />
      )}

      {/* Board Settings Modal */}
      {isSettingsModalOpen && (
        <BoardSettingsModal
          isOpen={isSettingsModalOpen}
          onClose={() => setIsSettingsModalOpen(false)}
          currentBoardId={currentBoardId}
          boardName="Current Board"
          members={members}
        />
      )}
    </div>
  );
};

export default Board;
