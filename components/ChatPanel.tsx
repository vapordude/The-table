import React, { useRef, useEffect } from 'react';
import { Message, PlayerState } from '../types';
import { MessageComponent } from './Message';
import { motion } from 'motion/react';
import { BookOpen } from 'lucide-react';

interface ChatPanelProps {
  messages: Message[];
  isGmThinking: boolean;
  isCompanionThinking?: boolean;
  currentPlayer?: string;
  players?: PlayerState[];
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ 
  messages, 
  isGmThinking,
  isCompanionThinking = false,
  currentPlayer = '',
  players = []
}) => {
  const endOfMessagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Smooth scrolling to latest actions
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isGmThinking, isCompanionThinking]);

  return (
    <div className="flex-1 flex flex-col p-4 overflow-hidden bg-gray-950/20">
      <div className="flex-1 overflow-y-auto pr-1.5 custom-scrollbar-chat h-full">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <BookOpen className="w-12 h-12 text-gray-700/60 mb-3 animate-pulse" />
            <p className="text-gray-500 font-serif italic text-sm">The ledger of coordinates and encounters is blank...</p>
          </div>
        )}
        
        {messages.map((msg) => (
          <MessageComponent key={msg.id} message={msg} players={players} />
        ))}
        
        {isGmThinking && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-4 p-4 my-2.5 rounded-2xl border border-emerald-900/10 bg-emerald-950/5"
          >
            <div className="flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center relative">
                <span className="absolute w-2 h-2 rounded-full bg-emerald-500 animate-ping opacity-75" />
                <span className="relative w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </div>
            </div>
            <div className="flex-grow pt-1">
              <div className="text-[13px] font-bold text-emerald-400 uppercase tracking-widest font-serif mb-1.5">Game Master</div>
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] italic text-gray-400 font-serif">The Chronicler weaves the narrative...</span>
                <span className="flex gap-1 items-center mt-1">
                  <span className="w-1.5 h-1.5 bg-emerald-500/85 rounded-full animate-bounce [animation-delay:0s]" />
                  <span className="w-1.5 h-1.5 bg-emerald-500/85 rounded-full animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 bg-emerald-500/85 rounded-full animate-bounce [animation-delay:0.3s]" />
                </span>
              </div>
            </div>
          </motion.div>
        )}

        {isCompanionThinking && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-start gap-4 p-4 my-2.5 rounded-2xl border border-amber-900/10 bg-amber-950/5"
          >
            <div className="flex-shrink-0">
              <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center relative">
                <span className="absolute w-2 h-2 rounded-full bg-amber-500 animate-ping opacity-75" />
                <span className="relative w-1.5 h-1.5 rounded-full bg-amber-505" />
              </div>
            </div>
            <div className="flex-grow pt-1">
              <div className="text-[13px] font-bold text-amber-500 uppercase tracking-widest font-serif mb-1.5">Companion: {currentPlayer}</div>
              <div className="flex items-center gap-2">
                <span className="text-[13.5px] italic text-gray-400 font-serif">Autopilot deciding dynamic action check...</span>
                <span className="flex gap-1 items-center mt-1">
                  <span className="w-1.5 h-1.5 bg-amber-500/85 rounded-full animate-bounce [animation-delay:0s]" />
                  <span className="w-1.5 h-1.5 bg-amber-500/85 rounded-full animate-bounce [animation-delay:0.15s]" />
                  <span className="w-1.5 h-1.5 bg-amber-500/85 rounded-full animate-bounce [animation-delay:0.3s]" />
                </span>
              </div>
            </div>
          </motion.div>
        )}
        <div ref={endOfMessagesRef} />
      </div>

      <style>{`
        .custom-scrollbar-chat::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar-chat::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar-chat::-webkit-scrollbar-thumb {
          background: rgba(75, 85, 99, 0.25);
          border-radius: 4px;
        }
        .custom-scrollbar-chat::-webkit-scrollbar-thumb:hover {
          background: rgba(107, 114, 128, 0.45);
        }
      `}</style>
    </div>
  );
};
