import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from './TaskCard';

const Column = ({ id, title, icon, tasks, onAddTask, onEditTask, onDeleteTask }) => {
  const { setNodeRef } = useDroppable({
    id: id,
  });

  const getColumnColor = (columnId) => {
    switch (columnId) {
      case 'todo':
        return {
          bg: 'bg-blue-50 dark:bg-blue-900/20',
          border: 'border-blue-200 dark:border-blue-700',
          header: 'bg-blue-500 dark:bg-blue-600',
          text: 'text-blue-700 dark:text-blue-300'
        };
      case 'inprogress':
        return {
          bg: 'bg-yellow-50 dark:bg-yellow-900/20',
          border: 'border-yellow-200 dark:border-yellow-700',
          header: 'bg-yellow-500 dark:bg-yellow-600',
          text: 'text-yellow-700 dark:text-yellow-300'
        };
      case 'done':
        return {
          bg: 'bg-green-50 dark:bg-green-900/20',
          border: 'border-green-200 dark:border-green-700',
          header: 'bg-green-500 dark:bg-green-600',
          text: 'text-green-700 dark:text-green-300'
        };
      default:
        return {
          bg: 'bg-slate-50 dark:bg-slate-800',
          border: 'border-slate-200 dark:border-slate-700',
          header: 'bg-slate-500 dark:bg-slate-600',
          text: 'text-slate-700 dark:text-slate-300'
        };
    }
  };

  const colors = getColumnColor(id);

  return (
    <div className={`w-80 flex-shrink-0 ${colors.bg} ${colors.border} border rounded-lg`}>
      {/* Column Header */}
      <div className={`${colors.header} px-4 py-3 rounded-t-lg flex items-center justify-between`}>
        <div className="flex items-center space-x-2">
          <span className="text-lg">{icon}</span>
          <h3 className="font-semibold text-white">{title}</h3>
          <span className="bg-white/20 text-white text-xs font-medium px-2 py-1 rounded-full">
            {tasks.length}
          </span>
        </div>
      </div>

      {/* Column Content */}
      <div className="p-4">
        <div 
          ref={setNodeRef} 
          className={`p-2 rounded-lg transition-colors ${
            tasks.length > 0 
              ? 'min-h-[400px] border-2 border-dashed border-slate-200 hover:border-slate-400 bg-white/50' 
              : 'min-h-[200px] border-2 border-dashed border-slate-300/50 hover:border-slate-400/50 bg-slate-50/30 dark:bg-slate-800/30'
          }`}
          data-column-id={id}
        >
          {tasks.length > 0 ? (
            <SortableContext items={tasks.map(task => task.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-3">
                {tasks.map((task, index) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    index={index}
                    onEdit={onEditTask}
                    onDelete={onDeleteTask}
                  />
                ))}
              </div>
            </SortableContext>
          ) : (
            <div className="flex flex-col items-center justify-center h-full min-h-[180px] text-slate-400">
              <div className="text-4xl mb-2 opacity-50">📋</div>
              <p className="text-sm font-medium">No tasks yet</p>
              <p className="text-xs opacity-75">Drop tasks here or create new ones</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Column;
