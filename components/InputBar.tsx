import React, { useState, useEffect } from 'react';
import type { Player, ActiveChallenge, PlayerState } from '../types';
import { MicIcon } from './icons/MicIcon';
import { SendIcon } from './icons/SendIcon';
import { useSTT } from '../hooks/useSTT';
import { ImageIcon } from './icons/ImageIcon';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Sparkles, 
  Flame, 
  Eye, 
  ShieldAlert, 
  Sword,
  Wand2,
  Search,
  Dice5,
  Mic,
  Smile,
  AlertTriangle,
  Play
} from 'lucide-react';

interface InputBarProps {
  currentPlayer: Player;
  onSendMessage: (text: string, author: Player) => void;
  onDiceRoll: (notation: string, author: Player, label?: string) => void;
  onGenerateImage: (prompt: string, author: Player) => void;
  isThinking: boolean;
  activeChallenge: ActiveChallenge | null;
  players: PlayerState[];
}

interface ActionShortcut {
  label: string;
  command: string;
  icon: React.ReactNode;
  color: string;
}

const DICE_SIZES = [4, 6, 8, 10, 12, 20];

export const InputBar: React.FC<InputBarProps> = ({ 
  currentPlayer, 
  onSendMessage, 
  onDiceRoll, 
  onGenerateImage, 
  isThinking,
  activeChallenge,
  players = []
}) => {
  const [text, setText] = useState('');
  const { isListening, transcript, startListening, stopListening, hasSupport } = useSTT();

  // Dice board state
  const [selectedDie, setSelectedDie] = useState<number | null>(null);
  const [diceCount, setDiceCount] = useState<number>(1);
  const [rollModifier, setRollModifier] = useState<number>(0);
  const [rollLabel, setRollLabel] = useState<string>('');

  useEffect(() => {
    if (transcript) {
        setText(transcript);
    }
  }, [transcript]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isThinking) {
      onSendMessage(text, currentPlayer);
      setText('');
      if (isListening) stopListening();
    }
  };
  
  const handleGenerateImage = () => {
    if (text.trim() && !isThinking) {
        onGenerateImage(text, currentPlayer);
        setText('');
        if (isListening) stopListening();
    }
  };

  const handleMicClick = () => {
    if (isListening) {
        stopListening();
    } else {
        setText('');
        startListening();
    }
  };

  const handleApplyShortcut = (shortcutText: string) => {
    if (isThinking) return;
    setText(shortcutText);
  };

  const triggerChallengeRoll = () => {
    if (!activeChallenge) return;

    // Look up challenged modifier
    const challengedPlayerState = players.find(p => p.name.toLowerCase() === activeChallenge.player.toLowerCase());
    const matchedAttr = activeChallenge.attribute.toLowerCase();
    
    let attrValue = 10;
    if (challengedPlayerState && challengedPlayerState.attributes) {
      attrValue = (challengedPlayerState.attributes as any)[matchedAttr] ?? 10;
    }

    // RPG standard modifier: math.floor((Stat - 10) / 2)
    const modifierVal = Math.floor((attrValue - 10) / 2);
    const signedModStr = modifierVal > 0 ? `+${modifierVal}` : modifierVal < 0 ? `${modifierVal}` : '';
    const rollNotation = `1d20${signedModStr}`;

    const capsAttr = activeChallenge.attribute.toUpperCase();
    onDiceRoll(rollNotation, currentPlayer, `${capsAttr} Check (DC ${activeChallenge.dc})`);
  };

  const isDan = ['dan', 'grog', 'kepler', 'arthur', 'jax'].includes(currentPlayer.toLowerCase());
  
  // Custom action shortcuts
  const quickActions: ActionShortcut[] = [
    { 
      label: 'Strike Foe', 
      command: 'I draw my weapon and execute a swift attack against the nearest threat!', 
      icon: <Sword className="w-3.5 h-3.5" />, 
      color: 'hover:border-red-500/60 hover:bg-red-500/10 text-red-400' 
    },
    { 
      label: 'Invoke Spell', 
      command: 'With hand outstretched, I channel mystical energy to invoke a powerful spell!', 
      icon: <Wand2 className="w-3.5 h-3.5" />, 
      color: 'hover:border-purple-500/60 hover:bg-purple-500/10 text-purple-400' 
    },
    { 
      label: 'Examine Surroundings', 
      command: 'I narrow my eyes and conduct a careful, thorough inspection of the immediate area.', 
      icon: <Search className="w-3.5 h-3.5" />, 
      color: 'hover:border-cyan-500/60 hover:bg-cyan-500/10 text-cyan-400' 
    },
    { 
      label: 'Search Backpack', 
      command: 'I unbuckle my backpack and search for any useful gear, rations, or tactical items.', 
      icon: <Dice5 className="w-3.5 h-3.5" />, 
      color: 'hover:border-amber-500/60 hover:bg-amber-500/10 text-amber-400' 
    }
  ];

  const placeholderText = isThinking 
    ? 'The Chronicler is forging the next chapter...' 
    : `Describe your move, ${currentPlayer}... (e.g. "I inspect the glowing statue")`;

  // Determine if there is an active challenge targeting the current speaking player
  const isTargetOfActiveChallenge = activeChallenge && activeChallenge.player.toLowerCase() === currentPlayer.toLowerCase();

  return (
    <div id="player-input-card" className="p-4 bg-gray-950/65 border-t border-gray-900 flex flex-col gap-3">
      
      {/* 0. IMMERSIVE ATTRIBUTE CHALLENGE BANNER */}
      <AnimatePresence>
        {activeChallenge && (
          <motion.div
            initial={{ height: 0, opacity: 0, scaleY: 0.95 }}
            animate={{ height: 'auto', opacity: 1, scaleY: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className={`border rounded-xl p-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 overflow-hidden shadow-md select-none ${
              isTargetOfActiveChallenge 
                ? 'bg-amber-500/15 border-amber-500/35 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.15)] animate-pulse' 
                : 'bg-gray-900/80 border-gray-800 text-gray-300'
            }`}
          >
            <div className="flex gap-2.5 items-start">
              <AlertTriangle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${isTargetOfActiveChallenge ? 'text-amber-500' : 'text-gray-500'}`} />
              <div>
                <h4 className="text-xs font-bold font-sans uppercase tracking-wider text-amber-400">
                  {isTargetOfActiveChallenge ? "⚠️ Imminent Danger Challenge!" : "ℹ️ Active Challenge Looming"}
                </h4>
                <p className="text-[12px] text-gray-300 font-serif leading-relaxed mt-0.5">
                  The Storyteller demands a <strong className="text-white underline">{activeChallenge.attribute.toUpperCase()}</strong> check (Difficulty DC <strong className="text-white">{activeChallenge.dc}</strong>) targeting <strong className="text-white">{activeChallenge.player}</strong>.
                </p>
              </div>
            </div>

            {isTargetOfActiveChallenge ? (
              <button
                type="button"
                onClick={triggerChallengeRoll}
                className="w-full sm:w-auto px-4 py-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-gray-950 font-extrabold text-xs tracking-wider uppercase rounded-lg shadow-lg flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 transition-all"
              >
                <Dice5 className="w-4 h-4 fill-current text-gray-950" />
                <span>ROLL d20 + {
                  (() => {
                    const matchedP = players.find(p => p.name.toLowerCase() === currentPlayer.toLowerCase());
                    const matchedVal = matchedP && matchedP.attributes ? (matchedP.attributes as any)[activeChallenge.attribute.toLowerCase()] ?? 10 : 10;
                    return Math.floor((matchedVal - 10) / 2);
                  })()
                }</span>
              </button>
            ) : (
              <div className="text-[10px] uppercase font-mono tracking-wider font-semibold text-gray-500 bg-gray-950 px-2 py-1 rounded border border-gray-850/30 flex-shrink-0">
                Awaiting roll...
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 1. TTRPG Virtual Dice Deck */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1 select-none custom-scrollbar-shortcuts">
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mr-1 flex items-center gap-1">
          <Dice5 className="w-3.5 h-3.5 text-amber-500" /> Dice Deck
        </span>
        <div className="flex gap-2">
          {DICE_SIZES.map((sides) => {
            const isActive = selectedDie === sides;
            return (
              <button
                key={sides}
                type="button"
                className={`px-3 py-1.5 rounded-xl border font-bold text-xs font-mono transition-all flex items-center gap-1.5 relative shadow-sm cursor-pointer select-none ${
                  isActive 
                    ? 'bg-amber-500 border-amber-400 text-gray-950 scale-105 shadow-[0_0_8px_rgba(245,158,11,0.4)]' 
                    : 'bg-gray-900 border-gray-800 text-gray-300 hover:border-gray-700/80 hover:text-white'
                }`}
                onClick={() => {
                  if (isActive) {
                    setSelectedDie(null);
                  } else {
                    setSelectedDie(sides);
                  }
                }}
              >
                <span>d{sides}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Advanced Dice Roller Workshop Drawer */}
      <AnimatePresence>
        {selectedDie !== null && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-gray-950/40 border border-gray-850 rounded-xl p-3.5 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-gray-900">
              <div className="flex items-center gap-1">
                <span className="text-xs font-bold text-gray-300">Forming Roll:</span>
                <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-xs font-bold text-amber-400 font-mono">
                  {diceCount}d{selectedDie}{rollModifier > 0 ? `+${rollModifier}` : rollModifier < 0 ? rollModifier : ''}
                </span>
              </div>
              
              <div className="flex gap-2">
                <button 
                  type="button"
                  onClick={() => {
                    const notation = `1d${selectedDie}`;
                    onDiceRoll(notation, currentPlayer, rollLabel.trim() || undefined);
                    setSelectedDie(null);
                    setRollLabel('');
                    setDiceCount(1);
                    setRollModifier(0);
                  }}
                  className="px-2.5 py-1 text-[11px] font-bold text-gray-400 hover:text-white transition-colors cursor-pointer"
                >
                  Quick Roll 1d{selectedDie}
                </button>
                <button 
                  type="button"
                  onClick={() => setSelectedDie(null)}
                  className="text-xs font-bold text-gray-500 hover:text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Quantities */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Quantity</span>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={() => setDiceCount(prev => Math.max(1, prev - 1))}
                    className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 font-bold hover:text-white transition-all flex items-center justify-center cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm font-bold font-mono text-white">{diceCount}</span>
                  <button 
                    type="button"
                    onClick={() => setDiceCount(prev => Math.min(20, prev + 1))}
                    className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 font-bold hover:text-white transition-all flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Modifier */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Modifier</span>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    onClick={() => setRollModifier(prev => prev - 1)}
                    className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 font-bold hover:text-white transition-all flex items-center justify-center cursor-pointer"
                  >
                    -
                  </button>
                  <span className="w-8 text-center text-sm font-bold font-mono text-white">
                    {rollModifier > 0 ? `+${rollModifier}` : rollModifier}
                  </span>
                  <button 
                    type="button"
                    onClick={() => setRollModifier(prev => prev + 1)}
                    className="w-8 h-8 rounded-lg bg-gray-900 border border-gray-800 text-gray-400 font-bold hover:text-white transition-all flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Label */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider">Purpose / Action Label</span>
                <input 
                  type="text"
                  placeholder="e.g., Attack, Initiative, Spell check"
                  value={rollLabel}
                  onChange={(e) => setRollLabel(e.target.value)}
                  className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500/80 leading-relaxed font-sans"
                />
              </div>
            </div>

            {/* Launch Action */}
            <button 
              type="button"
              disabled={isThinking}
              onClick={() => {
                const modifierStr = rollModifier > 0 ? `+${rollModifier}` : rollModifier < 0 ? `${rollModifier}` : '';
                const notation = `${diceCount}d${selectedDie}${modifierStr}`;
                onDiceRoll(notation, currentPlayer, rollLabel.trim() || undefined);
                setSelectedDie(null);
                setRollLabel('');
                setDiceCount(1);
                setRollModifier(0);
              }}
              className="mt-1 w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-gray-950 rounded-xl font-bold text-xs tracking-wider uppercase shadow transition-all duration-150 hover:scale-[1.01] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Dice5 className="w-4 h-4 fill-current text-gray-950" />
              <span>Launch Roll: {diceCount}d{selectedDie}{rollModifier > 0 ? `+${rollModifier}` : rollModifier < 0 ? rollModifier : ''}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Quick Roleplay Action Shortcuts */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1 select-none custom-scrollbar-shortcuts">
        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mr-1 flex items-center gap-1 font-sans">
          <Sparkles className="w-3 h-3 text-amber-500" /> Shortcuts
        </span>
        <div className="flex gap-2">
          {quickActions.map((act) => (
            <button
              key={act.label}
              type="button"
              disabled={isThinking}
              onClick={() => handleApplyShortcut(act.command)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold bg-gray-900/65 border border-gray-800 rounded-xl transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${act.color}`}
            >
              {act.icon}
              <span>{act.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 4. Main chat bar form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-3 relative">
        {/* Current Active Character Emblem */}
        <div className={`flex-shrink-0 text-xs font-bold p-2.5 rounded-xl border flex items-center gap-1.5 transition-all shadow-md ${
          isDan 
            ? 'bg-blue-600/10 border-blue-500/30 text-blue-400' 
            : 'bg-purple-600/10 border-purple-500/30 text-purple-400'
        }`}>
          <span className="relative flex h-2 w-2">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isDan ? 'bg-blue-400' : 'bg-purple-400'}`}></span>
            <span className={`relative inline-flex rounded-full h-2 w-2 ${isDan ? 'bg-blue-500' : 'bg-purple-500'}`}></span>
          </span>
          <span className="uppercase tracking-wide font-sans text-xs">{currentPlayer}</span>
        </div>
        
        {/* Input Text Box */}
        <div className="relative flex-grow">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholderText}
            className="w-full bg-gray-900 border border-gray-800 text-gray-150 rounded-xl py-3 pl-4 pr-12 focus:outline-none focus:border-amber-500/80 focus:ring-1 focus:ring-amber-500/40 disabled:opacity-50 disabled:cursor-not-allowed text-[14px] transition-all font-sans"
            disabled={isThinking}
            aria-label="Action description input"
          />
          {hasSupport && (
            <button 
              type="button" 
              onClick={handleMicClick} 
              className={`absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors duration-250 ${
                isListening 
                  ? 'text-red-500 bg-red-500/10 border border-red-500/20 animate-pulse' 
                  : 'text-gray-500 hover:text-gray-200 hover:bg-gray-850'
              }`} 
              title={isListening ? "Pause speech translation" : "Activate speech-to-text translation"}
              disabled={isThinking}
              aria-label={isListening ? "Stop voice input" : "Start voice input"}
            >
              <Mic className="w-4.5 h-4.5"/>
            </button>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex gap-2">
          {/* Picture Generator */}
          <button 
            type="button"
            onClick={handleGenerateImage}
            className="p-3 bg-gray-900 border border-gray-800 hover:border-amber-500/45 hover:bg-amber-500/5 text-gray-400 hover:text-amber-400 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center shadow-sm"
            disabled={isThinking || !text.trim()}
            title="Conceive New Scene Design"
            aria-label="Generate Image with Prompt"
          >
            <ImageIcon className="w-5 h-5" />
          </button>
          
          {/* Submit Action */}
          <button 
            type="submit"
            className={`p-3 border rounded-xl transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center shadow-md ${
              text.trim() && !isThinking
                ? 'bg-amber-500 border-amber-400 text-gray-950 font-bold hover:bg-amber-400 hover:scale-105'
                : 'bg-gray-900 border-gray-800 text-gray-600'
            }`}
            disabled={isThinking || !text.trim()}
            title="Dispatch Move to GM"
            aria-label="Send Message"
          >
            <SendIcon className="w-5 h-5" />
          </button>
        </div>
      </form>

      <style>{`
        .custom-scrollbar-shortcuts::-webkit-scrollbar {
          height: 3px;
        }
        .custom-scrollbar-shortcuts::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar-shortcuts::-webkit-scrollbar-thumb {
          background: rgba(75, 85, 99, 0.2);
          border-radius: 2px;
        }
      `}</style>
    </div>
  );
};
