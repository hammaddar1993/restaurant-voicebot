import React from 'react';
import { Icon } from './Icon';

export const Header: React.FC = () => {
  return (
    <header className="bg-[#FF6347]/95 backdrop-blur-sm p-4 border-b-2 border-red-700/50 flex items-center justify-center shadow-lg">
      <div className="flex items-center space-x-3">
        <Icon name="restaurant" className="w-8 h-8 text-[#FFC107]" />
        <h1 className="text-2xl font-extrabold tracking-wider text-white" style={{ textShadow: '2px 2px 4px rgba(0,0,0,0.3)' }}>
          Resto
        </h1>
      </div>
    </header>
  );
};