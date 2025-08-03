import React, { useState, useEffect } from 'react';
import { format, parseISO, isAfter, isBefore, addDays } from 'date-fns';
import { FiClock, FiCheckCircle, FiAlertCircle } from 'react-icons/fi';

const Timeline = ({ tasks = [] }) => {
  const [timelineData, setTimelineData] = useState({
    metrics: { total: 0, completed: 0, inProgress: 0, todo: 0, overdue: 0, upcoming: 0 },
    events: []
  });

  // Process tasks when they change
  useEffect(() => {
    console.log('Timeline received tasks:', tasks.length);
    
    if (!tasks || tasks.length === 0) {
      setTimelineData({
        metrics: { total: 0, completed: 0, inProgress: 0, todo: 0, overdue: 0, upcoming: 0 },
        events: []
      });
      return;
    }

    const allTasks = tasks;
    const now = new Date();
    
    // Calculate progress metrics
    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter(task => task.status === 'done').length;
    const inProgressTasks = allTasks.filter(task => task.status === 'inprogress').length;
    const todoTasks = allTasks.filter(task => task.status === 'todo').length;
    
    console.log('Timeline metrics:', { totalTasks, completedTasks, inProgressTasks, todoTasks });
    
    // Calculate overdue tasks
    const overdueTasks = allTasks.filter(task => {
      if (!task.dueDate) return false;
      try {
        return isBefore(parseISO(task.dueDate), now);
      } catch (error) {
        console.error('Error parsing due date for overdue check:', task.dueDate, error);
        return false;
      }
    });
    
    // Calculate upcoming deadlines
    const upcomingDeadlines = allTasks.filter(task => {
      if (!task.dueDate) return false;
      try {
        return isAfter(parseISO(task.dueDate), now) && 
               isBefore(parseISO(task.dueDate), addDays(now, 7));
      } catch (error) {
        console.error('Error parsing due date for upcoming check:', task.dueDate, error);
        return false;
      }
    });

    console.log('Overdue tasks:', overdueTasks.length);
    console.log('Upcoming deadlines:', upcomingDeadlines.length);

    // Generate timeline events
    const events = [];
    
    // Add milestone events
    allTasks.forEach(task => {
      // Add deadline events
      if (task.dueDate) {
        try {
          events.push({
            type: 'deadline',
            date: parseISO(task.dueDate),
            task: task,
            isOverdue: isBefore(parseISO(task.dueDate), now)
          });
        } catch (error) {
          console.error('Error processing task due date for timeline:', task.dueDate, error);
        }
      }
      
      // Add completed events
      if (task.status === 'done') {
        try {
          const completionDate = task.updatedAt || task.createdAt;
          events.push({
            type: 'completed',
            date: new Date(completionDate),
            task: task
          });
        } catch (error) {
          console.error('Error processing completed task for timeline:', error);
        }
      }
    });

    // Sort events by date (most recent first)
    events.sort((a, b) => b.date - a.date);

    console.log('Timeline events created:', events.length);

    setTimelineData({
      metrics: {
        total: totalTasks,
        completed: completedTasks,
        inProgress: inProgressTasks,
        todo: todoTasks,
        overdue: overdueTasks.length,
        upcoming: upcomingDeadlines.length
      },
      events: events.slice(0, 20) // Show last 20 events
    });
  }, [tasks]);

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-red-600 dark:text-red-400';
      case 'medium':
        return 'text-yellow-600 dark:text-yellow-400';
      case 'low':
        return 'text-green-600 dark:text-green-400';
      default:
        return 'text-slate-600 dark:text-slate-400';
    }
  };

  const getProgressPercentage = () => {
    if (timelineData.metrics?.total === 0) return 0;
    return Math.round((timelineData.metrics?.completed / timelineData.metrics?.total) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Progress Overview */}
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Project Progress</h2>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Overall Progress</span>
            <span className="text-sm text-slate-600 dark:text-slate-400">{getProgressPercentage()}%</span>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
            <div 
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${getProgressPercentage()}%` }}
            ></div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{timelineData.metrics?.total || 0}</div>
            <div className="text-sm text-slate-600 dark:text-slate-400">Total Tasks</div>
          </div>
          <div className="text-center p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">{timelineData.metrics?.completed || 0}</div>
            <div className="text-sm text-slate-600 dark:text-slate-400">Completed</div>
          </div>
          <div className="text-center p-3 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{timelineData.metrics?.inProgress || 0}</div>
            <div className="text-sm text-slate-600 dark:text-slate-400">In Progress</div>
          </div>
          <div className="text-center p-3 bg-red-50 dark:bg-red-900/20 rounded-lg">
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">{timelineData.metrics?.overdue || 0}</div>
            <div className="text-sm text-slate-600 dark:text-slate-400">Overdue</div>
          </div>
        </div>
      </div>

      {/* Timeline Events */}
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Recent Activity</h3>
        
        {timelineData.events?.length > 0 ? (
          <div className="space-y-4">
            {timelineData.events.map((event, index) => (
              <div key={index} className="flex items-start space-x-4">
                {/* Timeline Dot */}
                <div className={`w-3 h-3 rounded-full mt-2 ${
                  event.type === 'completed' 
                    ? 'bg-green-500' 
                    : event.isOverdue 
                    ? 'bg-red-500' 
                    : 'bg-blue-500'
                }`}></div>
                
                {/* Event Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {event.type === 'completed' ? (
                        <FiCheckCircle className="h-4 w-4 text-green-500" />
                      ) : event.isOverdue ? (
                        <FiAlertCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <FiClock className="h-4 w-4 text-blue-500" />
                      )}
                      <span className="text-sm font-medium text-slate-900 dark:text-white">
                        {event.type === 'completed' ? 'Task Completed' : 'Task Deadline'}
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {format(event.date, 'MMM dd, yyyy')}
                    </span>
                  </div>
                  
                  <div className="mt-1">
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      {event.task?.title}
                    </div>
                    {event.task?.priority && (
                      <div className={`text-xs ${getPriorityColor(event.task.priority)}`}>
                        {event.task.priority} priority
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <FiClock className="h-12 w-12 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
            <p className="text-slate-500 dark:text-slate-400">No recent activity</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Timeline; 