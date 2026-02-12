
import React from 'react';

interface ThinkingIndicatorProps {
  message: string;
}

export const ThinkingIndicator: React.FC<ThinkingIndicatorProps> = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center space-y-4 p-8">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-4 border-blue-500/20 border-t-blue-500 animate-spin"></div>
        <div className="absolute inset-2 rounded-full border-4 border-purple-500/20 border-b-purple-500 animate-spin-slow"></div>
      </div>
      <p className="text-slate-400 animate-pulse font-medium">{message}</p>
      <style>{`
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(-360deg); }
        }
        .animate-spin-slow {
          animation: spin-slow 3s linear infinite;
        }
      `}</style>
    </div>
  );
};
