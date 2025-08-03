import React, { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';
import { FiCalendar, FiMessageSquare, FiTag, FiMoreVertical, FiEdit, FiTrash2, FiClock, FiMove } from 'react-icons/fi';

const TaskCard = ({ task, index, onEdit, onDelete }) => {
  const [showMenu, setShowMenu] = useState(false);
  
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: String(task.id),
    data: {
      task,
      sourceIndex: index,
      sourceDroppableId: task.status || 'todo'
    }
  });

  const getPriorityStyles = (priority) => {
    const styles = {
      high: {
        bg: 'bg-red-100',
        text: 'text-red-700',
        border: 'border-red-200',
        dot: 'bg-red-500'
      },
      medium: {
        bg: 'bg-yellow-100',
        text: 'text-yellow-700',
        border: 'border-yellow-200',
        dot: 'bg-yellow-500'
      },
      low: {
        bg: 'bg-green-100',
        text: 'text-green-700',
        border: 'border-green-200',
        dot: 'bg-green-500'
      }
    };
    return styles[priority] || styles.medium;
  };

  const priorityStyles = getPriorityStyles(task.priority);

  // Only show overdue if task is not completed and has a due date
  const isOverdue = task.dueDate && 
                   task.status !== 'done' && 
                   new Date(task.dueDate) < new Date();

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`bg-white rounded-lg shadow-sm border border-slate-300 p-3 hover:shadow-md transition-all duration-200 ${
        isDragging ? 'rotate-2 shadow-xl' : ''
      } ${
        task.has_invalid_assignment 
          ? 'border-orange-300 bg-orange-50' 
          : isOverdue 
            ? 'border-red-300 bg-red-50' 
            : 'border-slate-300'
      }`}
    >

          {/* Task Header */}
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1 mr-2">
              <div className="flex items-center space-x-2 mb-1">
                <Link
                  to={`/task/${task.id}`}
                  className="text-base font-mono font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded hover:bg-slate-200 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  {task.taskId}
                </Link>
                <div
                  {...listeners}
                  className="flex items-center justify-center p-1 hover:bg-slate-100 rounded cursor-grab active:cursor-grabbing transition-colors"
                  title="Drag to move task"
                >
                  <FiMove className="h-3 w-3 text-slate-400 hover:text-slate-600" />
                </div>
              </div>
              <h3 className="font-semibold text-slate-900 text-sm leading-tight line-clamp-2">
                {task.title}
              </h3>
            </div>
            <div className="relative flex-shrink-0">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(!showMenu);
                }}
                className="p-1 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <FiMoreVertical className="h-4 w-4 text-slate-400" />
              </button>
              
              {showMenu && (
                <div className="absolute right-0 mt-2 w-36 bg-white rounded-xl shadow-lg border border-slate-200 py-2 z-10">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit(task);
                      setShowMenu(false);
                    }}
                    className="flex items-center space-x-2 w-full px-4 py-2 text-left text-slate-700 hover:bg-slate-50"
                  >
                    <FiEdit className="h-4 w-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDelete(task.id);
                      setShowMenu(false);
                    }}
                    className="flex items-center space-x-2 w-full px-4 py-2 text-left text-red-600 hover:bg-red-50"
                  >
                    <FiTrash2 className="h-4 w-4" />
                    <span>Delete</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {task.description && (
            <p className="text-base text-slate-600 mb-2 line-clamp-2 leading-relaxed">
              {task.description}
            </p>
          )}

          {/* Priority Badge */}
          <div className="flex items-center mb-2">
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${priorityStyles.bg} ${priorityStyles.text} ${priorityStyles.border} border`}>
              <div className={`w-2 h-2 ${priorityStyles.dot} rounded-full mr-2`}></div>
              {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
            </span>
          </div>

          {/* Tags */}
          {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-2">
              {task.tags.slice(0, 3).map((tag, index) => (
                <span
                  key={index}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200"
                >
                  <FiTag className="h-3 w-3 mr-1" />
                  {tag}
                </span>
              ))}
              {task.tags.length > 3 && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                  +{task.tags.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Task Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            {/* Assignee */}
            {task.assignee && (
              <div className="flex items-center space-x-2">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                  task.assignee.is_valid === false 
                    ? 'bg-red-500' 
                    : 'bg-gradient-to-r from-blue-500 to-indigo-500'
                }`}>
                  <span className="text-white text-xs font-medium">
                    {task.assignee.name.split(' ').map(n => n[0]).join('')}
                  </span>
                </div>
                <div className="flex flex-col">
                  <span className={`text-xs font-medium ${
                    task.assignee.is_valid === false ? 'text-red-600' : 'text-slate-600'
                  }`}>
                    {task.assignee.name}
                  </span>
                  {task.assignee.is_valid === false && (
                    <span className="text-xs text-red-500">No longer in team</span>
                  )}
                </div>
              </div>
            )}

            {/* Due Date */}
            {task.dueDate && (
              <div className={`flex items-center space-x-1 ${isOverdue ? 'text-red-600' : 'text-slate-600'}`}>
                {isOverdue ? <FiClock className="h-3 w-3" /> : <FiCalendar className="h-3 w-3" />}
                <span className="text-xs font-medium">
                  {isOverdue ? 'Overdue' : format(new Date(task.dueDate), 'MMM dd')}
                </span>
              </div>
            )}
          </div>

                             {/* Comments Count */}
                   {task.comments && task.comments.length > 0 && (
                     <div className="flex items-center space-x-1 mt-2">
                       <FiMessageSquare className="h-3 w-3 text-slate-400" />
                       <span className="text-xs text-slate-500">{task.comments.length} comments</span>
                     </div>
                   )}
                   
                   {/* Add Comment Button */}
                   <button 
                     onClick={(e) => {
                       e.stopPropagation();
                       // TODO: Open comment modal
                     }}
                     className="flex items-center space-x-1 mt-2 text-xs text-slate-500 hover:text-slate-700 transition-colors"
                   >
                     <FiMessageSquare className="h-3 w-3" />
                     <span>Add comment</span>
                   </button>
        </div>
      );
    };

export default TaskCard;
