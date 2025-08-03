import React, { useState, useEffect } from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from 'date-fns';
import { FiChevronLeft, FiChevronRight, FiCalendar, FiClock } from 'react-icons/fi';
import { Link } from 'react-router-dom';

const Calendar = ({ tasks = [] }) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasksByDate, setTasksByDate] = useState({});

  // Process tasks when they change
  useEffect(() => {
    console.log('Calendar processing tasks:', tasks);
    
    const tasksMap = {};
    
    tasks.forEach(task => {
      if (task.dueDate) {
        try {
          const dueDate = format(new Date(task.dueDate), 'yyyy-MM-dd');
          if (!tasksMap[dueDate]) {
            tasksMap[dueDate] = [];
          }
          tasksMap[dueDate].push(task);
          console.log(`Added task ${task.id} to date ${dueDate}`);
        } catch (error) {
          console.error('Error processing task due date:', task.dueDate, error);
        }
      }
    });
    
    console.log('Final tasks map:', tasksMap);
    setTasksByDate(tasksMap);
  }, [tasks]);

  const nextMonth = () => {
    setCurrentDate(addMonths(currentDate, 1));
  };

  const prevMonth = () => {
    setCurrentDate(subMonths(currentDate, 1));
  };

  const getDaysInMonth = () => {
    const start = startOfWeek(startOfMonth(currentDate));
    const end = endOfWeek(endOfMonth(currentDate));
    return eachDayOfInterval({ start, end });
  };

  const isCurrentMonth = (date) => {
    return isSameMonth(date, currentDate);
  };

  const isToday = (date) => {
    return isSameDay(date, new Date());
  };

  const getTasksForDate = (date) => {
    const dateKey = format(date, 'yyyy-MM-dd');
    return tasksByDate[dateKey] || [];
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300';
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-300';
    }
  };

  const isOverdue = (dueDate) => {
    return new Date(dueDate) < new Date() && new Date(dueDate).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0);
  };

  // Get all unique dates that have tasks
  const allTaskDates = Object.keys(tasksByDate).sort();

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
      {/* Calendar Header */}
      <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center space-x-4">
          <FiCalendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {format(currentDate, 'MMMM yyyy')}
          </h2>
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={prevMonth}
            className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700"
          >
            <FiChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={nextMonth}
            className="p-2 text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-700"
          >
            <FiChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Tasks Summary */}
      {allTaskDates.length > 0 && (
        <div className="p-4 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            All Tasks with Due Dates ({allTaskDates.length} dates)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {allTaskDates.slice(0, 6).map((dateKey) => {
              const tasksForDate = tasksByDate[dateKey];
              return (
                <div key={dateKey} className="bg-slate-50 dark:bg-slate-700 rounded p-2">
                  <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                    {format(new Date(dateKey), 'MMM dd, yyyy')}
                  </div>
                  <div className="space-y-1 mt-1">
                    {tasksForDate.slice(0, 2).map((task, index) => (
                      <div
                        key={index}
                        className={`text-xs p-1 rounded truncate ${
                          isOverdue(task.dueDate) 
                            ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300' 
                            : getPriorityColor(task.priority)
                        }`}
                        title={task.title}
                      >
                        {task.title}
                      </div>
                    ))}
                    {tasksForDate.length > 2 && (
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        +{tasksForDate.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* No Tasks Message */}
      {allTaskDates.length === 0 && (
        <div className="p-8 text-center">
          <FiCalendar className="h-12 w-12 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-600 dark:text-slate-400 mb-2">
            No Tasks with Due Dates
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-500">
            Tasks with due dates will appear here in the calendar view.
          </p>
        </div>
      )}

      {/* Calendar Grid */}
      <div className="p-4">
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-sm font-medium text-slate-500 dark:text-slate-400 py-2">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1">
          {getDaysInMonth().map((date, index) => {
            const tasks = getTasksForDate(date);
            const isCurrentMonthDay = isCurrentMonth(date);
            const isTodayDate = isToday(date);

            return (
              <div
                key={index}
                className={`min-h-[120px] p-2 border border-slate-200 dark:border-slate-700 ${
                  isCurrentMonthDay 
                    ? 'bg-white dark:bg-slate-800' 
                    : 'bg-slate-50 dark:bg-slate-900'
                } ${isTodayDate ? 'ring-2 ring-blue-500' : ''}`}
              >
                <div className={`text-sm font-medium mb-1 ${
                  isCurrentMonthDay 
                    ? 'text-slate-900 dark:text-white' 
                    : 'text-slate-400 dark:text-slate-500'
                } ${isTodayDate ? 'text-blue-600 dark:text-blue-400' : ''}`}>
                  {format(date, 'd')}
                </div>
                
                {/* Tasks for this date */}
                <div className="space-y-1">
                  {tasks.slice(0, 3).map((task, taskIndex) => (
                    <Link
                      key={taskIndex}
                      to={`/task/${task.id}`}
                      className={`text-xs p-1 rounded truncate cursor-pointer hover:opacity-80 hover:scale-105 transition-all duration-200 ${
                        isOverdue(task.dueDate) 
                          ? 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800/30' 
                          : getPriorityColor(task.priority) + ' hover:bg-opacity-80'
                      }`}
                      title={`${task.title} - ${task.priority} priority (Click to view details)`}
                    >
                      <div className="flex items-center space-x-1">
                        <FiClock className="h-3 w-3 flex-shrink-0" />
                        <span className="truncate">{task.title}</span>
                      </div>
                    </Link>
                  ))}
                  {tasks.length > 3 && (
                    <div className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      +{tasks.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Calendar; 