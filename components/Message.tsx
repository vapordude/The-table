import React from 'react';
import { Message, Role, GameActionType, PlayerState } from '../types';
import type { Player } from '../types';
import { GmIcon } from './icons/GmIcon';
import { PlayerIcon } from './icons/PlayerIcon';
import { SystemIcon } from './icons/SystemIcon';
import { DiceRoller } from './DiceRoller';
import { GeneratedImage } from './GeneratedImage';
import { motion } from 'motion/react';

interface MessageProps {
  message: Message;
  players?: PlayerState[];
}

const MessageContentRenderer: React.FC<{ content: Message['content'] }> = ({ content }) => {
  return (
    <>
      {content.map((part, index) => {
        switch (part.type) {
          case GameActionType.TEXT:
            return <p key={index} className="whitespace-pre-wrap leading-relaxed mb-2 last:mb-0 text-[14.5px] font-medium text-gray-150 tracking-wide font-serif">{part.text}</p>;
          case GameActionType.DICE_ROLL:
            return <DiceRoller key={index} roll={part} />;
          case GameActionType.IMAGE_GENERATION:
            return <GeneratedImage key={index} image={part} />;
          default:
            return null;
        }
      })}
    </>
  );
};

export const MessageComponent: React.FC<MessageProps> = ({ message, players = [] }) => {
  const isPlayer = message.role === Role.PLAYER;
  const isGm = message.role === Role.GM;
  const isSystem = message.role === Role.SYSTEM;
  
  const martialCharacters = ['dan', 'grog', 'kepler', 'arthur', 'jax'];
  const isMartial = message.author && martialCharacters.includes(message.author.toLowerCase());

  const matchingPlayer = players.find(p => p.name.toLowerCase() === message.author.toLowerCase());

  const danColor = 'bg-blue-950/20 border-blue-900/40 shadow-blue-950/10';
  const jessColor = 'bg-purple-950/20 border-purple-900/40 shadow-purple-950/10';
  const authorColor = isMartial ? 'text-blue-400 font-sans' : 'text-purple-400 font-sans';

  const avatar = isGm ? (
    <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
      <GmIcon className="w-5 h-5 text-emerald-400" />
    </div>
  ) : isPlayer ? (
    matchingPlayer?.avatarUrl ? (
      <img src={matchingPlayer.avatarUrl} alt={message.author} className="w-9 h-9 rounded-xl border object-cover border-gray-700" />
    ) : (
      <div className={`p-2 rounded-xl border ${isMartial ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-purple-500/10 border-purple-500/20 text-purple-400'}`}>
        <PlayerIcon className="w-5 h-5" />
      </div>
    )
  ) : (
    <div className="p-2 bg-gray-500/10 border border-gray-500/25 rounded-xl">
      <SystemIcon className="w-5 h-5 text-gray-400" />
    </div>
  );
  
  const authorName = isPlayer ? (
    <span className={`${authorColor} font-bold text-[13px] tracking-wide uppercase`}>{message.author}</span>
  ) : (
    <span className={`text-[13px] font-bold tracking-wide uppercase ${isGm ? 'text-emerald-400 font-serif' : 'text-gray-400 font-sans'}`}>
      {message.author}
    </span>
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className={`flex items-start gap-3.5 p-4 my-3 rounded-2xl border transition-all duration-200 ${
        isGm ? 'bg-emerald-950/10 border-emerald-900/35 shadow-emerald-950/5' : 
        isPlayer ? (isMartial ? danColor : jessColor) : 
        'bg-gray-800/20 border-gray-700/30'
      }`}
    >
      <div className="flex-shrink-0 mt-0.5">{avatar}</div>
      <div className="flex-grow min-w-0">
        <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-gray-800/30">
          {authorName}
          <span className="text-[10px] text-gray-500 font-sans font-medium">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
        <div className="text-gray-250 leading-relaxed prose prose-invert max-w-none">
            <MessageContentRenderer content={message.content} />
        </div>
      </div>
    </motion.div>
  );
};
