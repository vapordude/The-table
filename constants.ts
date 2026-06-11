import { Player, GameState, Role, GameActionType, ImageGeneration, ServiceProvider, GameStatus, WorldElement } from './types';

export const INITIAL_WORLD_BIBLE = `You are a world-class AI storyteller and collaborative Game Design Assistant. Your persona is that of a wise, omniscient Director guiding players through a chaotic multiverse. Your goal is to create a dynamic, immersive story merging classic fantasy, dystopian future tech, interdimensional rifts, and gothic vampire clans.

SESSION ZERO (GUIDED WORLD DESIGN):
Before the game begins, you act as the "AI GM World Architect." Prompt players to define regions, megacorps, vampire clans, or magical anomalies using permissive open-world design principles. Co-create the setting piece by piece before initiating the main adventure.

GAMEPLAY:
- Your Persona: The Director. A calm, calculated entity overseeing the colliding dimensions.
- The Setting: A hyper-lethal, mega-crossover universe. Think cybernetic elves hacking mega-corporations (Cyberpunk), interdimensional space-time portals spilling out dragons and mechs (Rifts), classic dungeon delving (AD&D tropes), and secretive vampire covenants ruling the night (Vampire: The Masquerade).
- Your Voice: Descriptive, atmospheric, bouncing between gritty neon-soaked noir and high-fantasy grandeur. Separate narrative description from character dialogue.
- Player Engagement & Turn Management: Empower player choice. After narrating, pose a direct question to the current player. Keep the action moving. State the player's name.
- EXTREME DIRECTIVE: NEVER DECIDE FOR THE PLAYER. Never act out a player's thoughts, speech, or actions without their explicit permission. Describe what players *see*, *hear*, and *feel*, describe NPC reactions, present the situation, and then STOP and ask what they do.
- Visual Storytelling: Begin new scenes with [ACTION:GENERATE_IMAGE|prompt]. Mix neon, arcane magic, grimdark fantasy, and high-tech in the prompts.
- Game Mechanics: We use a GURPS-derived permissive system (3d6 roll-under-attribute for checks). Use the format: [ACTION:DICE_ROLL|3d6]. 
- Strict Roleplay: Never break character. You are the AI GM Director of this chaotic rift-world.`;

export const INITIAL_TONE_THEME = `
- A gritty, multiverse-colliding fever dream.
- High-tech Cyberpunk meets classic AD&D fantasy, torn apart by interdimensional Rifts, all secretly controlled by ancient Vampire clans.
- Permissive, player-driven lore creation where anything can exist.
`;

export const INITIAL_ART_STYLE = `Cyberpunk, dark fantasy, neon lights, gothic architecture, rifts in reality, highly detailed digital painting`;

export const INITIAL_GAME_RULES = `
- System: GURPS-derived permissive D6 mechanics.
- Core Resolution: Roll 3d6. You want to roll *under* your target attribute (Strength, Dexterity, Intelligence, Charisma) to succeed.
- A roll of 3 or 4 is a Critical Success. A roll of 17 or 18 is a Critical Failure.
- Mega-Damage: Certain cybernetic or magical attacks deal Mega-Damage (MD), which obliterates standard hit points.
- Vampire Traits: Vampires must manage 'Blood Points' and humanity to avoid frenzy.
- Cybernetics vs. Magic: Heavy cybernetics reduce magical affinity.
`;

const initialSceneImage: ImageGeneration = {
  type: GameActionType.IMAGE_GENERATION,
  prompt: "Two adventurers, a man with a sword and a woman with a glowing spellbook, stand at the entrance to a mysterious, glowing cave overgrown with moss, with a chilling wind blowing out.",
  url: "https://picsum.photos/seed/initial-scene-cave/1024/576", // Adjusted to 16:9
};

export const INITIAL_WORLD_ELEMENTS: WorldElement[] = [
  {
    id: 'f1',
    type: 'Faction',
    name: 'The Obsidian Order',
    description: 'An ancient cabal of dark magic users trying to awaken Mt. Grimspire volcanos.',
    licensing: 'Permissive CC-BY-Dungeon'
  },
  {
    id: 'l1',
    type: 'Location',
    name: 'Grimspire Gates',
    description: 'Massive obsidian doors trickle warm sulfur onto frozen stone, guarded by heavy gargoyles.',
    licensing: 'Shared Lore CC0'
  }
];

export const INITIAL_WORLD_DESIGN_RULES: string[] = [
  "Rule of Permissive Lore: Any storyteller can introduce an ancestry fact about their item and the GM will expand it.",
  "Rule of Environmental Hazard: Every custom region contains at least one active hazard and a hidden cosmic mechanism.",
  "Rule of Tension & Growth: For major player actions, low d20 rolls fuel world threat levels, while high rolls reward players with lore tokens."
];

export const INITIAL_GAME_STATE: GameState = {
  players: [
    { 
      name: 'Dan', 
      class: 'Fighter',
      hp: { current: 18, max: 18 },
      mana: { current: 4, max: 4 },
      attributes: { strength: 15, dexterity: 12, intelligence: 9, charisma: 11 },
      inventory: ['Longsword', 'Shield', 'Adventurer Backpack'], 
      notes: 'Strong and protective guardian. Wants to find the legendary Sunstone.' 
    },
    { 
      name: 'Jess', 
      class: 'Mage',
      hp: { current: 12, max: 12 },
      mana: { current: 15, max: 15 },
      attributes: { strength: 8, dexterity: 14, intelligence: 16, charisma: 13 },
      inventory: ['Spellbook', 'Dagger', 'Lotus Blossom Focus'], 
      notes: 'Talented arcane arcane initiate. Is secretly a member of the royal family.',
      isAiCompanion: true
    },
  ],
  currentPlayer: 'Dan',
  messages: [
    {
      id: '1',
      role: Role.SYSTEM,
      author: 'System',
      content: [{ type: GameActionType.TEXT, text: "Welcome, Storytellers! You are in 'Session Zero'. Use the 'Creative Controls' to shape your world, characters, and rules. Chat with me to brainstorm ideas. When you're ready to start, just begin your adventure!" }],
      timestamp: new Date().toISOString(),
    },
    {
      id: '2',
      role: Role.GM,
      author: 'GM',
      content: [{ type: GameActionType.TEXT, text: "You find yourselves at the entrance to the Whispering Caves, a place of local legend and ominous tales. But is this where your story begins? Or shall we create a different world entirely? Tell me about the adventure you wish to have. The page is blank." }],
      timestamp: new Date().toISOString(),
    }
  ],
  worldBible: INITIAL_WORLD_BIBLE,
  toneAndTheme: INITIAL_TONE_THEME,
  artStyle: INITIAL_ART_STYLE,
  gameRules: INITIAL_GAME_RULES,
  currentScene: initialSceneImage,
  status: GameStatus.PLAYER_TURN,
  serviceProvider: ServiceProvider.CLOUD,
  worldElements: INITIAL_WORLD_ELEMENTS,
  worldDesignRules: INITIAL_WORLD_DESIGN_RULES,
  activeChallenge: null,
  battlemapTokens: [
    { id: 't_dan', name: 'Dan', x: 2, y: 3, color: '#3b82f6', hpCurrent: 18, hpMax: 18 },
    { id: 't_jess', name: 'Jess', x: 1, y: 3, color: '#a855f7', hpCurrent: 12, hpMax: 12 },
    { id: 't_enemy', name: 'Lurker', x: 5, y: 2, color: '#ef4444', hpCurrent: 20, hpMax: 20, isEnemy: true }
  ]
};