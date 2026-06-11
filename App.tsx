import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { SidePanel } from './components/SidePanel';
import { ChatPanel } from './components/ChatPanel';
import { InputBar } from './components/InputBar';
import { SceneView } from './components/SceneView';
import { RoomModal } from './components/RoomModal';
import { ManualModal } from './components/ManualModal';
import { useGameEngine } from './hooks/useGameEngine';
import { useTTS } from './hooks/useTTS';
import { Role, GameActionType, TextContent, ServiceProvider } from './types';

const App: React.FC = () => {
  const { 
    gameState, 
    addMessage, 
    addDiceRoll, 
    generateImageFromPrompt, 
    updateCreativeControls, 
    updatePlayerState, 
    addPlayer,
    removePlayer,
    setCurrentPlayer,
    resetStory,
    updateServiceProvider, 
    isGmThinking, 
    isGeneratingImage,
    isCompanionThinking,
    addWorldElement,
    removeWorldElement,
    updateWorldElement,
    updateWorldDesignRules,
    moveBattlemapToken,
    addBattlemapToken,
    removeBattlemapToken,
    clearActiveChallenge,
    setRoomInfo,
    replaceGameState
  } = useGameEngine();
  const { speak, isPlaying, voices, selectedVoice, selectVoice } = useTTS();
  const [isTtsEnabled, setIsTtsEnabled] = useState(true);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);
  const [localIdentity, setLocalIdentity] = useState<string>('');

  // Effect to automatically speak new GM messages
  useEffect(() => {
    const lastMessage = gameState.messages[gameState.messages.length - 1];
    if (isTtsEnabled && !isPlaying && lastMessage && lastMessage.role === Role.GM) {
        const textToSpeak = lastMessage.content
            .filter(c => c.type === GameActionType.TEXT)
            .map(c => (c as TextContent).text)
            .join(' ');
        
        if (textToSpeak.trim()) {
            speak(textToSpeak);
        }
    }
  // This dependency array is intentionally limited to prevent re-triggering speech.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameState.messages, isTtsEnabled]);

  // Local Network Sync
  useEffect(() => {
    let syncInterval: any;
    
    if (gameState.isHost && gameState.roomId) {
      // Host pushes state
      syncInterval = setInterval(() => {
        fetch(`/api/room/${gameState.roomId}/host-sync`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gameState })
        })
        .then(res => res.json())
        .then(data => {
          if (data.pendingActions && data.pendingActions.length > 0) {
            data.pendingActions.forEach((act: any) => {
              if (act.type === 'DICE_ROLL') {
                addDiceRoll(act.notation, act.author, act.text);
              } else if (act.text) {
                addMessage(act.text, act.author);
              }
            });
          }
        }).catch(err => console.debug('Host sync error:', err));
      }, 1000);
    } else if (gameState.isGuest && gameState.roomId) {
      // Guest pulls state
      syncInterval = setInterval(() => {
        fetch(`/api/room/${gameState.roomId}/player-state`)
        .then(res => res.json())
        .then(data => {
          if (data.state) {
            replaceGameState(data.state);
          }
        }).catch(err => console.debug('Guest sync error:', err));
      }, 1000);
    }

    return () => clearInterval(syncInterval);
  }, [gameState.roomId, gameState.isHost, gameState.isGuest, gameState, addMessage, addDiceRoll, replaceGameState]);

  const handleHostRoom = async () => {
    const id = Math.random().toString(36).substring(2, 6).toUpperCase();
    await fetch(`/api/room/${id}/init`, { method: 'POST' });
    setRoomInfo(id, true, false);
    setShowRoomModal(false);
  };

  const handleJoinRoom = async (roomId: string) => {
    await fetch(`/api/room/${roomId}/init`, { method: 'POST' });
    setRoomInfo(roomId.toUpperCase(), false, true);
    setShowRoomModal(false);
  };

  // Synchronize master desktop simulation state back to express server (for API / CLI access)
  useEffect(() => {
    fetch('/api/state/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gameState })
    }).catch(err => console.warn('Failed to sync master state back to endpoint:', err));
  }, [gameState]);

  // Poll server action queue for external local AI players, discord bots or terminal-bound GM scripts
  useEffect(() => {
    const pollInterval = setInterval(() => {
      if (isGmThinking || isGeneratingImage) return;

      fetch('/api/state/pending-actions')
        .then(res => res.json())
        .then(data => {
          if (data && Array.isArray(data.actions) && data.actions.length > 0) {
            data.actions.forEach((act: any) => {
              if (act.type === 'DICE_ROLL' && act.notation) {
                addDiceRoll(act.notation, act.author, act.text);
              } else if (act.text) {
                addMessage(act.text, act.author);
              }
            });
          }
        })
        .catch(err => console.debug('CLI Actions poll error:', err));
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [isGmThinking, isGeneratingImage, addMessage, addDiceRoll]);

  // Broadcast campaign narration or players dice actions to the shared lobby webhook
  useEffect(() => {
    const lastMessage = gameState.messages[gameState.messages.length - 1];
    if (!lastMessage) return;

    const webhookUrl = typeof window !== 'undefined' ? localStorage.getItem('ttrpg_webhook_url') : null;
    if (!webhookUrl || !webhookUrl.trim() || !webhookUrl.startsWith('http')) return;

    // Prevent duplicate broadcasts with a local global flag
    const lastSentId = (window as any).__last_sent_webhook_id;
    if (lastSentId === lastMessage.id) return;
    (window as any).__last_sent_webhook_id = lastMessage.id;

    const textContent = lastMessage.content
        .map(c => {
          if (c.type === GameActionType.TEXT) return c.text;
          if (c.type === GameActionType.DICE_ROLL) return `🎲 (DICE ROLL: rolled ${c.notation} and got a ${c.result})`;
          if (c.type === GameActionType.IMAGE_GENERATION) return `🌅 [Conceived scene design: "${c.prompt}"]`;
          return '';
        })
        .filter(Boolean)
        .join('\n');

    const authorLabel = lastMessage.author === 'GM' ? 'Narrator GM' : lastMessage.author;
    const bodyStr = JSON.stringify({
      username: 'Chronicles Tabletop RPG',
      avatar_url: 'https://cdn-icons-png.flaticon.com/512/3670/3670157.png',
      content: `**[${authorLabel}]** ${textContent}`
    });

    fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bodyStr
    }).catch(err => console.warn('Lobby webhook stream failed:', err));
  }, [gameState.messages]);

  const handleProviderChange = (provider: ServiceProvider) => {
    updateServiceProvider(provider);
  }

  const handleAddMessage = (text: string, author?: string) => {
    if (gameState.isGuest && gameState.roomId) {
      fetch(`/api/room/${gameState.roomId}/player-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: { type: 'TEXT', text, author: author || gameState.currentPlayer } })
      }).catch(err => console.error("Guest send error:", err));
      // local optimistic echo
      addMessage(text, author);
      return;
    }
    addMessage(text, author);
  };

  const handleAddDiceRoll = (notation: string, author?: string, text?: string) => {
    if (gameState.isGuest && gameState.roomId) {
      fetch(`/api/room/${gameState.roomId}/player-action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: { type: 'DICE_ROLL', notation, text, author: author || gameState.currentPlayer } })
      }).catch(err => console.error("Guest send error:", err));
      addDiceRoll(notation, author, text);
      return;
    }
    addDiceRoll(notation, author, text);
  };

  return (
    <div className="flex flex-col h-screen font-sans bg-gray-900">
      <Header 
        isTtsEnabled={isTtsEnabled} 
        onTtsToggle={() => setIsTtsEnabled(p => !p)}
        provider={gameState.serviceProvider}
        onProviderChange={handleProviderChange}
        currentTheme={gameState.toneAndTheme}
        roomId={gameState.roomId}
        isHost={gameState.isHost}
        isGuest={gameState.isGuest}
        onRoomClick={() => setShowRoomModal(true)}
        onManualClick={() => setShowManualModal(true)}
      />
      <main className="flex-1 flex gap-4 p-4 overflow-hidden">
        <SidePanel 
          players={gameState.players} 
          currentPlayer={gameState.currentPlayer} 
          worldBible={gameState.worldBible}
          toneAndTheme={gameState.toneAndTheme}
          artStyle={gameState.artStyle}
          gameRules={gameState.gameRules}
          onSettingsChange={updateCreativeControls}
          onPlayerStateChange={updatePlayerState}
          onAddPlayer={addPlayer}
          onRemovePlayer={removePlayer}
          onSetCurrentPlayer={setCurrentPlayer}
          onResetStory={resetStory}
          voices={voices}
          selectedVoice={selectedVoice}
          onVoiceChange={selectVoice}
          worldElements={gameState.worldElements}
          worldDesignRules={gameState.worldDesignRules}
          onAddWorldElement={addWorldElement}
          onRemoveWorldElement={removeWorldElement}
          onUpdateWorldElement={updateWorldElement}
          onUpdateWorldDesignRules={updateWorldDesignRules}
          gameState={gameState}
          onSetRoomInfo={setRoomInfo}
          onLoadCampaign={replaceGameState}
          localIdentity={localIdentity}
          onSetLocalIdentity={setLocalIdentity}
        />
        <div className="flex-1 flex flex-col min-w-0 gap-4">
            <SceneView 
              scene={gameState.currentScene} 
              isGenerating={isGeneratingImage} 
              messages={gameState.messages} 
              battlemapTokens={gameState.battlemapTokens}
              moveBattlemapToken={moveBattlemapToken}
              addBattlemapToken={addBattlemapToken}
              removeBattlemapToken={removeBattlemapToken}
            />
            <div className="flex-1 flex flex-col min-h-0 bg-gray-800/50 rounded-lg overflow-hidden border border-gray-700/50">
                <ChatPanel 
                  messages={gameState.messages} 
                  isGmThinking={isGmThinking} 
                  isCompanionThinking={isCompanionThinking}
                  currentPlayer={gameState.currentPlayer}
                  players={gameState.players}
                />
                <InputBar 
                  currentPlayer={gameState.currentPlayer} 
                  onSendMessage={handleAddMessage} 
                  onDiceRoll={handleAddDiceRoll}
                  onGenerateImage={generateImageFromPrompt}
                  isThinking={isGmThinking || isGeneratingImage || isCompanionThinking} 
                  activeChallenge={gameState.activeChallenge}
                  players={gameState.players}
                />
            </div>
        </div>
      </main>

      {showRoomModal && (
        <RoomModal 
          onClose={() => setShowRoomModal(false)} 
          onJoinRoom={handleJoinRoom} 
          onHostRoom={handleHostRoom} 
        />
      )}
      {showManualModal && (
        <ManualModal onClose={() => setShowManualModal(false)} />
      )}
    </div>
  );
};

export default App;
