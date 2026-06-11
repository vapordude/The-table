import React from 'react';
import { ServiceProvider } from '../types';
import { SpeakerIcon } from './icons/SpeakerIcon';
import { AmbientSynth } from './AmbientSynth';
import { Flame, Brain, Cloud, Moon, Sun, Info } from 'lucide-react';

interface HeaderProps {
    isTtsEnabled: boolean;
    onTtsToggle: () => void;
    provider: ServiceProvider;
    onProviderChange: (provider: ServiceProvider) => void;
    currentTheme: string;
    roomId?: string;
    isHost?: boolean;
    isGuest?: boolean;
    onRoomClick?: () => void;
    onManualClick?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ 
  isTtsEnabled, 
  onTtsToggle, 
  provider, 
  onProviderChange, 
  currentTheme,
  roomId,
  isHost,
  isGuest,
  onRoomClick,
  onManualClick
}) => {
  const toggleProvider = () => {
    const newProvider = provider === ServiceProvider.CLOUD ? ServiceProvider.LOCAL : ServiceProvider.CLOUD;
    onProviderChange(newProvider);
  };

  const isCloud = provider === ServiceProvider.CLOUD;

  return (
    <header className="px-6 py-4 flex flex-col md:flex-row gap-4 justify-between items-center bg-gray-950/85 border-b border-gray-900 text-gray-200 select-none shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
      {/* Title & Emblem */}
      <div className="flex items-center gap-3">
        <div className="flex items-center justify-center p-2 bg-amber-500/10 border border-amber-500/25 rounded-xl text-amber-500 shadow-inner">
          <Brain className="w-5 h-5 animate-pulse" />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold tracking-tight text-white font-serif leading-none">Chronicles Real-Time GM</h1>
            <span className="px-2 py-0.5 text-[9px] font-bold tracking-widest uppercase bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-md">
              v1.5 Full-Stack
            </span>
          </div>
          <span className="text-[11px] text-gray-500 font-sans tracking-wide">Secure multi-player tabletop storyteller engine</span>
        </div>
      </div>

      {/* Control Actions Panel */}
      <div className="flex flex-wrap items-center gap-4">
        
        {/* Network Room */}
        <button 
          onClick={onRoomClick}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-bold ${roomId ? (isHost ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30' : 'bg-fuchsia-500/10 text-fuchsia-400 border-fuchsia-500/30') : 'bg-gray-800 text-gray-400 border-gray-700 hover:text-white'}`}
        >
          <Cloud className="w-4 h-4" />
          {roomId ? `ROOM: ${roomId} ${isHost ? '(Host)' : '(Guest)'}` : 'Local Co-op'}
        </button>

        {/* Manual */}
        <button 
          onClick={onManualClick}
          className="flex items-center justify-center p-1.5 rounded-lg border bg-gray-800/80 border-gray-700 text-gray-400 hover:text-white hover:bg-gray-700 transition-colors"
          title="Open Player Manual & Guide"
        >
          <Info className="w-4 h-4" />
        </button>

        {/* Ambient Synthesizer Deck */}
        <AmbientSynth currentTheme={currentTheme} />
        
        {/* Toggle Speech Synthesis */}
        <div className="flex items-center gap-2 bg-gray-900/60 border border-gray-850 px-2.5 py-1.5 rounded-xl shadow-inner group">
          <span className="text-[11px] font-semibold text-gray-400 font-sans leading-none">Acoustic Speaker</span>
          <button 
              onClick={onTtsToggle}
              className={`p-1.5 rounded-lg transition-all duration-200 ${
                isTtsEnabled 
                  ? 'text-amber-400 bg-amber-500/10 border border-amber-500/20 hover:text-amber-300 animate-pulse' 
                  : 'text-gray-500 hover:text-gray-300 hover:bg-gray-800'
              }`}
              title={isTtsEnabled ? "Mute Game Master Speech" : "Unmute Game Master Speech"}
          >
              <SpeakerIcon isMuted={!isTtsEnabled} />
          </button>
        </div>

        {/* Dynamic Image Generator Engine selector - Quality vs Local Fast */}
        <div className="flex items-center gap-3 bg-gray-900/60 border border-gray-850 pl-3 pr-2.5 py-1.5 rounded-xl shadow-inner">
          <div className="flex flex-col">
            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Illustration Mode</span>
            <span className="text-xs font-bold text-gray-200 font-serif leading-tight">
              {isCloud ? '✨ Cloud High-Fidelity' : '⚡ Local Fast-Simulation'}
            </span>
          </div>
          
          <button 
            onClick={toggleProvider} 
            className={`relative inline-flex items-center h-6 rounded-full w-12 transition-colors cursor-pointer border ${
              isCloud 
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-500' 
                : 'bg-gray-800 border-gray-700 text-gray-400'
            } focus:outline-none`}
            title={`Switch to ${isCloud ? 'Local Preset fast mode' : 'Cloud Gemini asset generator mode'}`}
          >
            <span className={`${isCloud ? 'translate-x-6.5 bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]' : 'translate-x-1 bg-gray-400'} inline-block w-4 h-4 transform rounded-full transition-transform`} />
          </button>
        </div>
      </div>
    </header>
  );
};
