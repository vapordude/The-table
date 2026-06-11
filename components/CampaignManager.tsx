import React, { useState, useEffect } from 'react';
import { GameState } from '../types';
import { 
  Wifi, 
  WifiOff, 
  Save, 
  FolderOpen, 
  Users, 
  Copy, 
  Check, 
  Play, 
  LogOut, 
  Share2, 
  Clock, 
  Search,
  User,
  Sword
} from 'lucide-react';

interface CampaignManagerProps {
  gameState: GameState;
  onSetRoomInfo: (roomId: string | undefined, isHost: boolean, isGuest: boolean) => void;
  onLoadCampaign: (state: GameState) => void;
  localIdentity: string;
  onSetLocalIdentity: (id: string) => void;
}

interface CampaignSlot {
  id: string;
  name: string;
  timestamp: string;
  worldBibleSummary: string;
  playerCount: number;
  state: GameState;
}

export const CampaignManager: React.FC<CampaignManagerProps> = ({
  gameState,
  onSetRoomInfo,
  onLoadCampaign,
  localIdentity,
  onSetLocalIdentity
}) => {
  const [slots, setSlots] = useState<CampaignSlot[]>([]);
  const [newSlotName, setNewSlotName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);

  // Sync online/offline status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Hydrate local campaign save files from localStorage
  useEffect(() => {
    const loadedSlots: CampaignSlot[] = [];
    for (let i = 1; i <= 4; i++) {
      const data = localStorage.getItem(`ttrpg_save_slot_${i}`);
      if (data) {
        try {
          const slot = JSON.parse(data);
          loadedSlots.push(slot);
        } catch (e) {
          console.error("Failed to parse save slot " + i, e);
        }
      }
    }
    setSlots(loadedSlots);
  }, []);

  // Save current game state to local browser slot
  const handleSaveToSlot = (slotNumber: number) => {
    const name = newSlotName.trim() || `Campaign Slot ${slotNumber}`;
    const timestamp = new Date().toLocaleString();
    const briefSummary = gameState.worldBible.split('\n')[2] || "Custom Sandbox settings";
    
    const newSlot: CampaignSlot = {
      id: `slot_${slotNumber}`,
      name,
      timestamp,
      worldBibleSummary: briefSummary.length > 70 ? briefSummary.slice(0, 67) + '...' : briefSummary,
      playerCount: gameState.players.length,
      state: gameState
    };

    localStorage.setItem(`ttrpg_save_slot_${slotNumber}`, JSON.stringify(newSlot));
    
    setSlots(prev => {
      const filtered = prev.filter(s => s.id !== `slot_${slotNumber}`);
      return [...filtered, newSlot].sort((a, b) => a.id.localeCompare(b.id));
    });
    
    setNewSlotName('');
    setActiveSlotId(`slot_${slotNumber}`);
    setTimeout(() => setActiveSlotId(null), 1000);
  };

  // Delete slot to make room
  const handleDeleteSlot = (slotNumber: number) => {
    localStorage.removeItem(`ttrpg_save_slot_${slotNumber}`);
    setSlots(prev => prev.filter(s => s.id !== `slot_${slotNumber}`));
  };

  // Host campaign on local network/web
  const handleHostCampaign = async () => {
    if (!isOnline) return;
    const generatedCode = 'CHRONO-' + Math.floor(1000 + Math.random() * 9000);
    try {
      const res = await fetch(`/api/room/${generatedCode}/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        onSetRoomInfo(generatedCode, true, false);
      }
    } catch (e) {
      console.error("Failed to boot session lobby:", e);
    }
  };

  // Join existing campaign room
  const handleJoinCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!code || !isOnline) return;

    try {
      const res = await fetch(`/api/room/${code}/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (res.ok) {
        // Clear old state or wait for first poll replacement
        onSetRoomInfo(code, false, true);
        
        // Add ?room=CODE to query string without page reload
        const newUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?room=' + code;
        window.history.pushState({ path: newUrl }, '', newUrl);
      } else {
        alert("Could not locate Campaign Room. Double check the code!");
      }
    } catch (err) {
      console.error("Join lobby failed:", err);
    }
  };

  // Disconnect from server
  const handleDisconnect = () => {
    onSetRoomInfo(undefined, false, false);
    const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
    window.history.pushState({ path: cleanUrl }, '', cleanUrl);
  };

  // Copy share link
  const handleCopyLink = () => {
    if (!gameState.roomId) return;
    const joinUrl = `${window.location.origin}/?room=${gameState.roomId}`;
    navigator.clipboard.writeText(joinUrl).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  // Parse if player came from room join code
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get('room');
    if (roomFromUrl && !gameState.roomId) {
      const code = roomFromUrl.toUpperCase();
      // Initialize join automatically
      fetch(`/api/room/${code}/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      }).then(res => {
        if (res.ok) {
          onSetRoomInfo(code, false, true);
        }
      }).catch(err => console.error("URL direct room lobby register failed:", err));
    }
  }, [gameState.roomId, onSetRoomInfo]);

  return (
    <div className="flex flex-col gap-4 font-sans text-xs">
      
      {/* Network & PWA status banner */}
      <div className="flex items-center justify-between p-2.5 rounded-xl border bg-gray-900/40 border-gray-800">
        <div className="flex items-center gap-2">
          {isOnline ? (
            <div className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </div>
          ) : (
            <div className="h-2 w-2 rounded-full bg-amber-500"></div>
          )}
          <span className="font-bold uppercase text-[10px] tracking-wider text-gray-300">
            {isOnline ? "PWA Online Sync Active" : "PWA Offline Sandbox"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-gray-500 font-mono text-[9px]">
          {isOnline ? <Wifi className="w-3.5 h-3.5 text-emerald-500" /> : <WifiOff className="w-3.5 h-3.5 text-amber-500" />}
          <span>Local Cache Ready</span>
        </div>
      </div>

      {/* Multiplayer Lobbies */}
      <div className="p-3.5 rounded-xl border border-gray-800 bg-gray-950/40 flex flex-col gap-3">
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-amber-500" /> Multi-Player Campaign Registry
        </span>

        {gameState.roomId ? (
          /* Active multi-player connection */
          <div className="p-3 bg-gray-900/60 border border-amber-500/10 rounded-lg flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[9px] font-bold uppercase text-gray-500">Active Room</span>
                <div className="text-sm font-bold text-amber-500 font-mono tracking-widest">{gameState.roomId}</div>
              </div>
              <span className={`px-2 py-0.5 text-[9px] font-extrabold tracking-wider uppercase rounded ${
                gameState.isHost ? 'bg-amber-500/20 text-amber-400 border border-amber-500/20' : 'bg-blue-500/20 text-blue-400 border border-blue-500/20'
              }`}>
                {gameState.isHost ? 'GM Host' : 'Player Guest'}
              </span>
            </div>

            <div className="text-[11px] text-gray-400 bg-gray-950 p-2 rounded border border-gray-850 flex items-center justify-between gap-2">
              <span className="truncate text-gray-400 select-all font-mono text-[10px]">
                {window.location.origin}/?room={gameState.roomId}
              </span>
              <button 
                onClick={handleCopyLink}
                className="p-1 hover:text-white bg-gray-900 border border-gray-800 hover:border-gray-700 rounded transition duration-150 flex items-center justify-center cursor-pointer"
                title="Copy share link for local network players"
              >
                {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
              </button>
            </div>

            <button 
              onClick={handleDisconnect}
              className="mt-1 w-full py-1.5 bg-red-950/40 hover:bg-red-950/70 border border-red-900/20 hover:border-red-900/50 text-red-400 font-bold text-xs rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition duration-150"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave Campaign Room</span>
            </button>
          </div>
        ) : (
          /* Hosting controls */
          <div className="flex flex-col gap-2.5">
            <p className="text-[11px] text-gray-500 leading-normal">
              Play with others on your local network/Wi-Fi. Launch a synced lobby to let players roll and control tokens on their own screens!
            </p>
            <button
              onClick={handleHostCampaign}
              disabled={!isOnline}
              className={`w-full py-2 ${isOnline ? 'bg-amber-500 text-gray-950 hover:bg-amber-400' : 'bg-gray-800 text-gray-500 cursor-not-allowed'} font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition duration-150`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Host Live campaign Lobby</span>
            </button>

            <div className="relative flex items-center gap-2 mt-1">
              <div className="grow border-t border-gray-850"></div>
              <span className="text-[9px] text-gray-600 font-bold uppercase tracking-widest select-none">or</span>
              <div className="grow border-t border-gray-850"></div>
            </div>

            <form onSubmit={handleJoinCampaign} className="flex gap-1.5">
              <input 
                type="text"
                value={roomCodeInput}
                onChange={e => setRoomCodeInput(e.target.value)}
                placeholder="Lobby Code e.g. CHRONO-1234"
                className="bg-gray-900 border border-gray-805 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-amber-500 font-mono font-bold tracking-widest grow text-center placeholder:font-serif placeholder:font-normal placeholder:tracking-normal placeholder:text-gray-600"
              />
              <button 
                type="submit"
                disabled={!isOnline || !roomCodeInput.trim()}
                className="px-4 bg-gray-900 border border-gray-800 text-amber-500 hover:text-amber-400 hover:bg-gray-850 font-bold rounded-lg cursor-pointer transition flex items-center justify-center"
              >
                Join
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Persistence Save/Load slots */}
      {!gameState.isGuest && (
        <div className="p-3.5 rounded-xl border border-gray-800 bg-gray-950/40 flex flex-col gap-3">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
            <Save className="w-3.5 h-3.5 text-amber-500" /> Offline Campaign Chronicles File Cabinet
          </span>

          <input 
            type="text"
            value={newSlotName}
            onChange={e => setNewSlotName(e.target.value)}
            placeholder="Custom Folder Name (e.g. Vampires of Mt. Grim)"
            className="w-full bg-gray-900 border border-gray-850 rounded-lg px-2 py-1.5 text-white text-[11px] placeholder:text-gray-600 focus:outline-none focus:border-amber-500"
          />

          <div className="flex flex-col gap-2 font-sans">
            {[1, 2, 3].map((slotIdx) => {
              const matchingSlot = slots.find(s => s.id === `slot_${slotIdx}`);
              const isSlotActive = activeSlotId === `slot_${slotIdx}`;
              
              return (
                <div key={slotIdx} className={`p-2.5 rounded-lg border flex flex-col gap-1.5 transition ${
                  isSlotActive ? 'bg-amber-500/10 border-amber-500/40' : 'bg-gray-900/40 border-gray-900 hover:border-gray-850'
                }`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-gray-500 text-[10px]">Folder File #{slotIdx}</span>
                    {matchingSlot && (
                      <span className="text-[9px] text-gray-500 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" /> {matchingSlot.timestamp.split(',')[0]}
                      </span>
                    )}
                  </div>

                  {matchingSlot ? (
                    <div className="flex flex-col gap-2">
                      <div>
                        <h4 className="font-bold text-gray-200 text-xs">{matchingSlot.name}</h4>
                        <p className="text-[10px] text-gray-500 italic mt-0.5 mt-0.5 truncate">{matchingSlot.worldBibleSummary}</p>
                      </div>
                      <div className="flex gap-1.5">
                        <button 
                          onClick={() => {
                            onLoadCampaign(matchingSlot.state);
                            setActiveSlotId(`slot_${slotIdx}`);
                            setTimeout(() => setActiveSlotId(null), 1000);
                          }}
                          className="px-2.5 py-1 bg-amber-500/15 border border-amber-500/20 text-amber-400 hover:bg-amber-400/25 rounded font-bold cursor-pointer transition flex items-center gap-1"
                        >
                          <FolderOpen className="w-3 h-3" /> Boot Campaign
                        </button>
                        <button 
                          onClick={() => handleDeleteSlot(slotIdx)}
                          className="px-2 py-1 hover:bg-red-500/10 text-red-500/70 hover:text-red-400 rounded transition cursor-pointer"
                        >
                          Purge
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between py-1">
                      <span className="text-gray-600 italic text-[11px]">Empty Chronicle Slot</span>
                      <button 
                        onClick={() => handleSaveToSlot(slotIdx)}
                        className="px-2.5 py-1 bg-gray-950 border border-gray-850 text-amber-500 hover:text-amber-400 hover:bg-gray-900 rounded font-bold cursor-pointer transition flex items-center gap-1"
                      >
                        <Save className="w-3 h-3" /> Store Campaign
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Guest Mode controls: controlling who you are */}
      {gameState.isGuest && (
        <div className="p-3.5 rounded-xl border border-gray-800 bg-gray-950/40 flex flex-col gap-2.5">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sword className="w-3.5 h-3.5 text-amber-500" /> Choose Hero Persona
          </span>
          <p className="text-[11px] text-gray-500">
            Select which active adventurer character you are controlling in this session, or forge a new one using the character form below.
          </p>
          <div className="flex flex-col gap-1.5">
            {gameState.players.map((p) => {
              const isSelected = gameState.currentPlayer === p.name;
              return (
                <button
                  key={p.name}
                  onClick={() => {
                    onSetLocalIdentity(p.name);
                    // Locally switch cursor
                    const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname + '?room=' + gameState.roomId;
                    window.history.pushState({ path: cleanUrl }, '', cleanUrl);
                    // Dispatch change info as local
                    const ev = { type: 'SET_CURRENT_PLAYER', playerName: p.name };
                    // send player state trigger to host!
                    fetch(`/api/room/${gameState.roomId}/player-action`, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ action: { type: 'SET_CURRENT_PLAYER', playerName: p.name } })
                    });
                  }}
                  className={`w-full p-2 rounded-lg border text-left flex items-center gap-2 transition ${
                    localIdentity === p.name 
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-400' 
                      : 'bg-gray-900/65 border-gray-900 hover:border-gray-850 text-gray-400 hover:text-gray-200'
                  } cursor-pointer`}
                >
                  {p.avatarUrl ? (
                    <img src={p.avatarUrl} alt={p.name} className="w-6 h-6 rounded-full object-cover border border-gray-700" referrerPolicy="no-referrer" />
                  ) : (
                    <User className="w-4 h-4 text-gray-500" />
                  )}
                  <div className="flex flex-col">
                    <span className="font-bold font-serif text-xs leading-none">{p.name}</span>
                    <span className="text-[9px] text-gray-500 mt-0.5">{p.class || 'Adventurer'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

    </div>
  );
};
