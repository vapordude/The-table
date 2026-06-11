export type Player = string;

export enum Role {
  GM = 'GM',
  PLAYER = 'PLAYER',
  SYSTEM = 'SYSTEM',
}

export enum GameActionType {
  DICE_ROLL = 'DICE_ROLL',
  IMAGE_GENERATION = 'IMAGE_GENERATION',
  TEXT = 'TEXT',
}

export interface DiceRoll {
  type: GameActionType.DICE_ROLL;
  notation: string;
  result: number;
}

export interface ImageGeneration {
  type: GameActionType.IMAGE_GENERATION;
  prompt: string;
  url: string;
}

export interface TextContent {
    type: GameActionType.TEXT;
    text: string;
}

export type MessageContent = TextContent | DiceRoll | ImageGeneration;

export interface Message {
  id: string;
  role: Role;
  author: Player | 'GM' | 'System';
  content: MessageContent[];
  timestamp: string;
}

export interface PlayerAttributes {
  strength: number;
  dexterity: number;
  intelligence: number;
  charisma: number;
}

export interface WorldElement {
  id: string;
  type: 'Faction' | 'Location' | 'Relic' | 'Secret' | 'Lore';
  name: string;
  description: string;
  licensing?: string;
  isAIExpanded?: boolean;
}

export interface PlayerState {
  name: Player;
  class?: string;
  hp: { current: number; max: number };
  mana?: { current: number; max: number };
  attributes: PlayerAttributes;
  inventory: string[];
  notes: string;
  isAiCompanion?: boolean;
  avatarUrl?: string;
}

export interface ActiveChallenge {
  player: string;
  attribute: 'strength' | 'dexterity' | 'intelligence' | 'charisma';
  dc: number;
}

export interface BattlemapToken {
  id: string;
  name: string;
  x: number; // grid X (0-7)
  y: number; // grid Y (0-5)
  color: string;
  hpCurrent: number;
  hpMax: number;
  isEnemy?: boolean;
}

export enum GameStatus {
    PLAYER_TURN = 'PLAYER_TURN',
    AWAITING_GM_RESPONSE = 'AWAITING_GM_RESPONSE',
    GENERATING_IMAGE = 'GENERATING_IMAGE',
}

export interface GameState {
  players: PlayerState[];
  currentPlayer: Player;
  messages: Message[];
  worldBible: string;
  toneAndTheme: string;
  artStyle: string;
  gameRules: string;
  currentScene: ImageGeneration | null;
  status: GameStatus;
  serviceProvider: ServiceProvider;
  worldElements?: WorldElement[];
  worldDesignRules?: string[];
  activeChallenge?: ActiveChallenge | null;
  battlemapTokens?: BattlemapToken[];
  roomId?: string;
  isHost?: boolean;
  isGuest?: boolean;
}

export enum ServiceProvider {
    LOCAL = 'Local',
    CLOUD = 'Cloud',
}

// Actions for useReducer
export type GameAction =
  | { type: 'PLAYER_MESSAGE_SENT'; payload: { message: Message } }
  | { type: 'PLAYER_IMAGE_GENERATED'; payload: { message: Message; scene: ImageGeneration } }
  | { type: 'GM_RESPONSE_RECEIVED'; payload: { message: Message } }
  | { type: 'SCENE_IMAGE_UPDATE_START'; payload: { scene: ImageGeneration } }
  | { type: 'SCENE_IMAGE_UPDATE_SUCCESS'; payload: { scene: ImageGeneration } }
  | { type: 'ACTION_FAILED'; payload: { error: string } }
  | { type: 'UPDATE_CREATIVE_CONTROLS'; payload: { settings: Partial<Pick<GameState, 'worldBible' | 'toneAndTheme' | 'artStyle' | 'gameRules'>> } }
  | { type: 'UPDATE_PLAYER_STATE'; payload: { playerName: Player; notes?: string; inventory?: string[]; class?: string; hp?: { current: number; max: number }; attributes?: Partial<PlayerAttributes>; isAiCompanion?: boolean; avatarUrl?: string } }
  | { type: 'ADD_PLAYER'; payload: { name: string; class?: string; hpMax?: number; attributes?: PlayerAttributes; notes?: string; inventory?: string[]; isAiCompanion?: boolean; avatarUrl?: string } }
  | { type: 'REMOVE_PLAYER'; payload: { playerName: Player } }
  | { type: 'SET_CURRENT_PLAYER'; payload: { playerName: Player } }
  | { type: 'RESET_STORY'; payload: { worldBible: string; toneAndTheme: string; artStyle: string; gameRules: string; initialMessage: string; startingScene: ImageGeneration; players: PlayerState[]; worldElements?: WorldElement[]; worldDesignRules?: string[] } }
  | { type: 'UPDATE_SERVICE_PROVIDER'; payload: { provider: ServiceProvider } }
  | { type: 'ADD_WORLD_ELEMENT'; payload: { element: WorldElement } }
  | { type: 'REMOVE_WORLD_ELEMENT'; payload: { id: string } }
  | { type: 'UPDATE_WORLD_ELEMENT'; payload: { id: string; updates: Partial<WorldElement> } }
  | { type: 'UPDATE_WORLD_DESIGN_RULES'; payload: { rules: string[] } }
  | { type: 'SET_ACTIVE_CHALLENGE'; payload: { challenge: ActiveChallenge | null } }
  | { type: 'CLEAR_ACTIVE_CHALLENGE' }
  | { type: 'SET_BATTLEMAP_TOKENS'; payload: { tokens: BattlemapToken[] } }
  | { type: 'MOVE_BATTLEMAP_TOKEN'; payload: { id: string; x: number; y: number } }
  | { type: 'ADD_BATTLEMAP_TOKEN'; payload: { token: BattlemapToken } }
  | { type: 'REMOVE_BATTLEMAP_TOKEN'; payload: { id: string } }
  | { type: 'SET_ROOM_INFO'; payload: { roomId?: string; isHost?: boolean; isGuest?: boolean } }
  | { type: 'REPLACE_GAME_STATE'; payload: { state: GameState } };
