import React from 'react';
import { useBoard } from '../context/BoardContext';
import Timeline from '../components/Timeline';

const TimelinePage = () => {
  const { columns } = useBoard();
  
  // Flatten all tasks from all columns
  const allTasks = Object.values(columns || {}).flat();

  return (
    <div className="p-6">
      <Timeline tasks={allTasks} />
    </div>
  );
};

export default TimelinePage; 