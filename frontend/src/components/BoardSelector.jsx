import React, { useState, useEffect } from 'react';
import { FiGrid, FiPlus, FiChevronDown, FiChevronUp } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const BoardSelector = ({ currentBoardId, onBoardChange, onCreateBoard }) => {
  const { user } = useAuth();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const loadBoards = async () => {
      try {
        const response = await api.boards.getBoards();
        setBoards(response.boards || []);
      } catch (error) {
        console.error('Failed to load boards:', error);
        // Fallback to default boards
        setBoards([
          { id: 1, name: 'Main Project', description: 'Primary project board' },
          { id: 2, name: 'Design Sprint', description: 'Design tasks' },
          { id: 3, name: 'Testing & QA', description: 'Testing tasks' }
        ]);
      } finally {
        setLoading(false);
      }
    };

    loadBoards();
  }, []);

  const currentBoard = boards.find(board => board.id === currentBoardId) || boards[0];

  if (loading) {
    return (
      <div className="flex items-center space-x-2 px-4 py-2 bg-white rounded-lg border border-slate-200">
        <FiGrid className="h-4 w-4 text-slate-600" />
        <span className="font-medium text-slate-900">Loading...</span>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-4 py-2 bg-white rounded-lg border border-slate-200 hover:border-slate-300 transition-colors"
      >
        <FiGrid className="h-4 w-4 text-slate-600" />
        <span className="font-medium text-slate-900">
          {currentBoard.name}
          {currentBoard.team && (
            <span className="text-xs text-slate-500 ml-1">({currentBoard.team.name})</span>
          )}
        </span>
        {isOpen ? <FiChevronUp className="h-4 w-4 text-slate-600" /> : <FiChevronDown className="h-4 w-4 text-slate-600" />}
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-64 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-50">
          <div className="px-4 py-2 border-b border-slate-100">
            <h3 className="text-sm font-medium text-slate-900">Switch Board</h3>
          </div>
          
          {boards.map((board) => (
            <button
              key={board.id}
              onClick={() => {
                onBoardChange(board.id);
                setIsOpen(false);
              }}
              className={`w-full px-4 py-3 text-left hover:bg-slate-50 transition-colors ${
                board.id === currentBoardId ? 'bg-blue-50 text-blue-700' : 'text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">{board.name}</div>
                  <div className="text-xs text-slate-500">
                    {board.team ? `${board.team.name} • ${board.description}` : board.description}
                  </div>
                </div>
                {board.id === currentBoardId && (
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                )}
              </div>
            </button>
          ))}
          
          {/* Only show Create Board option for admins */}
          {user?.role === 'admin' && (
            <div className="border-t border-slate-100 mt-2 pt-2">
              <button
                onClick={() => {
                  onCreateBoard();
                  setIsOpen(false);
                }}
                className="w-full px-4 py-3 text-left text-blue-600 hover:bg-blue-50 transition-colors flex items-center space-x-2"
              >
                <FiPlus className="h-4 w-4" />
                <span>Create New Board</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default BoardSelector; 