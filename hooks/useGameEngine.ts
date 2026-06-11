import { useReducer, useCallback, useEffect } from 'react';
import { GameState, Message, Player, Role, GameActionType, MessageContent, ImageGeneration, ServiceProvider, GameStatus, GameAction, TextContent, WorldElement, PlayerState, ActiveChallenge, BattlemapToken } from '../types';
import { INITIAL_GAME_STATE } from '../constants';
import { getGmResponse, generateImage, generateLocalImagePlaceholder } from '../services/geminiService';
import { rollDice } from '../utils/dice';

interface ParsedResponse {
  content: MessageContent[];
  sceneImage: ImageGeneration | null;
  activeChallenge: ActiveChallenge | null;
}

const parseGmResponse = (responseText: string): ParsedResponse => {
    const regex = /\[ACTION:(DICE_ROLL|GENERATE_IMAGE|DEMAND_CHECK)\|([^\]]+)\]/gi;
    const content: MessageContent[] = [];
    let sceneImage: ImageGeneration | null = null;
    let activeChallenge: ActiveChallenge | null = null;
    let lastIndex = 0;
    let match;

    while ((match = regex.exec(responseText)) !== null) {
      if (match.index > lastIndex) {
        content.push({ type: GameActionType.TEXT, text: responseText.substring(lastIndex, match.index).trim() });
      }

      const actionType = match[1].toUpperCase();
      const payload = match[2];

      if (actionType === 'DICE_ROLL') {
        content.push({
          type: GameActionType.DICE_ROLL,
          notation: payload,
          result: rollDice(payload),
        });
      } else if (actionType === 'GENERATE_IMAGE') {
        sceneImage = {
          type: GameActionType.IMAGE_GENERATION,
          prompt: payload,
          url: '', 
        };
      } else if (actionType === 'DEMAND_CHECK') {
        const parts = payload.split('|');
        if (parts.length >= 3) {
          activeChallenge = {
            player: parts[0].trim(),
            attribute: parts[1].trim().toLowerCase() as any,
            dc: parseInt(parts[2].trim(), 10) || 12
          };
        }
      }
      lastIndex = regex.lastIndex;
    }

    if (lastIndex < responseText.length) {
      content.push({ type: GameActionType.TEXT, text: responseText.substring(lastIndex).trim() });
    }
    
    const filteredContent = content.filter(p => (p.type === GameActionType.TEXT && p.text.length > 0) || p.type !== GameActionType.TEXT);

    return { content: filteredContent, sceneImage, activeChallenge };
};


const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'PLAYER_MESSAGE_SENT':
      return {
        ...state,
        messages: [...state.messages, action.payload.message],
        status: GameStatus.AWAITING_GM_RESPONSE,
        activeChallenge: null, // Always dissolve any active target challenge when player completes their action
      };
    case 'PLAYER_IMAGE_GENERATED':
      return {
        ...state,
        messages: [...state.messages, action.payload.message],
        currentScene: action.payload.scene,
        status: GameStatus.AWAITING_GM_RESPONSE,
        activeChallenge: null,
      };
    case 'GM_RESPONSE_RECEIVED': {
      const { message, activeChallenge } = (action as any).payload;
      
      // If there is an active challenge, turn transitions specifically to them
      let nextPlayer = state.currentPlayer;
      if (activeChallenge) {
        const challengedPlayerExists = state.players.some(p => p.name.toLowerCase() === activeChallenge.player.toLowerCase());
        if (challengedPlayerExists) {
          nextPlayer = state.players.find(p => p.name.toLowerCase() === activeChallenge.player.toLowerCase())?.name || state.currentPlayer;
        }
      } else {
        const currentIndex = state.players.findIndex(p => p.name === state.currentPlayer);
        const nextIndex = currentIndex === -1 ? 0 : (currentIndex + 1) % state.players.length;
        nextPlayer = state.players[nextIndex]?.name || state.currentPlayer;
      }

      return {
        ...state,
        messages: [...state.messages, message],
        currentPlayer: nextPlayer,
        activeChallenge: activeChallenge !== undefined ? activeChallenge : null,
        status: GameStatus.PLAYER_TURN,
      };
    }
    case 'SCENE_IMAGE_UPDATE_START':
      return {
        ...state,
        currentScene: { ...action.payload.scene, url: state.currentScene?.url ?? '' },
        status: GameStatus.GENERATING_IMAGE,
      };
    case 'SCENE_IMAGE_UPDATE_SUCCESS':
      return {
        ...state,
        currentScene: action.payload.scene,
        // If we were waiting for an image *after* a GM response, we can now return to player turn.
        status: state.status === GameStatus.GENERATING_IMAGE ? GameStatus.PLAYER_TURN : state.status,
      };
    case 'ACTION_FAILED':
      const errorMessage: Message = {
        id: Date.now().toString(),
        role: Role.SYSTEM,
        author: 'System',
        content: [{ type: GameActionType.TEXT, text: `Error: ${action.payload.error}` }],
        timestamp: new Date().toISOString(),
      };
      return {
        ...state,
        messages: [...state.messages, errorMessage],
        status: GameStatus.PLAYER_TURN, // Revert to player turn on error
      };
    case 'UPDATE_CREATIVE_CONTROLS':
      return { ...state, ...action.payload.settings };
    case 'UPDATE_PLAYER_STATE':
      return {
        ...state,
        players: state.players.map(p => {
          if (p.name === action.payload.playerName) {
            return {
              ...p,
              notes: action.payload.notes !== undefined ? action.payload.notes : p.notes,
              class: action.payload.class !== undefined ? action.payload.class : p.class,
              hp: action.payload.hp !== undefined ? action.payload.hp : p.hp,
              inventory: action.payload.inventory !== undefined ? action.payload.inventory : p.inventory,
              attributes: action.payload.attributes !== undefined ? { ...p.attributes, ...action.payload.attributes } : p.attributes,
              isAiCompanion: action.payload.isAiCompanion !== undefined ? action.payload.isAiCompanion : p.isAiCompanion,
              avatarUrl: action.payload.avatarUrl !== undefined ? action.payload.avatarUrl : p.avatarUrl,
            };
          }
          return p;
        }),
      };
    case 'ADD_PLAYER': {
      if (state.players.some(p => p.name.toLowerCase() === action.payload.name.toLowerCase())) {
        return state;
      }
      const newPlayer = {
        name: action.payload.name,
        class: action.payload.class || 'Adventurer',
        hp: { current: action.payload.hpMax || 15, max: action.payload.hpMax || 15 },
        attributes: action.payload.attributes || { strength: 10, dexterity: 10, intelligence: 10, charisma: 10 },
        inventory: action.payload.inventory || [],
        notes: action.payload.notes || '',
        isAiCompanion: action.payload.isAiCompanion !== undefined ? action.payload.isAiCompanion : false,
        avatarUrl: action.payload.avatarUrl,
      };
      return {
        ...state,
        players: [...state.players, newPlayer],
        currentPlayer: state.currentPlayer ? state.currentPlayer : action.payload.name,
      };
    }
    case 'REMOVE_PLAYER': {
      const remaining = state.players.filter(p => p.name !== action.payload.playerName);
      let nextCurr = state.currentPlayer;
      if (state.currentPlayer === action.payload.playerName) {
        nextCurr = remaining[0]?.name || '';
      }
      return {
        ...state,
        players: remaining,
        currentPlayer: nextCurr,
      };
    }
    case 'SET_CURRENT_PLAYER':
      return {
        ...state,
        currentPlayer: action.payload.playerName,
      };
    case 'RESET_STORY': {
      const presetPlayers = action.payload.players || [];
      const newTokens = presetPlayers.map((p, idx) => ({
        id: `t_${p.name.toLowerCase()}`,
        name: p.name,
        x: idx === 0 ? 2 : 1,
        y: 3,
        color: idx === 0 ? '#3b82f6' : '#a855f7',
        hpCurrent: p.hp.current,
        hpMax: p.hp.max
      }));
      // Add a thematic enemy matching loaded storyline preset
      const storylineName = (action.payload.worldBible || '').toLowerCase();
      const enemyName = storylineName.includes('hacker') ? 'Sentry' : 
                        storylineName.includes('abyss') ? 'Shoggoth' : 
                        storylineName.includes('precursor') ? 'Drone' : 'Fiend';
      
      newTokens.push({
        id: 't_enemy',
        name: enemyName,
        x: 5,
        y: 2,
        color: '#ef4444',
        hpCurrent: 20,
        hpMax: 20,
        isEnemy: true
      });

      return {
        ...state,
        worldBible: action.payload.worldBible,
        toneAndTheme: action.payload.toneAndTheme,
        artStyle: action.payload.artStyle,
        gameRules: action.payload.gameRules,
        messages: [
          {
            id: '1',
            role: Role.SYSTEM,
            author: 'System',
            content: [{ type: GameActionType.TEXT, text: "Game reset. Storyline preset loaded successfully!" }],
            timestamp: new Date().toISOString(),
          },
          {
            id: Date.now().toString(),
            role: Role.GM,
            author: 'GM',
            content: [{ type: GameActionType.TEXT, text: action.payload.initialMessage }],
            timestamp: new Date().toISOString(),
          }
        ],
        currentScene: action.payload.startingScene,
        players: action.payload.players,
        currentPlayer: action.payload.players[0]?.name || '',
        status: GameStatus.PLAYER_TURN,
        worldElements: action.payload.worldElements || [],
        worldDesignRules: action.payload.worldDesignRules || [],
        activeChallenge: null,
        battlemapTokens: newTokens
      };
    }
    case 'SET_ACTIVE_CHALLENGE':
      return {
        ...state,
        activeChallenge: action.payload.challenge
      };
    case 'CLEAR_ACTIVE_CHALLENGE':
      return {
        ...state,
        activeChallenge: null
      };
    case 'SET_BATTLEMAP_TOKENS':
      return {
        ...state,
        battlemapTokens: action.payload.tokens
      };
    case 'MOVE_BATTLEMAP_TOKEN':
      return {
        ...state,
        battlemapTokens: (state.battlemapTokens || []).map(t => 
          t.id === action.payload.id ? { ...t, x: action.payload.x, y: action.payload.y } : t
        )
      };
    case 'ADD_BATTLEMAP_TOKEN':
      return {
        ...state,
        battlemapTokens: [...(state.battlemapTokens || []), action.payload.token]
      };
    case 'REMOVE_BATTLEMAP_TOKEN':
      return {
        ...state,
        battlemapTokens: (state.battlemapTokens || []).filter(t => t.id !== action.payload.id)
      };
    case 'SET_ROOM_INFO':
      return {
        ...state,
        roomId: action.payload.roomId,
        isHost: action.payload.isHost,
        isGuest: action.payload.isGuest
      };
    case 'REPLACE_GAME_STATE':
      return { ...action.payload.state };
    case 'ADD_WORLD_ELEMENT':
      return {
        ...state,
        worldElements: [...(state.worldElements || []), action.payload.element]
      };
    case 'REMOVE_WORLD_ELEMENT':
      return {
        ...state,
        worldElements: (state.worldElements || []).filter(el => el.id !== action.payload.id)
      };
    case 'UPDATE_WORLD_ELEMENT':
      return {
        ...state,
        worldElements: (state.worldElements || []).map(el => 
          el.id === action.payload.id ? { ...el, ...action.payload.updates } : el
        )
      };
    case 'UPDATE_WORLD_DESIGN_RULES':
      return {
        ...state,
        worldDesignRules: action.payload.rules
      };
    case 'UPDATE_SERVICE_PROVIDER':
      return { ...state, serviceProvider: action.payload.provider };
    case 'SET_ROOM_INFO':
      return {
        ...state,
        roomId: action.payload.roomId,
        isHost: action.payload.isHost,
        isGuest: action.payload.isGuest
      };
    case 'REPLACE_GAME_STATE':
      return {
        ...action.payload.state,
        roomId: state.roomId,
        isHost: state.isHost,
        isGuest: state.isGuest,
        serviceProvider: state.serviceProvider
      };
    default:
      return state;
  }
};


export const useGameEngine = () => {
  const [gameState, dispatch] = useReducer(gameReducer, INITIAL_GAME_STATE);

  // Synchronized Player-Action Sender for Guest clients
  const sendPlayerAction = useCallback((action: any) => {
    if (!gameState.roomId || !gameState.isGuest) return;
    fetch(`/api/room/${gameState.roomId}/player-action`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action })
    }).catch(err => console.debug("Action sync skipped/offline:", err));
  }, [gameState.roomId, gameState.isGuest]);

  // Effect for handling the GM's turn
  useEffect(() => {
    if (gameState.status !== GameStatus.AWAITING_GM_RESPONSE || gameState.isGuest) return;

    const fetchGmResponse = async () => {
      try {
        const gmResponseText = await getGmResponse(gameState.messages, gameState);
        const { content, sceneImage } = parseGmResponse(gmResponseText);

        const gmMessage: Message = {
          id: Date.now().toString(),
          role: Role.GM,
          author: 'GM',
          content: content,
          timestamp: new Date().toISOString(),
        };
        
        dispatch({ type: 'GM_RESPONSE_RECEIVED', payload: { message: gmMessage } });

        if (sceneImage) {
          dispatch({ type: 'SCENE_IMAGE_UPDATE_START', payload: { scene: sceneImage } });
          const imageUrl = gameState.serviceProvider === ServiceProvider.CLOUD
            ? await generateImage(sceneImage.prompt)
            : generateLocalImagePlaceholder(sceneImage.prompt);
          dispatch({ type: 'SCENE_IMAGE_UPDATE_SUCCESS', payload: { scene: { ...sceneImage, url: imageUrl } } });
        }
      } catch (e) {
        dispatch({ type: 'ACTION_FAILED', payload: { error: (e as Error).message } });
      }
    };

    fetchGmResponse();
  }, [gameState.status, gameState.messages, gameState]); // Dependency is fine as it's gated by status

  // Effect for handling the AI player's turn (Autopilot)
  useEffect(() => {
    if (gameState.status !== GameStatus.PLAYER_TURN || gameState.isGuest) return;
    
    // Find if the current player is an AI companion
    const currentHero = gameState.players.find(p => p.name === gameState.currentPlayer);
    if (!currentHero || !currentHero.isAiCompanion) return;

    let isSubscribed = true;

    const fetchCompanionResponse = async () => {
      try {
        const response = await fetch('/api/companion-response', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            history: gameState.messages,
            gameState,
            companionName: gameState.currentPlayer
          })
        });

        if (!response.ok) {
          throw new Error(`Companion Autopilot HTTP error ${response.status}`);
        }

        const data = await response.json();
        const actionText = data.response;
        
        if (!isSubscribed) return;

        if (actionText) {
          // Parse if companion wanted to perform a dice roll!
          // We can parse [ACTION:DICE_ROLL|1d20+modifier] or similar
          const regex = /\[ACTION:(DICE_ROLL)\|([^\]]+)\]/i;
          const match = actionText.match(regex);
          
          let finalActionText = actionText;
          let notation: string | null = null;
          
          if (match) {
            // Remove the action notation from the raw response text so it doesn't duplicate
            finalActionText = actionText.replace(match[0], '').trim();
            notation = match[2];
          }

          if (notation) {
            // Execute dice roll automatically on their behalf
            addDiceRoll(notation, gameState.currentPlayer, finalActionText);
          } else {
            // Send as a standard text message
            addMessage(finalActionText, gameState.currentPlayer);
          }
        } else {
          addMessage(`I steel my nerves and proceed cautiously.`, gameState.currentPlayer);
        }
      } catch (e) {
        console.error("Failed to fetch companion autopilot action:", e);
        if (isSubscribed) {
          addMessage(`I brace myself for what lies ahead.`, gameState.currentPlayer);
        }
      }
    };

    // Give a short 1.5 seconds delay for natural breathing pace of roleplaying,
    // so user can read what just happened before AI automatically takes action.
    const timer = setTimeout(() => {
      fetchCompanionResponse();
    }, 1800);

    return () => {
      isSubscribed = false;
      clearTimeout(timer);
    };
  }, [gameState.status, gameState.currentPlayer, gameState.players, gameState.messages, addMessage, addDiceRoll]);


  const addMessage = useCallback((text: string, author: Player) => {
    const message: Message = {
      id: Date.now().toString(),
      role: Role.PLAYER,
      author,
      content: [{ type: GameActionType.TEXT, text }],
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'PLAYER_MESSAGE_SENT', payload: { message } });
    sendPlayerAction({ type: 'ADD_MESSAGE', text, author });
  }, [sendPlayerAction]);

  const addDiceRoll = useCallback((notation: string, author: Player, label?: string) => {
    const result = rollDice(notation);
    const content: MessageContent[] = [];
    if (label && label.trim()) {
      content.push({ type: GameActionType.TEXT, text: `Rolled for ${label.trim()}:` });
    }
    content.push({ type: GameActionType.DICE_ROLL, notation, result });

    const message: Message = {
      id: Date.now().toString(),
      role: Role.PLAYER,
      author,
      content,
      timestamp: new Date().toISOString(),
    };
    dispatch({ type: 'PLAYER_MESSAGE_SENT', payload: { message } });
    sendPlayerAction({ type: 'ADD_DICE_ROLL', notation, author, label });
  }, [sendPlayerAction]);

  const generateImageFromPrompt = useCallback(async (prompt: string, author: Player) => {
    dispatch({ type: 'SCENE_IMAGE_UPDATE_START', payload: { scene: { type: GameActionType.IMAGE_GENERATION, prompt, url: '' } } });
    
    try {
      const imageUrl = gameState.serviceProvider === ServiceProvider.CLOUD
        ? await generateImage(prompt)
        : generateLocalImagePlaceholder(prompt);

      const scene: ImageGeneration = { type: GameActionType.IMAGE_GENERATION, prompt, url: imageUrl };
      const message: Message = {
        id: Date.now().toString(),
        role: Role.PLAYER,
        author,
        content: [scene],
        timestamp: new Date().toISOString(),
      };

      dispatch({ type: 'PLAYER_IMAGE_GENERATED', payload: { message, scene } });
    } catch (e) {
      dispatch({ type: 'ACTION_FAILED', payload: { error: (e as Error).message } });
    }
  }, [gameState.serviceProvider]);

  const updateCreativeControls = useCallback((settings: Partial<Pick<GameState, 'worldBible' | 'toneAndTheme' | 'artStyle' | 'gameRules'>>) => {
      dispatch({ type: 'UPDATE_CREATIVE_CONTROLS', payload: { settings } });
  }, []);
  
  const updatePlayerState = useCallback((
    playerName: Player, 
    notes?: string, 
    inventory?: string[], 
    pClass?: string, 
    hp?: { current: number; max: number }, 
    attributes?: Partial<PlayerAttributes>,
    isAiCompanion?: boolean,
    avatarUrl?: string
  ) => {
      dispatch({ 
        type: 'UPDATE_PLAYER_STATE', 
        payload: { playerName, notes, inventory, class: pClass, hp, attributes, isAiCompanion, avatarUrl } 
      });
      sendPlayerAction({ 
        type: 'UPDATE_PLAYER_STATE', 
        playerName, 
        notes, 
        inventory, 
        class: pClass, 
        hp, 
        attributes, 
        isAiCompanion, 
        avatarUrl 
      });
  }, [sendPlayerAction]);

  const addPlayer = useCallback((
    name: string, 
    pClass?: string, 
    hpMax?: number, 
    attributes?: PlayerAttributes, 
    notes?: string, 
    inventory?: string[],
    isAiCompanion?: boolean,
    avatarUrl?: string
  ) => {
      dispatch({ 
        type: 'ADD_PLAYER', 
        payload: { name, class: pClass, hpMax, attributes, notes, inventory, isAiCompanion, avatarUrl } 
      });
      sendPlayerAction({ 
        type: 'ADD_PLAYER', 
        name, 
        class: pClass, 
        hpMax, 
        attributes, 
        notes, 
        inventory, 
        isAiCompanion, 
        avatarUrl 
      });
  }, [sendPlayerAction]);

  const removePlayer = useCallback((playerName: Player) => {
      dispatch({ type: 'REMOVE_PLAYER', payload: { playerName } });
  }, []);

  const setCurrentPlayer = useCallback((playerName: Player) => {
      dispatch({ type: 'SET_CURRENT_PLAYER', payload: { playerName } });
  }, []);

  const resetStory = useCallback((
    worldBible: string, 
    toneAndTheme: string, 
    artStyle: string, 
    gameRules: string, 
    initialMessage: string, 
    startingScene: ImageGeneration, 
    players: PlayerState[],
    worldElements?: WorldElement[],
    worldDesignRules?: string[]
  ) => {
      dispatch({ 
        type: 'RESET_STORY', 
        payload: { worldBible, toneAndTheme, artStyle, gameRules, initialMessage, startingScene, players, worldElements, worldDesignRules } 
      });
  }, []);

  const addWorldElement = useCallback((element: WorldElement) => {
    dispatch({ type: 'ADD_WORLD_ELEMENT', payload: { element } });
  }, []);

  const removeWorldElement = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_WORLD_ELEMENT', payload: { id } });
  }, []);

  const updateWorldElement = useCallback((id: string, updates: Partial<WorldElement>) => {
    dispatch({ type: 'UPDATE_WORLD_ELEMENT', payload: { id, updates } });
  }, []);

  const updateWorldDesignRules = useCallback((rules: string[]) => {
    dispatch({ type: 'UPDATE_WORLD_DESIGN_RULES', payload: { rules } });
  }, []);
  
  const updateServiceProvider = useCallback((provider: ServiceProvider) => {
    dispatch({ type: 'UPDATE_SERVICE_PROVIDER', payload: { provider } });
  }, []);

  const moveBattlemapToken = useCallback((id: string, x: number, y: number) => {
    dispatch({ type: 'MOVE_BATTLEMAP_TOKEN', payload: { id, x, y } });
    sendPlayerAction({ type: 'MOVE_TOKEN', id, x, y });
  }, [sendPlayerAction]);

  const addBattlemapToken = useCallback((token: BattlemapToken) => {
    dispatch({ type: 'ADD_BATTLEMAP_TOKEN', payload: { token } });
  }, []);

  const removeBattlemapToken = useCallback((id: string) => {
    dispatch({ type: 'REMOVE_BATTLEMAP_TOKEN', payload: { id } });
  }, []);

  const clearActiveChallenge = useCallback(() => {
    dispatch({ type: 'CLEAR_ACTIVE_CHALLENGE' });
  }, []);

  const setRoomInfo = useCallback((roomId?: string, isHost?: boolean, isGuest?: boolean) => {
    dispatch({ type: 'SET_ROOM_INFO', payload: { roomId, isHost, isGuest } });
  }, []);

  const replaceGameState = useCallback((state: GameState) => {
    dispatch({ type: 'REPLACE_GAME_STATE', payload: { state } });
  }, []);

  // Room Synch Effect (Hosts & Guests)
  useEffect(() => {
    if (!gameState.roomId) return;

    let active = true;
    const intervalTime = 1600;
    let timer: any;

    const runSync = async () => {
      if (!active) return;
      try {
        if (gameState.isHost) {
          // Send current state to players, pull new guest registrations
          const res = await fetch(`/api/room/${gameState.roomId}/host-sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ gameState })
          });
          if (res.ok && active) {
            const data = await res.json();
            if (data.pendingActions && data.pendingActions.length > 0) {
              data.pendingActions.forEach((act: any) => {
                if (!active) return;
                console.log("GM Processing Guest Action:", act);
                if (act.type === 'ADD_PLAYER') {
                  addPlayer(act.name, act.class, act.hpMax, act.attributes, act.notes, act.inventory, act.isAiCompanion, act.avatarUrl);
                } else if (act.type === 'ADD_MESSAGE') {
                  addMessage(act.text, act.author);
                } else if (act.type === 'ADD_DICE_ROLL') {
                  addDiceRoll(act.notation, act.author, act.label);
                } else if (act.type === 'MOVE_TOKEN') {
                  moveBattlemapToken(act.id, act.x, act.y);
                } else if (act.type === 'UPDATE_PLAYER_STATE') {
                  updatePlayerState(act.playerName, act.notes, act.inventory, act.class, act.hp, act.attributes, act.isAiCompanion, act.avatarUrl);
                } else if (act.type === 'SET_CURRENT_PLAYER') {
                  dispatch({ type: 'SET_CURRENT_PLAYER', payload: { playerName: act.playerName } });
                }
              });
            }
          }
        } else if (gameState.isGuest) {
          // Fetch current state from Host
          const res = await fetch(`/api/room/${gameState.roomId}/player-state`);
          if (res.ok && active) {
            const data = await res.json();
            if (data.state && active) {
              const currentMsgCount = gameState.messages.length;
              const remoteMsgCount = data.state.messages.length;
              const currentTokenCoords = (gameState.battlemapTokens || []).map(t => `${t.id}:${t.x}:${t.y}`).join(',');
              const remoteTokenCoords = (data.state.battlemapTokens || []).map((t: any) => `${t.id}:${t.x}:${t.y}`).join(',');
              const currentPlayersHp = gameState.players.map(p => `${p.name}:${p.hp.current}`).join(',');
              const remotePlayersHp = data.state.players.map((p: any) => `${p.name}:${p.hp.current}`).join(',');

              if (
                currentMsgCount !== remoteMsgCount || 
                currentTokenCoords !== remoteTokenCoords || 
                currentPlayersHp !== remotePlayersHp ||
                gameState.currentPlayer !== data.state.currentPlayer ||
                gameState.status !== data.state.status ||
                gameState.currentScene?.url !== data.state.currentScene?.url
              ) {
                replaceGameState(data.state);
              }
            }
          }
        }
      } catch (err) {
        console.debug("Lobby syncing tick skipped (silent/offline):", err);
      } finally {
        if (active) {
          timer = setTimeout(runSync, intervalTime);
        }
      }
    };

    timer = setTimeout(runSync, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    gameState.roomId, 
    gameState.isHost, 
    gameState.isGuest, 
    gameState.messages.length,
    gameState.battlemapTokens,
    gameState.players,
    gameState.currentPlayer,
    gameState.status,
    gameState.currentScene?.url,
    addPlayer, 
    addMessage, 
    addDiceRoll, 
    moveBattlemapToken, 
    updatePlayerState,
    replaceGameState
  ]);

  const currentHero = gameState.players.find(p => p.name === gameState.currentPlayer);
  const isCompanionThinking = gameState.status === GameStatus.PLAYER_TURN && !!currentHero?.isAiCompanion;
  const isGmThinking = gameState.status === GameStatus.AWAITING_GM_RESPONSE;
  const isGeneratingImage = gameState.status === GameStatus.GENERATING_IMAGE;

  return { 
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
    addWorldElement,
    removeWorldElement,
    updateWorldElement,
    updateWorldDesignRules,
    updateServiceProvider, 
    moveBattlemapToken,
    addBattlemapToken,
    removeBattlemapToken,
    clearActiveChallenge,
    setRoomInfo,
    replaceGameState,
    isGmThinking, 
    isGeneratingImage,
    isCompanionThinking
  };
};
