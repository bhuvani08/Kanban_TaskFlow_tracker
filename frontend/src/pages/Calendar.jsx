import React from 'react';
import { useBoard } from '../context/BoardContext';
import Calendar from '../components/Calendar';

const CalendarPage = () => {
  const { columns } = useBoard();
  
  // Flatten all tasks from all columns
  const allTasks = Object.values(columns || {}).flat();

  return (
    <div className="p-6">
      <Calendar tasks={allTasks} />
    </div>
  );
};

export default CalendarPage; 