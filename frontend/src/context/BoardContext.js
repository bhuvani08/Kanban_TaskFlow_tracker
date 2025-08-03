import React, { createContext, useContext, useState, useEffect } from 'react';
import { tasksAPI, usersAPI } from '../services/api';

const BoardContext = createContext();

export const useBoard = () => {
  const context = useContext(BoardContext);
  if (!context) {
    throw new Error('useBoard must be used within a BoardProvider');
  }
  return context;
};

export const BoardProvider = ({ children }) => {
  const [currentBoardId, setCurrentBoardId] = useState(null); // No default board
  const [columns, setColumns] = useState({
    todo: [],
    inprogress: [],
    done: []
  });
  const [members, setMembers] = useState([]);
  const [boardSettings, setBoardSettings] = useState({
    name: 'My Kanban Board',
    description: 'A collaborative task management board',
    visibility: 'team',
    allowComments: true,
    allowAttachments: true
  });
  const [loading, setLoading] = useState(true);

  // Load initial data
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        setLoading(true);
        
        // Check if user is authenticated
        const token = localStorage.getItem('token');
        if (!token) {
          // No token, use mock data
          loadMockData();
          setLoading(false);
          return;
        }
        
        // Load users/members - with team-based filtering
        if (currentBoardId) {
          try {
            // Get board details to find team_id
            const boardResponse = await fetch(`/api/boards/${currentBoardId}`, {
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              }
            });
            
            if (boardResponse.ok) {
              const boardData = await boardResponse.json();
              const board = boardData.board;
              
              // Board data loaded successfully
              
              if (board && board.team_id) {
                // Load team members
                const teamResponse = await fetch(`/api/teams/${board.team_id}`, {
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  }
                });
                
                if (teamResponse.ok) {
                  const teamData = await teamResponse.json();
                  const teamMembers = teamData.team?.members || [];
                  
                  // Team members loaded successfully
                  
                  // Use team members as-is; if none, the dropdown will show only "Unassigned"
                  setMembers(teamMembers);
                } else {
                  console.error('❌ Team API failed:', teamResponse.status, teamResponse.statusText);
                  // Team not found; clear member list so dropdown shows Unassigned only
                  setMembers([]);
                }
              } else {
                // No team assigned, show no members (only "Unassigned" option)
                setMembers([]);
              }
            } else {
              // Board not found, show no members (only "Unassigned" option)
              setMembers([]);
            }
          } catch (error) {
            console.error('Failed to load team members:', error);
            // Show no members on error (only "Unassigned" option)
            setMembers([]);
          }
        } else {
          // No board selected, show no members (only "Unassigned" option)
          setMembers([]);
        }
        
        // Only load tasks if a board is selected
        if (currentBoardId) {
          const tasksResponse = await tasksAPI.getTasks(currentBoardId);
          if (tasksResponse.columns) {
            // Transform backend data to match frontend expectations
            const transformedColumns = {};
            Object.keys(tasksResponse.columns).forEach(columnKey => {
              // Remove duplicates based on task ID
              const uniqueTasks = [];
              const seenTaskIds = new Set();
              
              tasksResponse.columns[columnKey].forEach((task, index) => {
                if (!seenTaskIds.has(task.id)) {
                  seenTaskIds.add(task.id);
                  const transformedTask = {
                    ...task,
                    taskId: `TASK-${String(task.id).padStart(4, '0')}`, // Generate task ID
                    dueDate: task.due_date, // Map due_date to dueDate
                    createdAt: task.created_at, // Map created_at to createdAt
                    updatedAt: task.updated_at, // Map updated_at to updatedAt
                    assignee: task.assignee || null, // Ensure assignee is properly set
                    comments: task.comments || [] // Ensure comments is properly set
                  };
                  uniqueTasks.push(transformedTask);
                }
              });
              
              transformedColumns[columnKey] = uniqueTasks;
            });
            setColumns(transformedColumns);
          } else {
            // Clear columns if no tasks found
            setColumns({ todo: [], inprogress: [], done: [] });
          }
        } else {
          // No board selected, clear columns
          setColumns({ todo: [], inprogress: [], done: [] });
        }
        
        setLoading(false);
      } catch (error) {
        console.error('Failed to load initial data:', error);
        // Fallback to mock data if API fails
        loadMockData();
        setLoading(false);
      }
    };

    const loadMockData = () => {
      const mockMembers = [
        { id: 1, name: 'John Doe', email: 'john@example.com', role: 'admin', avatar: 'https://ui-avatars.com/api/?name=John+Doe&background=random' },
        { id: 2, name: 'Jane Smith', email: 'jane@example.com', role: 'contributor', avatar: 'https://ui-avatars.com/api/?name=Jane+Smith&background=random' },
        { id: 3, name: 'Mike Johnson', email: 'mike@example.com', role: 'contributor', avatar: 'https://ui-avatars.com/api/?name=Mike+Johnson&background=random' }
      ];

      const mockTasks = {
        todo: [
          {
            id: 1,
            taskId: 'TASK-0001',
            title: 'Design new homepage',
            description: 'Create wireframes and mockups for the new homepage design',
            assignee: mockMembers[0],
            priority: 'high',
            dueDate: '2024-01-15',
            tags: ['design', 'frontend'],
            comments: [
              { id: 1, user: mockMembers[0], text: 'Starting with wireframes', timestamp: new Date().toISOString() }
            ],
            createdAt: new Date().toISOString()
          },
          {
            id: 2,
            taskId: 'TASK-0002',
            title: 'Setup CI/CD pipeline',
            description: 'Configure automated testing and deployment pipeline',
            assignee: mockMembers[1],
            priority: 'medium',
            dueDate: '2024-01-20',
            tags: ['devops', 'backend'],
            comments: [],
            createdAt: new Date().toISOString()
          }
        ],
        inprogress: [
          {
            id: 3,
            taskId: 'TASK-0003',
            title: 'Implement user authentication',
            description: 'Add login/signup functionality with JWT tokens',
            assignee: mockMembers[2],
            priority: 'high',
            dueDate: '2024-01-10',
            tags: ['backend', 'security'],
            comments: [
              { id: 2, user: mockMembers[2], text: 'JWT implementation complete', timestamp: new Date().toISOString() }
            ],
            createdAt: new Date().toISOString()
          }
        ],
        done: [
          {
            id: 4,
            taskId: 'TASK-0004',
            title: 'Project setup',
            description: 'Initialize React project with Tailwind CSS',
            assignee: mockMembers[0],
            priority: 'low',
            dueDate: '2024-01-05',
            tags: ['setup'],
            comments: [],
            createdAt: new Date().toISOString()
          }
        ]
      };

      setMembers(mockMembers);
      setColumns(mockTasks);
    };

    loadInitialData();
  }, [currentBoardId]); // Reload when currentBoardId changes

  const addTask = async (task) => {
    try {
      const response = await tasksAPI.createTask(currentBoardId, {
        title: task.title,
        description: task.description,
        status: 'todo',
        priority: task.priority,
        due_date: task.dueDate,
        tags: task.tags,
        assignee_id: task.assignee?.id
      });

      if (response.task) {
        const newTask = {
          ...response.task,
          taskId: `TASK-${String(response.task.id).padStart(4, '0')}`,
          assignee: task.assignee,
          comments: []
        };

        setColumns(prev => ({
          ...prev,
          todo: [...prev.todo, newTask]
        }));
      }
    } catch (error) {
      console.error('Failed to create task:', error);
      // Fallback to local state if API fails
      const newTask = {
        id: `task-${Date.now()}`,
        ...task,
        createdAt: new Date().toISOString(),
        comments: []
      };

      setColumns(prev => ({
        ...prev,
        todo: [...prev.todo, newTask]
      }));
    }
  };

  const updateTask = async (taskId, updates) => {
    try {
      console.log('Updating task:', taskId, 'with updates:', updates);
      
      await tasksAPI.updateTask(taskId, {
        title: updates.title,
        description: updates.description,
        priority: updates.priority,
        due_date: updates.dueDate,
        tags: updates.tags,
        assignee_id: updates.assignee?.id,
        status: updates.status // Add status field
      });

      console.log('Task updated successfully, refreshing board data...');
      // Refresh the entire board data to ensure consistency
      await refreshBoardData();
    } catch (error) {
      console.error('Failed to update task:', error);
      // Fallback to local state if API fails
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(columnKey => {
          newColumns[columnKey] = newColumns[columnKey].map(task =>
            task.id === taskId ? { ...task, ...updates } : task
          );
        });
        return newColumns;
      });
    }
  };

  const refreshBoardData = async () => {
    try {
      // Load team-based members if a board is selected
      const token = localStorage.getItem('token');
      if (currentBoardId) {
        try {
          // Get board details to find team_id
          const boardResponse = await fetch(`/api/boards/${currentBoardId}`, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
          
          if (boardResponse.ok) {
            const boardData = await boardResponse.json();
            const board = boardData.board;
            
            if (board && board.team_id) {
              // Load team members
              const teamResponse = await fetch(`/api/teams/${board.team_id}`, {
                headers: {
                  'Authorization': `Bearer ${token}`,
                  'Content-Type': 'application/json'
                }
              });
              
              if (teamResponse.ok) {
                const teamData = await teamResponse.json();
                setMembers(teamData.members || []);
              } else {
                // Fallback to all users if team not found
                const usersResponse = await usersAPI.getUsers();
                setMembers(usersResponse.users || []);
              }
            } else {
              // No team assigned, load all users
              const usersResponse = await usersAPI.getUsers();
              setMembers(usersResponse.users || []);
            }
          } else {
            // Fallback to all users if board not found
            const usersResponse = await usersAPI.getUsers();
            setMembers(usersResponse.users || []);
          }
        } catch (error) {
          console.error('Failed to load team members:', error);
          // Fallback to all users
          const usersResponse = await usersAPI.getUsers();
          setMembers(usersResponse.users || []);
        }
      } else {
        // No board selected, load all users
        const usersResponse = await usersAPI.getUsers();
        setMembers(usersResponse.users || []);
      }
      
      // Load tasks for the current board only
      const tasksResponse = await tasksAPI.getTasks(currentBoardId);
      if (tasksResponse.columns) {
        const transformedColumns = {};
        Object.keys(tasksResponse.columns).forEach(columnKey => {
          transformedColumns[columnKey] = tasksResponse.columns[columnKey].map((task, index) => ({
            ...task,
            taskId: `TASK-${String(task.id).padStart(4, '0')}`,
            dueDate: task.due_date,
            createdAt: task.created_at,
            updatedAt: task.updated_at,
            assignee: task.assignee || null,
            comments: task.comments || []
          }));
        });
        setColumns(transformedColumns);
      }
    } catch (error) {
      console.error('Failed to refresh board data:', error);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await tasksAPI.deleteTask(taskId);
      
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(columnKey => {
          newColumns[columnKey] = newColumns[columnKey].filter(task => task.id !== taskId);
        });
        return newColumns;
      });
    } catch (error) {
      console.error('Failed to delete task:', error);
      // Fallback to local state if API fails
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(columnKey => {
          newColumns[columnKey] = newColumns[columnKey].filter(task => task.id !== taskId);
        });
        return newColumns;
      });
    }
  };

  const moveTask = async (source, destination) => {
    if (!destination) return;

    try {
      // Get the task being moved
      const sourceColumn = columns[source.droppableId] || [];
      const taskToMove = sourceColumn[source.index];
      
      if (!taskToMove) {
        console.error('Task not found at source index');
        return;
      }

      // Update local state immediately for better UX
      const sourceTasks = Array.from(sourceColumn);
      const [moved] = sourceTasks.splice(source.index, 1);
      const destinationTasks = Array.from(columns[destination.droppableId] || []);
      destinationTasks.splice(destination.index, 0, moved);

      setColumns(prev => ({
        ...prev,
        [source.droppableId]: sourceTasks,
        [destination.droppableId]: destinationTasks
      }));

      // Try to update backend
      await tasksAPI.moveTask({
        task_id: parseInt(taskToMove.id),
        source: source,
        destination: destination
      });
    } catch (error) {
      console.error('Failed to move task:', error);
      // If API fails, revert the local change
      const sourceTasks = Array.from(columns[source.droppableId] || []);
      const [moved] = sourceTasks.splice(source.index, 1);
      const destinationTasks = Array.from(columns[destination.droppableId] || []);
      destinationTasks.splice(destination.index, 0, moved);

      setColumns(prev => ({
        ...prev,
        [source.droppableId]: sourceTasks,
        [destination.droppableId]: destinationTasks
      }));
    }
  };

  const addComment = (taskId, comment) => {
    const newComment = {
      id: Date.now(),
      user: comment.user,
      text: comment.text,
      timestamp: new Date().toISOString()
    };

    setColumns(prev => {
      const newColumns = { ...prev };
      Object.keys(newColumns).forEach(columnKey => {
        newColumns[columnKey] = newColumns[columnKey].map(task =>
          task.id === taskId 
            ? { ...task, comments: [...task.comments, newComment] }
            : task
        );
      });
      return newColumns;
    });
  };

  const addMember = (member) => {
    const newMember = {
      id: Date.now(),
      ...member,
      avatar: `https://ui-avatars.com/api/?name=${member.name}&background=random`
    };
    setMembers(prev => [...prev, newMember]);
  };

  const removeMember = (memberId) => {
    setMembers(prev => prev.filter(member => member.id !== memberId));
  };

  const updateBoardSettings = (settings) => {
    setBoardSettings(prev => ({ ...prev, ...settings }));
  };

  const value = {
    columns,
    members,
    boardSettings,
    loading,
    currentBoardId,
    addTask,
    updateTask,
    deleteTask,
    moveTask,
    addComment,
    addMember,
    removeMember,
    updateBoardSettings,
    setCurrentBoardId,
    refreshBoardData
  };

  return (
    <BoardContext.Provider value={value}>
      {children}
    </BoardContext.Provider>
  );
}; 