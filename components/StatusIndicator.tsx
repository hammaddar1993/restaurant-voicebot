import React from 'react';
import { ConnectionState } from '../types';

interface StatusIndicatorProps {
  state: ConnectionState;
}

export const StatusIndicator: React.FC<StatusIndicatorProps> = ({ state }) => {
  const statusInfo = {
    [ConnectionState.IDLE]: { text: 'Ready', color: 'bg-gray-400' },
    [ConnectionState.CONNECTING]: { text: 'Connecting...', color: 'bg-yellow-500 animate-pulse' },
    [ConnectionState.CONNECTED]: { text: 'Live', color: 'bg-green-500 animate-pulse' },
    [ConnectionState.ERROR]: { text: 'Connection Error', color: 'bg-red-500' },
  };

  const { text, color } = statusInfo[state];

  return (
    <div className="flex items-center space-x-2 mb-3 px-3 py-1 rounded-full bg-white/80 backdrop-blur-sm shadow">
      <div className={`w-3 h-3 rounded-full ${color}`}></div>
      <span className="text-sm font-medium text-[#4A2E2A]">{text}</span>
    </div>
  );
};