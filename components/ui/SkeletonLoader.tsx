import React from 'react';

export const TaskSkeleton: React.FC = () => {
  return (
    <div className="space-y-3 w-full">
      {[1, 2, 3].map((i) => (
        <div key={i} className="w-full h-16 bg-gray-200 rounded-loah animate-pulse flex items-center justify-between px-4">
          <div className="flex items-center gap-3 w-2/3">
            <div className="w-5 h-5 rounded bg-gray-300 animate-pulse" />
            <div className="h-4 bg-gray-300 rounded w-full animate-pulse" />
          </div>
          <div className="w-16 h-6 bg-gray-300 rounded-full animate-pulse" />
        </div>
      ))}
    </div>
  );
};

export const RoutineSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-white rounded-loah border border-gray-200 p-5 space-y-4 shadow-sm animate-pulse">
          <div className="flex items-center justify-between">
            <div className="w-1/2 h-5 bg-gray-200 rounded animate-pulse" />
            <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="w-full h-3 bg-gray-100 rounded animate-pulse" />
            <div className="w-5/6 h-3 bg-gray-100 rounded animate-pulse" />
          </div>
          <div className="flex items-center justify-between pt-2">
            <div className="w-16 h-8 bg-gray-200 rounded-loah animate-pulse" />
            <div className="w-20 h-8 bg-gray-200 rounded-loah animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const JournalSkeleton: React.FC = () => {
  return (
    <div className="space-y-4 w-full">
      {[1, 2].map((i) => (
        <div key={i} className="bg-white p-5 rounded-loah border border-gray-200 shadow-sm animate-pulse space-y-3">
          <div className="flex justify-between items-center">
            <div className="w-1/3 h-5 bg-gray-200 rounded animate-pulse" />
            <div className="w-20 h-4 bg-gray-200 rounded animate-pulse" />
          </div>
          <div className="space-y-2">
            <div className="w-full h-4 bg-gray-100 rounded animate-pulse" />
            <div className="w-full h-4 bg-gray-100 rounded animate-pulse" />
            <div className="w-2/3 h-4 bg-gray-100 rounded animate-pulse" />
          </div>
          <div className="flex gap-2">
            <div className="w-12 h-5 bg-gray-200 rounded-full animate-pulse" />
            <div className="w-16 h-5 bg-gray-200 rounded-full animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
};

export const CardSkeleton: React.FC = () => {
  return (
    <div className="bg-white rounded-loah border border-gray-200 p-5 space-y-4 shadow-sm animate-pulse w-full">
      <div className="w-1/3 h-5 bg-gray-200 rounded animate-pulse" />
      <div className="space-y-2">
        <div className="w-full h-3 bg-gray-100 rounded animate-pulse" />
        <div className="w-5/6 h-3 bg-gray-100 rounded animate-pulse" />
      </div>
    </div>
  );
};
