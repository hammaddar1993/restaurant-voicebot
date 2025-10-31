import React, { useRef, useEffect } from 'react';
import { Message, ConnectionState } from '../types';
import { Icon } from './Icon';
import { StatusIndicator } from './StatusIndicator';

interface ChatInterfaceProps {
  messages: Message[];
  connectionState: ConnectionState;
  startSession: () => void;
  stopSession: () => void;
}

const ChatBubble: React.FC<{ message: Message }> = ({ message }) => {
  const baseClasses = "max-w-xs md:max-w-md lg:max-w-lg px-5 py-3 rounded-2xl mb-2 break-words shadow-md";
  const roleClasses = {
    user: "bg-[#FF6347] text-white self-end rounded-br-lg",
    model: "bg-white text-[#4A2E2A] self-start rounded-bl-lg border border-gray-200",
    system: "bg-transparent text-orange-700/80 self-center text-sm italic text-center w-full max-w-full shadow-none",
  };

  return (
    <div className={`w-full flex ${message.role === 'user' ? 'justify-end' : message.role === 'model' ? 'justify-start' : 'justify-center'}`}>
      <div className={`${baseClasses} ${roleClasses[message.role]}`}>
        {message.text}
      </div>
    </div>
  );
};

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  messages,
  connectionState,
  startSession,
  stopSession,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const isSessionActive = connectionState === ConnectionState.CONNECTED || connectionState === ConnectionState.CONNECTING;

  const handleButtonClick = () => {
    if (isSessionActive) {
      stopSession();
    } else {
      startSession();
    }
  };

  const getButtonContent = () => {
    switch (connectionState) {
      case ConnectionState.CONNECTING:
        return <Icon name="loader" className="w-10 h-10 animate-spin" />;
      case ConnectionState.CONNECTED:
        return <Icon name="mic_off" className="w-8 h-8" />;
      case ConnectionState.ERROR:
        return <Icon name="refresh" className="w-8 h-8" />;
      case ConnectionState.IDLE:
      default:
        return <Icon name="mic" className="w-8 h-8" />;
    }
  };
  
  const getButtonClass = () => {
     switch (connectionState) {
      case ConnectionState.CONNECTED:
        return "bg-gray-700 hover:bg-gray-800 shadow-[0_0_15px_rgba(55,65,81,0.7)]";
      case ConnectionState.CONNECTING:
        return "bg-gray-500 cursor-not-allowed";
      case ConnectionState.ERROR:
         return "bg-yellow-500 hover:bg-yellow-600 shadow-[0_0_15px_rgba(234,179,8,0.7)]";
      case ConnectionState.IDLE:
      default:
        return "bg-red-500 hover:bg-red-600 shadow-[0_0_20px_rgba(239,68,68,0.8)]";
    }
  }

  return (
    <div className="flex-1 flex flex-col p-4 overflow-hidden">
      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto p-4 rounded-lg bg-white/60 backdrop-blur-sm shadow-inner">
        {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-gray-700 text-center">
                <Icon name="restaurant" className="w-16 h-16 mb-4 text-[#FF6347]"/>
                <p className="text-xl font-bold">Welcome! I'm Resto.</p>
                <p>Tap the microphone button and let me know how I can help.</p>
            </div>
        )}
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}
      </div>
      <div className="pt-4 flex flex-col items-center justify-center">
        <StatusIndicator state={connectionState} />
        <button
          onClick={handleButtonClick}
          disabled={connectionState === ConnectionState.CONNECTING}
          className={`relative w-20 h-20 rounded-full flex items-center justify-center text-white transition-all duration-300 ease-in-out focus:outline-none focus:ring-4 focus:ring-opacity-50 ${getButtonClass()}`}
        >
          {getButtonContent()}
        </button>
      </div>
    </div>
  );
};