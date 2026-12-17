import React from 'react';

const ProgressBar = ({ progress = 0 }) => {
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs font-medium text-slate-500 mb-1">
        <span>Work Progress</span>
        <span className="text-amber-700 font-bold">{progress}%</span>
      </div>
      <div className="w-full bg-slate-100 border border-slate-200 rounded-full h-2.5 overflow-hidden">
        <div
          className="bg-gradient-to-r from-amber-500 to-amber-600 h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
};

export default ProgressBar;
