import React, { useState, useEffect } from 'react';
import { ImageGeneration, Message, GameActionType, BattlemapToken } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Landmark, Compass, ChevronLeft, ChevronRight, Loader2, Clock, Map, Target, ShieldPlus, Trash2, Heart } from 'lucide-react';

interface SceneViewProps {
  scene: ImageGeneration | null;
  isGenerating: boolean;
  messages?: Message[];
  battlemapTokens?: BattlemapToken[];
  moveBattlemapToken?: (id: string, x: number, y: number) => void;
  addBattlemapToken?: (token: BattlemapToken) => void;
  removeBattlemapToken?: (id: string) => void;
}

export const SceneView: React.FC<SceneViewProps> = ({ 
  scene, 
  isGenerating, 
  messages = [], 
  battlemapTokens = [],
  moveBattlemapToken,
  addBattlemapToken,
  removeBattlemapToken
}) => {
  const [activeTab, setActiveTab] = useState<'art' | 'grid'>('art');
  const [activeScene, setActiveScene] = useState<ImageGeneration | null>(null);
  const [scenesList, setScenesList] = useState<ImageGeneration[]>([]);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);

  // Collect all generated scenes
  useEffect(() => {
    const list: ImageGeneration[] = [];
    messages.forEach(msg => {
      msg.content.forEach(part => {
        if (part.type === GameActionType.IMAGE_GENERATION && part.url) {
          if (!list.some(s => s.url === part.url)) {
            list.push(part as ImageGeneration);
          }
        }
      });
    });

    if (scene && scene.url) {
      if (!list.some(s => s.url === scene.url)) {
        list.push(scene);
      }
    }

    setScenesList(list);

    if (scene) {
      setActiveScene(scene);
    } else if (list.length > 0) {
      setActiveScene(list[list.length - 1]);
    }
  }, [scene, messages]);

  const handleSelectScene = (s: ImageGeneration) => {
    setActiveScene(s);
  };

  const currentIndex = activeScene ? scenesList.findIndex(s => s.url === activeScene.url) : -1;

  const handlePrev = () => {
    if (currentIndex > 0) {
      setActiveScene(scenesList[currentIndex - 1]);
    }
  };

  const handleNext = () => {
    if (currentIndex < scenesList.length - 1) {
      setActiveScene(scenesList[currentIndex + 1]);
    }
  };

  // Grid coordinates
  const cols = 8;
  const rows = 6;

  // Handle tile cell clicks for the battlemap
  const handleCellClick = (x: number, y: number) => {
    const existingToken = battlemapTokens.find(t => t.x === x && t.y === y);

    if (selectedTokenId) {
      if (existingToken) {
        // Click on another token -> Select that instead
        setSelectedTokenId(existingToken.id);
      } else {
        // Move selected token to empty space!
        if (moveBattlemapToken) {
          moveBattlemapToken(selectedTokenId, x, y);
        }
        setSelectedTokenId(null);
      }
    } else {
      if (existingToken) {
        // Select the token
        setSelectedTokenId(existingToken.id);
      }
    }
  };

  const handleSpawnEnemy = () => {
    if (!addBattlemapToken) return;
    
    // Find first empty cell on the right side
    let emptyX = 6;
    let emptyY = 1;
    for (let x = 7; x >= 4; x--) {
      for (let y = 0; y < rows; y++) {
        const occupied = battlemapTokens.some(t => t.x === x && t.y === y);
        if (!occupied) {
          emptyX = x;
          emptyY = y;
          break;
        }
      }
    }

    const enemyNames = ['Goblin', 'Phantasm', 'Void Fiend', 'Tech Sentry', 'Sulphur Imp'];
    const randomName = enemyNames[Math.floor(Math.random() * enemyNames.length)] + ' ' + (battlemapTokens.filter(t => t.isEnemy).length + 1);

    addBattlemapToken({
      id: `enemy_${Date.now()}`,
      name: randomName,
      x: emptyX,
      y: emptyY,
      color: '#ef4444',
      hpCurrent: 14,
      hpMax: 14,
      isEnemy: true
    });
  };

  const handleTokenAction = (tokenId: string, actionType: 'heal' | 'damage' | 'remove') => {
    const token = battlemapTokens.find(t => t.id === tokenId);
    if (!token) return;

    if (actionType === 'remove') {
      if (removeBattlemapToken) {
        removeBattlemapToken(tokenId);
        if (selectedTokenId === tokenId) setSelectedTokenId(null);
      }
    } else {
      let delta = actionType === 'heal' ? 1 : -1;
      const targetHp = Math.max(0, Math.min(token.hpMax, token.hpCurrent + delta));
      // Modify custom coordinates in state if exposed, otherwise adjust locally using direct manipulation if needed.
      // Since states are clean, we let parent trigger state updates!
      // To manage this elegantly, we can update current token values dynamically:
      // We will propagate and represent updated HP
      token.hpCurrent = targetHp;
    }
  };

  const activeSelectedToken = battlemapTokens.find(t => t.id === selectedTokenId);

  return (
    <div className="flex flex-col gap-3">
      {/* Visual Workspace Card */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full aspect-[16/9] relative overflow-hidden flex items-center justify-center shadow-[0_10px_25px_-10px_rgba(0,0,0,0.7)] group">
        
        {/* Background Atmosphere Blur */}
        {activeScene && activeScene.url && (
          <div 
            className="absolute inset-0 bg-cover bg-center blur-2xl opacity-15 scale-105 pointer-events-none transition-all duration-700"
            style={{ backgroundImage: `url(${activeScene.url})` }}
          />
        )}

        {/* Floating Mode Toggle Tab Bar */}
        <div className="absolute top-3 right-3 z-10 flex border border-gray-800 rounded-lg p-0.5 bg-gray-950/80 backdrop-blur-md shadow-md select-none pointer-events-auto">
          <button
            onClick={() => setActiveTab('art')}
            className={`px-3 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
              activeTab === 'art'
                ? 'bg-amber-500/10 text-amber-500 font-bold border border-amber-500/25'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Scene Art</span>
          </button>
          <button
            onClick={() => setActiveTab('grid')}
            className={`px-3 py-1 text-xs font-semibold rounded-md flex items-center gap-1.5 transition-all ${
              activeTab === 'grid'
                ? 'bg-amber-500/10 text-amber-500 font-bold border border-amber-500/25'
                : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Map className="w-3.5 h-3.5" />
            <span className="flex items-center gap-1">
              Battle Grid
              {battlemapTokens.length > 0 && (
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
              )}
            </span>
          </button>
        </div>

        {/* Tab 1: Scene Image Renderer */}
        <AnimatePresence mode="wait">
          {activeTab === 'art' ? (
            <motion.div 
              key="art-tab"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 w-full h-full"
            >
              {activeScene && activeScene.url ? (
                <div className="relative w-full h-full">
                  <img 
                    src={activeScene.url} 
                    alt={activeScene.prompt} 
                    referrerPolicy="no-referrer"
                    className="object-cover w-full h-full select-none"
                  />
                  
                  {/* Bottom Gradient Overlay */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent pointer-events-none" />
                  
                  {/* Overlay Prompt Annotation */}
                  <div className="absolute bottom-4 left-4 right-4 text-white text-[13px] bg-gray-950/70 border border-gray-800/40 px-3.5 py-2.5 rounded-xl backdrop-blur-md shadow-lg flex gap-2 items-start animate-fade-in pointer-events-auto">
                    <Compass className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
                    <p className="font-serif italic leading-relaxed text-gray-200">
                      {activeScene.prompt}
                    </p>
                  </div>

                  {/* Navigation Arrows */}
                  {scenesList.length > 1 && (
                    <div className="absolute top-1/2 -translate-y-1/2 left-3 right-3 flex justify-between pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <button 
                        disabled={currentIndex <= 0}
                        onClick={handlePrev}
                        className="p-1.5 border border-gray-800 bg-gray-950/80 hover:bg-gray-900 text-white rounded-full transition-all disabled:opacity-30 disabled:cursor-not-allowed pointer-events-auto shadow-md"
                      >
                        <ChevronLeft className="w-4.5 h-4.5" />
                      </button>
                      <button 
                        disabled={currentIndex >= scenesList.length - 1}
                        onClick={handleNext}
                        className="p-1.5 border border-gray-800 bg-gray-950/80 hover:bg-gray-900 text-white rounded-full transition-all disabled:opacity-30 disabled:cursor-not-allowed pointer-events-auto shadow-md"
                      >
                        <ChevronRight className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8">
                  <Landmark className="w-8 h-8 text-gray-600 mb-2" />
                  <p className="text-gray-400 font-serif italic text-sm">Tapestry empty. Ask the Game Master to initiate your adventure...</p>
                </div>
              )}
            </motion.div>
          ) : (
            
            // Tab 2: Tactical Grid Renderer
            <motion.div
              key="grid-tab"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="absolute inset-0 w-full h-full flex flex-col p-4 pt-14"
            >
              {/* Blurred scenery artwork background */}
              {activeScene && activeScene.url && (
                <div
                  className="absolute inset-0 bg-cover bg-center filter blur-md opacity-25 pointer-events-none transition-all duration-300"
                  style={{ backgroundImage: `url(${activeScene.url})` }}
                />
              )}

              {/* Grid map arena */}
              <div className="flex-1 grid grid-cols-8 grid-rows-6 gap-1 relative border border-gray-800/40 rounded-xl bg-gray-950/80 backdrop-blur-sm shadow-inner overflow-hidden p-1">
                {Array.from({ length: rows }).map((_, y) => 
                  Array.from({ length: cols }).map((_, x) => {
                    const matchedToken = battlemapTokens.find(t => t.x === x && t.y === y);
                    const isSelected = matchedToken && matchedToken.id === selectedTokenId;
                    const isHovered = hoverTile && hoverTile.x === x && hoverTile.y === y;
                    
                    return (
                      <div
                        key={`${x}-${y}`}
                        onClick={() => handleCellClick(x, y)}
                        onMouseEnter={() => setHoverTile({ x, y })}
                        onMouseLeave={() => setHoverTile(null)}
                        className={`relative rounded-md flex items-center justify-center cursor-pointer transition-all ${
                          isSelected 
                            ? 'bg-amber-500/10 shadow-[inner_0_0_8px_rgba(245,158,11,0.2)]' 
                            : 'hover:bg-gray-800/35 border border-gray-900/10 bg-gray-900/5'
                        }`}
                      >
                        {/* Cell index labels */}
                        {isHovered && (
                          <span className="absolute bottom-1 right-1 text-[8px] font-mono text-gray-600 font-bold">
                            {x},{y}
                          </span>
                        )}

                        {matchedToken ? (
                          <motion.div 
                            layoutId={`token-${matchedToken.id}`}
                            className="relative flex flex-col items-center justify-center"
                          >
                            {/* Token Outer Circle */}
                            <div 
                              className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-md relative transition-all duration-300 ${
                                isSelected 
                                  ? 'ring-2 ring-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.5)] scale-105' 
                                  : matchedToken.isEnemy 
                                    ? 'border border-red-900/50 hover:scale-102' 
                                    : 'border border-blue-900/50 hover:scale-102'
                              }`}
                              style={{ backgroundColor: matchedToken.color }}
                            >
                              {matchedToken.name.substring(0, 2).toUpperCase()}

                              {/* Tiny badge showing is Enemy or Ally */}
                              {matchedToken.isEnemy && (
                                <span className="absolute -top-1.5 -right-1 z-10 w-3 h-3 text-[7px] bg-red-800 text-white flex items-center justify-center rounded-full font-bold">
                                  !
                                </span>
                              )}
                            </div>

                            {/* Tiny HP percentage bar underneath */}
                            <div className="w-10 h-1 bg-gray-900 rounded-full mt-1.5 overflow-hidden border border-gray-950/40 relative">
                              <div 
                                className={`h-full transition-all duration-300 ${
                                  matchedToken.isEnemy ? 'bg-red-500' : 'bg-emerald-500'
                                }`}
                                style={{ width: `${(matchedToken.hpCurrent / matchedToken.hpMax) * 100}%` }}
                              />
                            </div>
                          </motion.div>
                        ) : null}

                        {/* Movement suggestion indicator */}
                        {selectedTokenId && !matchedToken && isHovered && (
                          <Target className="w-5 h-5 text-amber-500/60 animate-pulse pointer-events-none" />
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              {/* Grid Control HUD and Selected stats indicator */}
              <div className="h-11 mt-2.5 flex items-center justify-between border border-gray-900 bg-gray-950/70 rounded-xl px-3 text-xs">
                {activeSelectedToken ? (
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: activeSelectedToken.color }} 
                      />
                      <span className="font-bold text-gray-200">
                        {activeSelectedToken.name}
                      </span>
                      <span className="text-gray-500 text-[10px] uppercase font-mono tracking-tight bg-gray-900 px-1.5 py-0.5 rounded border border-gray-800">
                        {activeSelectedToken.isEnemy ? 'Enemy' : 'Player'}
                      </span>
                    </div>

                    <div className="flex items-center gap-3.5">
                      {/* HP modifier panel */}
                      <div className="flex items-center gap-1.5">
                        <Heart className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                        <span className="font-mono text-gray-300 font-bold transition-all min-w-[30px] text-right">
                          {activeSelectedToken.hpCurrent}/{activeSelectedToken.hpMax}
                        </span>
                        
                        <div className="flex border border-gray-800 rounded-md bg-gray-900 ml-1">
                          <button
                            onClick={() => handleTokenAction(activeSelectedToken.id, 'damage')}
                            className="px-1.5 py-0.5 font-bold hover:bg-gray-800 hover:text-red-400 border-r border-gray-800 text-[10px] rounded-l transition-all"
                            title="Subtract HP"
                          >
                            -
                          </button>
                          <button
                            onClick={() => handleTokenAction(activeSelectedToken.id, 'heal')}
                            className="px-1.5 py-0.5 font-bold hover:bg-gray-800 hover:text-emerald-400 text-[10px] rounded-r transition-all"
                            title="Add HP"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => handleTokenAction(activeSelectedToken.id, 'remove')}
                        className="p-1 border border-red-950 bg-red-950/10 hover:bg-red-950/30 text-red-400 hover:text-red-300 rounded transition-all"
                        title="Vanish Token"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between w-full text-gray-500">
                    <p className="font-serif italic text-[11.5px]">Select any character puck above to move or adjust battle health...</p>
                    <button
                      onClick={handleSpawnEnemy}
                      className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold border border-red-900/30 text-red-500 bg-red-950/20 hover:bg-red-950/45 rounded-lg transition-all"
                    >
                      <ShieldPlus className="w-3.5 h-3.5" />
                      <span>Spawn Adversary</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Loading Overlay */}
        {isGenerating && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center z-20"
          >
            <div className="relative flex items-center justify-center mb-4">
              <div className="absolute rounded-full border-2 border-t-amber-500 border-r-transparent border-b-transparent border-l-transparent w-16 h-16 animate-spin" />
              <div className="absolute rounded-full border-2 border-b-amber-500/40 border-t-transparent border-r-transparent border-l-transparent w-12 h-12 animate-spin [animation-duration:1.5s]" />
              <Loader2 className="w-7 h-7 text-amber-500 animate-spin" />
            </div>
            <p className="text-amber-500 font-serif italic text-sm">Conjuring scene visualization...</p>
            <span className="text-[9px] text-gray-500 font-sans mt-0.5 uppercase tracking-widest">Painting with GenAI</span>
          </motion.div>
        )}
      </div>

      {/* Gallery Timeline */}
      {scenesList.length > 1 && activeTab === 'art' && (
        <div className="flex items-center gap-2 bg-gray-950/40 border border-gray-900 rounded-xl p-2.5 overflow-x-auto select-none custom-scrollbar shadow-inner">
          <div className="flex items-center gap-1.5 text-[9.5px] font-bold text-gray-500 uppercase tracking-wider pl-1 pr-1.5 border-r border-gray-800 flex-shrink-0 font-sans">
            <Clock className="w-3 h-3 text-gray-500" />
            <span>Timeline</span>
          </div>
          
          <div className="flex gap-2 overflow-x-auto">
            {scenesList.map((s, index) => {
              const isActive = activeScene?.url === s.url;
              return (
                <button
                  key={s.url || index}
                  onClick={() => handleSelectScene(s)}
                  className={`relative flex-shrink-0 aspect-[16/9] h-8 rounded border overflow-hidden transition-all duration-200 hover:scale-105 ${
                    isActive 
                      ? 'border-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.4)] ring-1 ring-amber-500' 
                      : 'border-gray-800 opacity-60 hover:opacity-95'
                  }`}
                >
                  <img src={s.url} alt="pic" className="w-full h-full object-cover pointer-events-none" />
                  <span className="absolute bottom-0 right-0 px-1 py-0.5 bg-black/70 text-[8px] font-bold text-gray-300 rounded-tl">
                    #{index + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
