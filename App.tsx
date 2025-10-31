import React from 'react';
import { Header } from './components/Header';
import { ChatInterface } from './components/ChatInterface';
import { useRestaurantChat } from './hooks/useRestaurantChat';

const App: React.FC = () => {
  const {
    messages,
    connectionState,
    startSession,
    stopSession,
  } = useRestaurantChat();

  const backgroundPattern = `
    <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">
      <g fill="#4A2E2A" fill-opacity="0.04">
        <path d="M10 10 C 5 10, 5 5, 10 5 S 15 5, 15 10 S 10 15, 10 10 M30 10 L 28 30 L 32 30 Z M50 10 L 55 15 L 50 20 Z M70 10 C 65 10, 65 5, 70 5 S 75 5, 75 10 S 70 15, 70 10 M90 10 L 88 30 L 92 30 Z M10 50 L 15 55 L 10 60 Z M30 50 C 25 50, 25 45, 30 45 S 35 45, 35 50 S 30 55, 30 50 M50 50 L 48 70 L 52 70 Z M70 50 L 75 55 L 70 60 Z M90 50 C 85 50, 85 45, 90 45 S 95 45, 95 50 S 90 55, 90 50 M10 90 L 8 110 L 12 110 Z M30 90 L 35 95 L 30 100 Z M50 90 C 45 90, 45 85, 50 85 S 55 85, 55 90 S 50 95, 50 90 M70 90 L 68 110 L 72 110 Z M90 90 L 95 95 L 90 100 Z"/>
      </g>
    </svg>
  `;

  const backgroundStyle = {
    backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(backgroundPattern)}")`,
  };

  return (
    <div className="flex flex-col h-screen bg-[#FDF7E4] text-[#4A2E2A] font-sans" style={backgroundStyle}>
      <Header />
      <main className="flex-1 flex flex-col overflow-hidden">
        <ChatInterface
          messages={messages}
          connectionState={connectionState}
          startSession={startSession}
          stopSession={stopSession}
        />
      </main>
    </div>
  );
};

export default App;