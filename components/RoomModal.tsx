import React, { useState } from 'react';
import { X, Cloud, Key, Users } from 'lucide-react';

interface RoomModalProps {
  onClose: () => void;
  onJoinRoom: (roomId: string) => void;
  onHostRoom: () => void;
}

export const RoomModal: React.FC<RoomModalProps> = ({ onClose, onJoinRoom, onHostRoom }) => {
  const [roomId, setRoomId] = useState('');

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-md overflow-hidden relative shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-500 hover:text-white rounded-lg hover:bg-gray-900 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 border-b border-gray-900">
          <div className="flex items-center gap-3 mb-2">
            <Cloud className="w-6 h-6 text-indigo-500" />
            <h2 className="text-xl font-bold font-serif text-white">Multiplayer Hub</h2>
          </div>
          <p className="text-sm text-gray-400">Host or join a local multiplayer sync room.</p>
        </div>

        <div className="p-6 flex flex-col gap-6">
          {/* Host Setup */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <Key className="w-4 h-4" /> Host World
            </h3>
            <button 
              onClick={onHostRoom}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm shadow-lg shadow-indigo-900/20 transition-all"
            >
              Start Hosting Room
            </button>
            <p className="text-xs text-gray-500 text-center">Broadcasts your current game state to friends.</p>
          </div>

          <div className="relative pt-2">
            <div className="absolute inset-x-0 top-1/2 h-px bg-gray-800" />
            <span className="relative z-10 bg-gray-950 px-2 text-xs font-bold text-gray-600 uppercase mx-auto block w-max">OR</span>
          </div>

          {/* Join Setup */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-bold text-gray-500 uppercase tracking-widest flex items-center gap-2">
              <Users className="w-4 h-4" /> Join World
            </h3>
            <div className="flex shadow-inner">
              <input 
                type="text" 
                value={roomId}
                onChange={e => setRoomId(e.target.value)}
                placeholder="4-Letter Room Code"
                className="flex-1 bg-gray-900 border border-gray-800 rounded-l-xl px-4 py-3 text-white font-mono uppercase tracking-widest focus:outline-none focus:border-fuchsia-500"
                maxLength={4}
              />
              <button 
                onClick={() => onJoinRoom(roomId)}
                disabled={roomId.length < 4}
                className="px-6 bg-fuchsia-600 hover:bg-fuchsia-500 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-r-xl font-bold transition-all"
              >
                Join
              </button>
            </div>
            <p className="text-xs text-gray-500 text-center">Connects you to a host's machine to play along.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
