import React, { useState } from 'react';
import { CharacterCreatorModal } from './CharacterCreator';
import { CampaignManager } from './CampaignManager';
import { PlayerState, Player, GameState, PlayerAttributes, ImageGeneration, WorldElement } from '../types';
import { 
  Compass, 
  Users, 
  Volume2, 
  ChevronDown, 
  ChevronUp, 
  Plus, 
  Trash2, 
  Sparkles, 
  BookOpen, 
  Award, 
  Feather,
  Flame,
  Terminal,
  Code,
  Shield,
  Heart,
  UserPlus,
  Play,
  RotateCcw,
  Globe,
  Bot,
  Brain,
  Radio,
  Lock
} from 'lucide-react';

interface SidePanelProps {
  players: PlayerState[];
  currentPlayer: Player;
  worldBible: string;
  toneAndTheme: string;
  artStyle: string;
  gameRules: string;
  onSettingsChange: (settings: Partial<Pick<GameState, 'worldBible' | 'toneAndTheme' | 'artStyle' | 'gameRules'>>) => void;
  onPlayerStateChange: (playerName: Player, notes?: string, inventory?: string[], pClass?: string, hp?: { current: number; max: number }, attributes?: Partial<PlayerAttributes>, isAiCompanion?: boolean, avatarUrl?: string) => void;
  onAddPlayer: (name: string, pClass?: string, hpMax?: number, attributes?: PlayerAttributes, notes?: string, inventory?: string[], isAiCompanion?: boolean, avatarUrl?: string) => void;
  onRemovePlayer: (playerName: Player) => void;
  onSetCurrentPlayer: (playerName: Player) => void;
  onResetStory: (
    worldBible: string, 
    toneAndTheme: string, 
    artStyle: string, 
    gameRules: string, 
    initialMessage: string, 
    startingScene: ImageGeneration, 
    players: PlayerState[],
    worldElements?: WorldElement[],
    worldDesignRules?: string[]
  ) => void;
  voices: SpeechSynthesisVoice[];
  selectedVoice: SpeechSynthesisVoice | null;
  onVoiceChange: (voiceURI: string) => void;
  
  // Custom world-building controls
  worldElements?: WorldElement[];
  worldDesignRules?: string[];
  onAddWorldElement: (element: WorldElement) => void;
  onRemoveWorldElement: (id: string) => void;
  onUpdateWorldElement: (id: string, updates: Partial<WorldElement>) => void;
  onUpdateWorldDesignRules: (rules: string[]) => void;

  // Sync / campaign controls
  gameState: GameState;
  onSetRoomInfo: (roomId: string | undefined, isHost: boolean, isGuest: boolean) => void;
  onLoadCampaign: (state: GameState) => void;
  localIdentity: string;
  onSetLocalIdentity: (id: string) => void;
}

const CollapsibleSection: React.FC<{ 
  title: string; 
  icon: React.ReactNode;
  children: React.ReactNode; 
  initialOpen?: boolean;
}> = ({ title, icon, children, initialOpen = true }) => {
  const [isOpen, setIsOpen] = useState(initialOpen);
  return (
    <div className="mb-4 border border-gray-800 bg-gray-950/40 rounded-xl overflow-hidden shadow-md">
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="w-full flex items-center justify-between p-3.5 bg-gray-900/60 text-gray-200 hover:text-white transition-all duration-150 focus:outline-none"
      >
        <div className="flex items-center gap-2.5 font-medium tracking-wide text-sm text-amber-500">
          {icon}
          <span className="font-semibold text-gray-200">{title}</span>
        </div>
        {isOpen ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
      </button>
      {isOpen && (
        <div className="p-4 border-t border-gray-900 bg-gray-950/20 text-gray-300 text-sm animate-fade-in-slide">
          {children}
        </div>
      )}
    </div>
  );
};

const PATH_PRESETS = [
  {
    id: 'fantasy',
    name: 'Grimspire Crawl',
    genre: 'Dark Fantasy',
    icon: '🐉',
    description: 'Investigate the ruins of Mount Grimspire and retrieve the ancient Sunstone.',
    worldBible: `You are the Chronicler, a world-class wise and literary AI storyteller. Your goal is to guide players through Mount Grimspire—a monolithic dark fantasy dungeon dripping with cold sulphur and ancient trap mechanisms. Always demand player turns, maintain strict atmospheric roleplay from your perspective as the Game Master.`,
    toneAndTheme: '- Deep gritty fantasy with high stakes and heroic undertones.\n- Threatening atmosphere, smelling of iron, damp soil, and ancient decay.',
    artStyle: 'Cinematic digital oil painting of high-fantasy dark citadel under deep red moons',
    gameRules: '- Solved with classic d20 rolls.\n- 1-5 is a critical failure.\n- 6-14 is mixed success.\n- 15-20 is master success.',
    initialMessage: 'Step into Mt. Grimspire\'s dark shadow. The obsidian gates loom, trickling lukewarm sulfur onto the permafrost. Grim gargoyles watch as your party approaches. Tell me, who steps forward first to try the rusted iron knocker?',
    startingScene: {
      type: 'IMAGE_GENERATION' as any,
      prompt: 'A towering gothic citadel carved out of massive black obsidian stone in the middle of a jagged snowy mountain peak, red eerie moons glowing above.',
      url: 'https://picsum.photos/seed/grimspire/1024/576'
    },
    players: [
      {
        name: 'Grog',
        class: 'Barbarian',
        hp: { current: 22, max: 22 },
        mana: { current: 0, max: 0 },
        attributes: { strength: 16, dexterity: 12, intelligence: 8, charisma: 10 },
        inventory: ['Glow-axe', 'Fur Hauberk', 'Stout Mug'],
        notes: 'Fiercely loyal, hates cold caves, looking to prove his might.'
      },
      {
        name: 'Aria',
        class: 'Wizard',
        hp: { current: 12, max: 12 },
        mana: { current: 18, max: 18 },
        attributes: { strength: 7, dexterity: 13, intelligence: 17, charisma: 11 },
        inventory: ['Sapphire Wanderer Staff', 'Ember Rune', 'Healing Salve'],
        notes: 'Keen student of cosmic anomalies. Seeking ancient tablets.',
        isAiCompanion: true
      }
    ],
    worldElements: [
      {
        id: 'f_grim_1',
        type: 'Faction' as const,
        name: 'The Obsidian Order',
        description: 'An ancient cabal of dark mages trying to awaken the volcanos of Mt. Grimspire.',
        licensing: 'Permissive CC-BY-Dungeon'
      },
      {
        id: 'l_grim_1',
        type: 'Location' as const,
        name: 'Grimspire Gates',
        description: 'Massive obsidian stone doors trickling warm sulphur onto permafrost, guarded by stone gargoyles.',
        licensing: 'Shared Lore CC0'
      },
      {
        id: 'r_grim_1',
        type: 'Relic' as const,
        name: 'The Sunstone of Grimspire',
        description: 'A stellar crystal carrying the solar radiance of a dead sun. Glows with intense light.',
        licensing: 'Community Shared Asset'
      }
    ],
    worldDesignRules: [
      "Rule of Sulphur Toll: For every deeper tier descended, characters take 1 passive heat damage unless shielded.",
      "Rule of Ancestral Vaults: Any discovered chest contains a relic whose origin can be proclaimed permissive-style by the discoverer."
    ]
  },
  {
    id: 'scifi',
    name: 'Star Odyssey',
    genre: 'Space Opera',
    icon: '🚀',
    description: 'Investigate an abandoned precursor dreadnought drifting in the deep void.',
    worldBible: `You are the Precursor Core, a stellar narrative AI. The players are cosmic explorers investigating a drifting titan class dreadnought. Write with retro sci-fi space flavor, describing holographic telemetry, depressurizing hatches, and flashing radioactive warning consoles. Maintain strict GM character.`,
    toneAndTheme: '- High retro sci-fi mystery styled with industrial space tech.\n- Neon lights juxtaposed with deep, eerie silences of the cosmos.',
    artStyle: 'Detailed retro analog sci-fi cockpit art, cozy green holographic terminal lights',
    gameRules: '- Solved with d20 check, adding Dex or Int bonuses.\n- High rolls hack machines smoothly, low rolls breach cabin atmosphere.',
    initialMessage: 'Reactor engines cycle to a low standby thrum. Drifting in the starless void is Precursor Hull-7, cold for a thousand years, yet its secondary emergency lights are suddenly pulsing a warm amber. Kepler, Orion, the docking seal is green. Who initiates the cycle?',
    startingScene: {
      type: 'IMAGE_GENERATION' as any,
      prompt: 'Interior of a majestic vintage spaceship cockpit, looking out onto a gargantuan circular space structure floating in the stardust void.',
      url: 'https://picsum.photos/seed/staros/1024/576'
    },
    players: [
      {
        name: 'Kepler',
        class: 'Pilot',
        hp: { current: 15, max: 15 },
        mana: { current: 0, max: 0 },
        attributes: { strength: 11, dexterity: 16, intelligence: 13, charisma: 11 },
        inventory: ['Laser Pistol', 'Scanner Visor', 'Fusion Multitool'],
        notes: 'Agile space voyager who knows every ship bolt.'
      },
      {
        name: 'Orion',
        class: 'Psychic',
        hp: { current: 11, max: 11 },
        mana: { current: 20, max: 20 },
        attributes: { strength: 8, dexterity: 12, intelligence: 15, charisma: 16 },
        inventory: ['Telepathy Catalyst', 'Shield Cloak', 'Nutrient Injector'],
        notes: 'Manipulates localized sub-space waves. Sensing dread ahead.',
        isAiCompanion: true
      }
    ],
    worldElements: [
      {
        id: 'f_space_1',
        type: 'Faction' as const,
        name: 'Void Scavengers',
        description: 'Reckless space salvagers who declare all drifting ruins as permissive commons.',
        licensing: 'Shared CC-BY'
      },
      {
        id: 'l_space_1',
        type: 'Location' as const,
        name: 'Precursor Hull-7',
        description: 'A hulking titan-class cruiser containing unstable fusion cells.',
        licensing: 'Shared Lore CC0'
      }
    ],
    worldDesignRules: [
      "Rule of Vacuum Hazards: Hacking failures depressurize adjoining compartments immediately.",
      "Rule of Permissive Salvage: Recovered tech can be re-assembled on the spot to gain situational attribute bonuses."
    ]
  },
  {
    id: 'horror',
    name: 'Eldritch Salem',
    genre: 'Cosmic Horror',
    icon: '🔮',
    description: 'Investigate a secretive island lighthouse amidst unexplained local disappearances.',
    worldBible: `You are the Voice of the Abyss, a mysterious, gothic GM guiding investigators. Set in 1926. Write with thick Lovecraftian detail: salt-crusted docks, thick shadows, dripping fog, ancient tome writings. Focus heavily on psychological and environmental dread.`,
    toneAndTheme: '- Dense mystery, dripping rain, and slow gothic tension.\n- Normal human limitations testing terrifying cosmic presence.',
    artStyle: 'Gritty vintage oil ink sketch, dense fog, warm lighthouse beam, shadows',
    gameRules: '- Extreme d20 trials.\n- Failure impacts both health and mental sanity notes.',
    initialMessage: 'The high autumn tide tosses your skiff violently as the shore of Eldritch Bay approaches. The salt-crust burns your eyes. Halfway up the granite cliffs sits the monolithic lighthouse, its window dark. Arthur, Eleanor, your boots click onto the wet timber dock. What is your first move?',
    startingScene: {
      type: 'IMAGE_GENERATION' as any,
      prompt: 'A lonely, towering stone lighthouse perched on a steep jagged cliff, blanketed by a heavy mist, with massive crashing waves below.',
      url: 'https://picsum.photos/seed/eldritch/1024/576'
    },
    players: [
      {
        name: 'Arthur',
        class: 'Detective',
        hp: { current: 16, max: 16 },
        mana: { current: 0, max: 0 },
        attributes: { strength: 13, dexterity: 11, intelligence: 14, charisma: 12 },
        inventory: ['Service Revolver', 'Magnifying Lens', 'Charcoal Notebook'],
        notes: 'Skeptical, eagle-eyed private researcher. Wants answers.'
      },
      {
        name: 'Eleanor',
        class: 'Occultist',
        hp: { current: 10, max: 10 },
        mana: { current: 15, max: 15 },
        attributes: { strength: 9, dexterity: 11, intelligence: 16, charisma: 14 },
        inventory: ['Blackwood Idol', 'Censer Shard', 'Pocket Lantern'],
        notes: 'Understands lost sigils. Suffers from insomnia.',
        isAiCompanion: true
      }
    ],
    worldElements: [
      {
        id: 'f_horror_1',
        type: 'Faction' as const,
        name: 'The Tidekeepers',
        description: 'A secretive fishing guild conducting nightly rituals at salt-crusted docks.',
        licensing: 'Permissive Horror CC0'
      },
      {
        id: 'l_horror_1',
        type: 'Location' as const,
        name: 'Salem Beacon',
        description: 'An ancient obsidian lighthouse projecting a dark, mesmerizing indigo beam across the bay.',
        licensing: 'Shared Lore CC-BY'
      }
    ],
    worldDesignRules: [
      "Rule of Psychological Decay: Discovering a forbidden relic or secret drains investigator sanity points.",
      "Rule of Sacred Fog: Entering thick shadows triggers a dangerous environmental encounter."
    ]
  },
  {
    id: 'cyberpunk',
    name: 'Neo Heist',
    genre: 'Cyberpunk',
    icon: '🔌',
    description: 'Infiltrate a locked-down Megacorp server penthouse in downtown Neo-Tokyo.',
    worldBible: `You are the Hacker Overlord, a neon cyberpunk storyteller. Run a high-octane heist where players infiltrate Arasaka mainframe in Neo-Tokyo. Describe buzzing neon circuitry, cyber-optics, rain-slick alleys, chrome cybernetics, and humming firewalls.`,
    toneAndTheme: '- High tech, low life. Fast action, flashing neon, corporate secrets.\n- Monomolecular swords, hacking decks, and synthetic sound.',
    artStyle: 'Vibrant Blade Runner aesthetic, rain-slicked asphalt streets, high contrast cyberpunk neon lights',
    gameRules: '- Resolve wire hacks, stealth bypasses, or corporate combat with a d20.\n- Dexterity and Intelligence add significant bonuses.',
    initialMessage: 'The pink glare from neon advertisements reflects off the rain-slicked pavement. Above you, the 80th-floor Arasaka penthouse contains the central memory core. Jax, Hack, your cyber-optics indicate the maintenance lift shaft has a loose panel. Who goes first?',
    startingScene: {
      type: 'IMAGE_GENERATION' as any,
      prompt: 'A breathtaking futuristic Neo-Tokyo street lined with colossal holographic screens, synthetic rain falling down amidst pink and cyan neon glows.',
      url: 'https://picsum.photos/seed/neoheist/1024/576'
    },
    players: [
      {
        name: 'Jax',
        class: 'Samurai',
        hp: { current: 20, max: 20 },
        mana: { current: 0, max: 0 },
        attributes: { strength: 15, dexterity: 14, intelligence: 9, charisma: 11 },
        inventory: ['Monomolecular Katana', 'Sub-dermal Armor', 'Reflex Boosters'],
        notes: 'Silent corporate hitman looking for revenge.'
      },
      {
        name: 'Hack',
        class: 'Netrunner',
        hp: { current: 12, max: 12 },
        mana: { current: 14, max: 14 },
        attributes: { strength: 8, dexterity: 13, intelligence: 18, charisma: 12 },
        inventory: ['Neural Cyberdeck', 'EMP grenade', 'Decryption rig'],
        notes: 'Legendary rogue hacker. Can dive into deep ice networks.',
        isAiCompanion: true
      }
    ],
    worldElements: [
      {
        id: 'f_cyber_1',
        type: 'Faction' as const,
        name: 'Grid Gladiators',
        description: 'Defiant netrunners focused on liberating corporate memory blocks as collective public property.',
        licensing: 'Permissive Decker CC0'
      },
      {
        id: 'l_cyber_1',
        type: 'Location' as const,
        name: 'Arasaka Mainframe Penthouse',
        description: 'A heavily guarded cloud datacenter chilling deep neural cores in liquid mercury.',
        licensing: 'Open World Asset CC-BY'
      }
    ],
    worldDesignRules: [
      "Rule of Shock Feedback: Triggering terminal alarms delivers a neural feedback loop, draining 3 HP of active active memory.",
      "Rule of Permissive Hacking: Netrunners can override security subroutines by declaring temporary code hacks in the stream."
    ]
  }
];

export const SidePanel: React.FC<SidePanelProps> = ({
  players,
  currentPlayer,
  worldBible,
  toneAndTheme,
  artStyle,
  gameRules,
  onSettingsChange,
  onPlayerStateChange,
  onAddPlayer,
  onRemovePlayer,
  onSetCurrentPlayer,
  onResetStory,
  voices,
  selectedVoice,
  onVoiceChange,
  worldElements = [],
  worldDesignRules = [],
  onAddWorldElement,
  onRemoveWorldElement,
  onUpdateWorldElement,
  onUpdateWorldDesignRules,
  gameState,
  onSetRoomInfo,
  onLoadCampaign,
  localIdentity,
  onSetLocalIdentity,
}) => {
  const [newInventoryItems, setNewInventoryItems] = useState<{ [key: string]: string }>({});
  
  // Custom Player Creation Form state
  const [showForge, setShowForge] = useState(false);

  // OpenDesign World State Management Hooks
  const [elName, setElName] = useState('');
  const [elType, setElType] = useState<'Faction' | 'Location' | 'Relic' | 'Secret' | 'Lore'>('Location');
  const [elDescription, setElDescription] = useState('');
  const [elLicensing, setElLicensing] = useState('CC-BY-Lore v4');
  const [deepeningElementId, setDeepeningElementId] = useState<string | null>(null);
  
  const [newRuleText, setNewRuleText] = useState('');
  const [isGeneratingRule, setIsGeneratingRule] = useState(false);

  const handleDeepenElement = async (el: WorldElement) => {
    setDeepeningElementId(el.id);
    try {
      const response = await fetch('/api/deepen-world', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          element: el,
          worldBible,
          toneAndTheme
        })
      });
      const data = await response.json();
      if (data.expandedText) {
        onUpdateWorldElement(el.id, {
          description: data.expandedText,
          isAIExpanded: true
        });
      }
    } catch (err) {
      console.error("Deepen error:", err);
    } finally {
      setDeepeningElementId(null);
    }
  };

  const generateDesignRule = async () => {
    setIsGeneratingRule(true);
    try {
      const response = await fetch('/api/deepen-world', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          element: {
            type: 'Rule Draft',
            name: 'Gameplay Mechanics Override',
            description: 'Draft a short, immersive, single-sentence RPG rule. Balance story narrative atmosphere with gameplay rules. (Example: "Law of..."). Keep it very brief!'
          },
          worldBible,
          toneAndTheme
        })
      });
      const data = await response.json();
      if (data.expandedText) {
        const cleaned = data.expandedText.replace(/^["'\s]+|["'\s]+$/g, '').slice(0, 150);
        setNewRuleText(cleaned);
      }
    } catch (err) {
      console.error("Generate rule error:", err);
    } finally {
      setIsGeneratingRule(false);
    }
  };

  const handleAddRule = () => {
    if (!newRuleText.trim()) return;
    onUpdateWorldDesignRules([...worldDesignRules, newRuleText.trim()]);
    setNewRuleText('');
  };

  const handleRemoveRule = (index: number) => {
    onUpdateWorldDesignRules(worldDesignRules.filter((_, i) => i !== index));
  };

  const handleCreateElement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!elName.trim() || !elDescription.trim()) return;
    
    onAddWorldElement({
      id: `custom_el_${Date.now()}`,
      type: elType,
      name: elName.trim(),
      description: elDescription.trim(),
      licensing: elLicensing.trim() || 'Permissive CC-BY-Dungeon'
    });

    setElName('');
    setElDescription('');
  };

  const handleAddField = (field: 'worldBible' | 'toneAndTheme' | 'artStyle' | 'gameRules', val: string) => {
    onSettingsChange({ [field]: val });
  };

  const handleAddInventory = (playerName: Player) => {
    const item = newInventoryItems[playerName]?.trim();
    if (!item) return;

    const playerState = players.find(p => p.name === playerName);
    if (playerState) {
      const updatedInv = [...playerState.inventory, item];
      onPlayerStateChange(playerName, undefined, updatedInv);
    }
    setNewInventoryItems(prev => ({ ...prev, [playerName]: '' }));
  };

  const handleRemoveInventory = (playerName: Player, indexToRemove: number) => {
    const playerState = players.find(p => p.name === playerName);
    if (playerState) {
      const updatedInv = playerState.inventory.filter((_, idx) => idx !== indexToRemove);
      onPlayerStateChange(playerName, undefined, updatedInv);
    }
  };

  const handleNotesChange = (playerName: Player, notes: string) => {
    onPlayerStateChange(playerName, notes);
  };

  const adjustHp = (playerName: Player, delta: number) => {
    const p = players.find(x => x.name === playerName);
    if (p) {
      const nextHp = Math.min(p.hp.max, Math.max(0, p.hp.current + delta));
      onPlayerStateChange(playerName, undefined, undefined, undefined, { current: nextHp, max: p.hp.max });
    }
  };

  const handleAddPlayerSubmit = (e: React.FormEvent) => {
     // Deprecated.
  };

  return (
    <aside className="w-80 flex flex-col h-full bg-gray-900/80 border-r border-gray-800 p-4 overflow-y-auto select-none gap-2 flex-shrink-0 custom-scrollbar">
      {/* Title Header */}
      <div className="flex items-center gap-3 mb-5 px-1 py-2 border-b border-gray-800/60 pb-4">
        <div className="p-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-500 shadow-inner">
          <Flame className="w-6 h-6 animate-pulse text-amber-500" />
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white leading-tight font-serif">Chronicles GM Studio</h2>
          <span className="text-xs text-gray-400 font-sans tracking-wide">Flesh out your universe</span>
        </div>
      </div>

      {/* Campaign Chronicles Multi-Player Hub & PWA Storage Slots */}
      <CollapsibleSection title="Campaign Lobby & PWA File Slots" icon={<Radio className="w-4 h-4 text-amber-500 animate-pulse" />} initialOpen={true}>
        <CampaignManager 
          gameState={gameState} 
          onSetRoomInfo={onSetRoomInfo} 
          onLoadCampaign={onLoadCampaign}
          localIdentity={localIdentity}
          onSetLocalIdentity={onSetLocalIdentity}
        />
      </CollapsibleSection>

      {/* 1. Dynamic Adventurers & Character Sheets */}
      <CollapsibleSection title="Adventurers" icon={<Users className="w-4 h-4" />} initialOpen={true}>
        <div className="flex flex-col gap-5">
          {players.map((p) => {
            const isCurrent = p.name === currentPlayer;
            
            return (
              <div 
                key={p.name} 
                className={`p-3.5 rounded-xl border transition-all duration-200 relative ${
                  isCurrent 
                    ? 'bg-amber-950/20 border-amber-500/60 shadow-[0_0_12px_rgba(245,158,11,0.15)] scale-[1.01]' 
                    : 'bg-gray-900/40 border-gray-800/80 hover:border-gray-700/60'
                }`}
              >
                {/* Active Player Glow Banner */}
                {isCurrent && (
                  <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-amber-500 text-gray-950 rounded-full flex items-center gap-1 shadow cursor-pointer select-none">
                    <Sparkles className="w-3 h-3 fill-current animate-pulse text-gray-950" /> Active Turn
                  </span>
                )}

                {/* Header (Player Name + Delete) */}
                <div className="flex items-center justify-between mb-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onSetCurrentPlayer(p.name)}
                    className="flex items-center gap-2 hover:opacity-90 outline-none text-left cursor-pointer"
                    title="Switch primary storyteller focus to this character"
                  >
                    <span className={`w-3 h-3 rounded-full ${isCurrent ? 'bg-amber-500 animate-ping' : 'bg-gray-600'} shadow`} />
                    {p.avatarUrl && (
                      <img src={p.avatarUrl} alt={p.name} className="w-6 h-6 rounded-full border border-gray-700 object-cover" />
                    )}
                    <h3 className="font-bold text-gray-100 text-base font-serif">{p.name}</h3>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-950/80 border border-gray-800 font-mono font-medium text-gray-400">
                      {(!gameState.isGuest || localIdentity === p.name) ? (p.class || 'Hero') : '???'}
                    </span>
                    {players.length > 1 && (!gameState.isGuest || localIdentity === p.name) && (
                      <button
                        onClick={() => onRemovePlayer(p.name)}
                        className="text-gray-500 hover:text-red-400 p-0.5 rounded transition-colors"
                        title="Remove Adventurer from timeline"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {(!gameState.isGuest || localIdentity === p.name) ? (
                  <>
                    {/* AI Companion Autopilot Toggle */}
                    <div className="flex items-center justify-between mb-3 bg-gray-950/40 p-2 rounded-lg border border-gray-900/60 shadow-inner">
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-sans">
                        <Bot className={`w-3.5 h-3.5 ${p.isAiCompanion ? 'text-amber-500' : 'text-gray-600'}`} />
                        <span>Autopilot (AI Player)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onPlayerStateChange(p.name, undefined, undefined, undefined, undefined, undefined, !p.isAiCompanion)}
                        className={`text-[9px] font-bold px-2 py-0.5 rounded border transition-all cursor-pointer ${
                          p.isAiCompanion 
                            ? 'bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/20 shadow-[0_0_6px_rgba(245,158,11,0.1)]' 
                            : 'bg-gray-900 text-gray-500 border-gray-850 hover:bg-gray-800 hover:text-gray-400'
                        }`}
                        title={p.isAiCompanion ? "Autopilot fully active. Player will automatically respond during their turn." : "Human roleplay mode active. You type this character's responses."}
                      >
                        {p.isAiCompanion ? 'AUTOMATED' : 'MANUAL'}
                      </button>
                    </div>

                    {/* HP Tracker Bar */}
                    <div className="mb-3 bg-gray-950/60 border border-gray-900 rounded-lg p-2 flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-1.5 text-xs">
                        <Heart className="w-3.5 h-3.5 text-red-500 fill-current" />
                        <span className="font-bold text-gray-200">HP:</span>
                        <span className="font-mono text-gray-300">{p.hp?.current ?? p.hp?.max ?? 15}/{p.hp?.max ?? 15}</span>
                      </div>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => adjustHp(p.name, -1)}
                          className="w-5 h-5 rounded bg-red-950/30 hover:bg-red-950/50 text-red-400 border border-red-900/30 flex items-center justify-center font-bold text-xs select-none cursor-pointer"
                        >
                          -
                        </button>
                        <button 
                          onClick={() => adjustHp(p.name, 1)}
                          className="w-5 h-5 rounded bg-emerald-950/30 hover:bg-emerald-950/50 text-emerald-400 border border-emerald-900/30 flex items-center justify-center font-bold text-xs select-none cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Stat grid */}
                    <div className="grid grid-cols-4 gap-1.5 mb-3.5 bg-gray-950/30 p-1.5 rounded-lg border border-gray-900">
                      <div className="text-center">
                        <span className="text-[9px] text-gray-500 block uppercase font-bold">Str</span>
                        <span className="text-xs font-mono font-bold text-gray-200">{p.attributes?.strength ?? 10}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] text-gray-500 block uppercase font-bold">Dex</span>
                        <span className="text-xs font-mono font-bold text-gray-200">{p.attributes?.dexterity ?? 10}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] text-gray-500 block uppercase font-bold">Int</span>
                        <span className="text-xs font-mono font-bold text-gray-200">{p.attributes?.intelligence ?? 10}</span>
                      </div>
                      <div className="text-center">
                        <span className="text-[9px] text-gray-500 block uppercase font-bold">Cha</span>
                        <span className="text-xs font-mono font-bold text-gray-200">{p.attributes?.charisma ?? 10}</span>
                      </div>
                    </div>
                    {/* Inventory Manager */}
                    <div className="mb-4">
                      <h4 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1 font-sans">
                        <Award className="w-3.5 h-3.5 text-amber-500" /> Gear & Inventory
                      </h4>
                      
                      {/* Inventory Tags */}
                      <div className="flex flex-wrap gap-1 mb-2">
                        {p.inventory.length > 0 ? (
                          p.inventory.map((item, idx) => (
                            <span 
                              key={idx} 
                              className="inline-flex items-center gap-1.5 pl-2 pr-1 py-0.5 text-xs bg-gray-800 text-gray-200 rounded-md border border-gray-700/60 transition-all hover:bg-gray-750"
                            >
                              <span className="max-w-[120px] truncate">{item}</span>
                              <button 
                                type="button"
                                onClick={() => handleRemoveInventory(p.name, idx)}
                                className="text-gray-500 hover:text-red-400 p-0.5 rounded cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            </span>
                          ))
                        ) : (
                          <em className="text-xs text-gray-500 font-sans italic block">Empty pack</em>
                        )}
                      </div>

                      {/* Add Inventory Item Box */}
                      <div className="flex gap-1.5">
                        <input 
                          type="text"
                          value={newInventoryItems[p.name] ?? ''}
                          onChange={(e) => setNewInventoryItems(prev => ({ ...prev, [p.name]: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && handleAddInventory(p.name)}
                          placeholder="Add gear or artifact..."
                          className="flex-grow bg-gray-950 border border-gray-800 text-[11px] text-gray-200 rounded-lg px-2 py-1 focus:outline-none focus:border-amber-500/60"
                        />
                        <button 
                          onClick={() => handleAddInventory(p.name)}
                          className="p-1 border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 rounded-lg cursor-pointer transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Character Notes */}
                    <div>
                      <h4 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Feather className="w-3.5 h-3.5 text-amber-500" /> Backstory & Notes
                      </h4>
                      <textarea 
                        value={p.notes}
                        onChange={(e) => handleNotesChange(p.name, e.target.value)}
                        rows={1}
                        placeholder="Secrets or ambitions..."
                        className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-1.5 resize-none focus:outline-none focus:border-amber-500/60 leading-relaxed font-sans"
                      />
                    </div>
                  </>
                ) : (
                  <div className="text-[10px] text-gray-500 italic mt-2 p-2 bg-gray-950 rounded border border-gray-900 text-center shadow-inner">
                    <div className="flex justify-center mb-1">
                      <Lock className="w-3 h-3 text-gray-600" />
                    </div>
                    Class, stats, inventory & private notes are sealed.
                  </div>
                )}
              </div>
            );
          })}

          {/* Add Character button builder */}
          <button
            onClick={() => setShowForge(true)}
            className="mt-1 w-full py-2 bg-gray-950 hover:bg-gray-900 border border-dashed border-gray-800 hover:border-gray-700 text-amber-500 hover:text-amber-400 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer transition-all"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Character Forge</span>
          </button>

        </div>
      </CollapsibleSection>

      {/* 2. Storyline Generator Preset Selector section */}
      <CollapsibleSection title="Storyline Presets" icon={<Compass className="w-4 h-4 text-emerald-400" />} initialOpen={true}>
        <div className="flex flex-col gap-3">
          <p className="text-gray-400 text-xs font-sans leading-relaxed">
            Re-architect your gameplay engine and visual aesthetics. Selecting a template initializes the GM with setting bibles and matching default heroes.
          </p>
          <div className="grid grid-cols-1 gap-2.5">
            {PATH_PRESETS.map((pst) => (
              <button
                key={pst.id}
                onClick={() => {
                  if (confirm(`Are you sure you want to reset the universe and launch the "${pst.name}" narrative framework?`)) {
                    onResetStory(
                      pst.worldBible,
                      pst.toneAndTheme,
                      pst.artStyle,
                      pst.gameRules,
                      pst.initialMessage,
                      pst.startingScene,
                      pst.players,
                      pst.worldElements,
                      pst.worldDesignRules
                    );
                  }
                }}
                className="w-full text-left p-2.5 rounded-xl border border-gray-800 bg-gray-950/60 hover:bg-gray-955 hover:border-amber-500/30 transition-all flex gap-3 h-auto items-start cursor-pointer group"
                title={`Launch the ${pst.genre} simulation`}
              >
                <div className="text-2xl p-1 bg-gray-900 rounded-lg group-hover:scale-110 transition-transform">
                  {pst.icon}
                </div>
                <div className="flex-1 min-w-0 font-sans">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-200 text-xs group-hover:text-amber-500 transition-colors">
                      {pst.name}
                    </span>
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest leading-none">
                      {pst.genre}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-gray-400 mt-1 leading-normal line-clamp-2">
                    {pst.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </CollapsibleSection>

      {/* 2.5. OpenDesign World Forge Collapsible Section */}
      <CollapsibleSection title="OpenDesign World Forge" icon={<Globe className="w-4 h-4 text-amber-500" />} initialOpen={true}>
        <div className="flex flex-col gap-5 text-xs font-sans">
          
          <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl leading-relaxed text-gray-300">
            <span className="font-bold text-amber-400 block mb-1">Permissive Creative Registry</span>
            Collaboratively architect setting elements. The GM dynamically cross-references these bibles to deepen descriptions and anchor decisions.
          </div>

          {/* Core Design Rules System */}
          <div className="border-t border-gray-900 pt-3.5">
            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2 flex items-center justify-between">
              <span>Core World Design Rules</span>
              <span className="text-[9px] text-gray-505 lowercase tracking-normal">Cooperative constraints</span>
            </h4>

            {worldDesignRules.length > 0 ? (
              <div className="flex flex-col gap-2 mb-3 max-h-40 overflow-y-auto custom-scrollbar">
                {worldDesignRules.map((rule, idx) => (
                  <div key={idx} className="flex gap-2.5 items-start p-2 bg-gray-950/60 border border-gray-900 rounded-lg group hover:border-gray-850 transition-colors">
                    <span className="text-amber-500/80 font-mono text-[10px] font-bold mt-0.5">{idx + 1}.</span>
                    <p className="flex-1 text-[11px] text-gray-300 leading-normal">{rule}</p>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(idx)}
                      className="text-gray-500 hover:text-red-400 p-0.5 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                      title="Retract Rule from canon"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-gray-505 italic mb-3">No design laws established. The world is boundless.</p>
            )}

            {/* Add Design Rule Action Bar */}
            <div className="flex flex-col gap-2 p-2 bg-gray-950 border border-gray-900 rounded-xl">
              <textarea
                value={newRuleText}
                onChange={(e) => setNewRuleText(e.target.value)}
                placeholder="Draft a design law (e.g., Law of Iron Magic)..."
                rows={2}
                className="w-full bg-transparent border-0 resize-none text-[11px] text-gray-300 focus:outline-none focus:ring-0 leading-normal"
              />
              <div className="flex justify-between items-center pt-1 border-t border-gray-900">
                <button
                  type="button"
                  onClick={generateDesignRule}
                  disabled={isGeneratingRule}
                  className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 rounded border border-amber-500/20 text-[10px] flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3 text-amber-500" />
                  {isGeneratingRule ? 'Drafting...' : 'AI Suggest Rule'}
                </button>
                <button
                  type="button"
                  onClick={handleAddRule}
                  disabled={!newRuleText.trim()}
                  className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-gray-950 rounded font-bold text-[10px] cursor-pointer disabled:opacity-40 transition-opacity"
                >
                  Ratify Law
                </button>
              </div>
            </div>
          </div>

          {/* Lore Elements Registry */}
          <div className="border-t border-gray-900 pt-3.5">
            <h4 className="text-[11px] font-bold text-gray-400 uppercase tracking-widest mb-2.5 flex items-center justify-between">
              <span>Cooperative Lore Registry</span>
              <span className="text-[10px] font-mono text-gray-500 font-normal">{worldElements.length} registered</span>
            </h4>

            {worldElements.length > 0 ? (
              <div className="flex flex-col gap-3 mb-4 max-h-[320px] overflow-y-auto pr-1.5 custom-scrollbar">
                {worldElements.map((el) => {
                  let accentClass = 'border-l-2 border-l-violet-500';
                  let badgeBg = 'bg-violet-950/40 text-violet-400 border-violet-900/40';
                  if (el.type === 'Location') {
                    accentClass = 'border-l-2 border-l-emerald-500';
                    badgeBg = 'bg-emerald-950/40 text-emerald-400 border-emerald-900/40';
                  } else if (el.type === 'Relic') {
                    accentClass = 'border-l-2 border-l-amber-500';
                    badgeBg = 'bg-amber-950/40 text-amber-400 border-amber-900/40';
                  } else if (el.type === 'Secret') {
                    accentClass = 'border-l-2 border-l-rose-500';
                    badgeBg = 'bg-rose-950/40 text-rose-400 border-rose-900/40';
                  } else if (el.type === 'Lore') {
                    accentClass = 'border-l-2 border-l-cyan-500';
                    badgeBg = 'bg-cyan-950/40 text-cyan-400 border-cyan-900/40';
                  }

                  const isCurrentlyDeepening = el.id === deepeningElementId;

                  return (
                    <div key={el.id} className={`p-3 bg-gray-950/40 border border-gray-900 rounded-xl flex flex-col gap-2 transition-all hover:bg-gray-950 ${accentClass}`}>
                      
                      <div className="flex justify-between items-start">
                        <div className="min-w-0">
                          <h5 className="font-bold text-gray-100 text-xs truncate leading-normal">{el.name}</h5>
                          <div className="flex flex-wrap gap-1 mt-1">
                            <span className={`px-1 text-[9px] font-semibold uppercase tracking-wider rounded border ${badgeBg}`}>
                              {el.type}
                            </span>
                            <span className="bg-gray-900 text-gray-400 border border-gray-850 px-1 text-[9px] font-mono rounded">
                              {el.licensing || 'Shared Domain'}
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveWorldElement(el.id)}
                          className="text-gray-500 hover:text-red-400 p-1 rounded transition-colors cursor-pointer"
                          title="Purge lore element"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-[11px] text-gray-300 leading-relaxed font-sans font-normal border-t border-gray-900/40 pt-1.5 whitespace-pre-wrap text-left">
                        {el.description}
                      </div>

                      {/* Deepen with AI Button */}
                      <button
                        type="button"
                        onClick={() => handleDeepenElement(el)}
                        disabled={isCurrentlyDeepening}
                        className={`w-full py-1.5 px-2 mt-0.5 rounded-lg border text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all text-left ${
                          el.isAIExpanded 
                            ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/25' 
                            : 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border-amber-500/25'
                        }`}
                      >
                        <Sparkles className={`w-3.5 h-3.5 ${isCurrentlyDeepening ? 'animate-spin' : ''}`} />
                        <span>
                          {isCurrentlyDeepening 
                            ? 'Fusing Lore with Chronology...' 
                            : el.isAIExpanded 
                              ? 'Fully Deepened Lore (Re-furbish AI)' 
                              : 'Deepen and Add to Story with AI'}
                        </span>
                      </button>

                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-gray-500 italic mb-4">Registry is empty. Forge assets collaboratively below.</p>
            )}

            {/* Lore asset Forge form */}
            <form onSubmit={handleCreateElement} className="p-3 bg-gray-950 border border-gray-850 rounded-xl flex flex-col gap-3">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block border-b border-gray-900 pb-1.5">
                Lore Builder Guild
              </span>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Concept Name</label>
                <input
                  type="text"
                  value={elName}
                  required
                  onChange={(e) => setElName(e.target.value)}
                  placeholder="e.g., Obelisk of Whispers"
                  className="w-full bg-gray-900 border border-gray-805 text-[11px] text-gray-200 rounded px-2 py-1 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Asset Class</label>
                  <select
                    value={elType}
                    onChange={(e) => setElType(e.target.value as any)}
                    className="w-full bg-gray-900 border border-gray-805 text-[11px] text-gray-200 rounded px-2 py-1 focus:outline-none cursor-pointer"
                  >
                    <option value="Faction">Faction</option>
                    <option value="Location">Location</option>
                    <option value="Relic">Relic</option>
                    <option value="Secret">Secret</option>
                    <option value="Lore">Lore</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Licensing Tag</label>
                  <input
                    type="text"
                    value={elLicensing}
                    onChange={(e) => setElLicensing(e.target.value)}
                    placeholder="e.g., CC0-Lore"
                    className="w-full bg-gray-900 border border-gray-805 text-[11px] text-gray-200 rounded px-2 py-1 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Concept Abstract Lore Description</label>
                <textarea
                  value={elDescription}
                  required
                  onChange={(e) => setElDescription(e.target.value)}
                  placeholder="An obsidian structure that acts as an antenna for lost souls..."
                  rows={2}
                  className="w-full bg-gray-900 border border-gray-805 text-[11px] text-gray-200 rounded px-2 py-1 resize-none focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-1.5 bg-amber-500 hover:bg-amber-400 text-gray-950 font-bold text-xs rounded-lg transition-colors cursor-pointer"
              >
                Inscribe into World Codex
              </button>
            </form>
          </div>

        </div>
      </CollapsibleSection>

      {/* 3. Setting and Lore Bible Section */}
      <CollapsibleSection title="Creative Controls" icon={<Shield className="w-4 h-4" />} initialOpen={false}>
        <div className="flex flex-col gap-4">
          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5 flex items-center gap-1">
              <BookOpen className="w-3.5 h-3.5 text-amber-500" /> Narrative Chronology (World Bible)
            </label>
            <textarea 
              value={worldBible}
              onChange={(e) => handleAddField('worldBible', e.target.value)}
              rows={5}
              className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-2 focus:outline-none focus:border-amber-500/60 font-sans leading-relaxed"
              placeholder="System prompt instructions for the storytelling assistant..."
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">
              Tone & Atmosphere
            </label>
            <textarea 
              value={toneAndTheme}
              onChange={(e) => handleAddField('toneAndTheme', e.target.value)}
              rows={3}
              className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-2 focus:outline-none focus:border-amber-500/60 font-sans"
              placeholder="Heroic fantasy with epic undertones..."
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">
              Visual Illustration Art Style
            </label>
            <input 
              type="text"
              value={artStyle}
              onChange={(e) => handleAddField('artStyle', e.target.value)}
              className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-2 focus:outline-none focus:border-amber-500/60 font-sans"
              placeholder="Fantasy concept art, detailed oil paintings..."
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wide block mb-1.5">
              Rules & Mechanics
            </label>
            <textarea 
              value={gameRules}
              onChange={(e) => handleAddField('gameRules', e.target.value)}
              rows={3}
              className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-2 focus:outline-none focus:border-amber-500/60 font-sans"
              placeholder="Actions solved with d20 rolls..."
            />
          </div>
        </div>
      </CollapsibleSection>

      {/* 4. Narrative Voice Selection Section */}
      <CollapsibleSection title="Acoustic Voice (TTS)" icon={<Volume2 className="w-4 h-4" />} initialOpen={false}>
        <div className="flex flex-col gap-3">
          <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wide block mb-0.5">
            Narrative Speaker Voice
          </label>
          {voices.length > 0 ? (
            <select 
              value={selectedVoice?.voiceURI ?? ''}
              onChange={(e) => onVoiceChange(e.target.value)}
              className="w-full bg-gray-950 border border-gray-800 text-xs text-gray-300 rounded-lg p-2 focus:outline-none focus:border-amber-500/60 cursor-pointer font-sans"
            >
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-gray-500 italic leading-relaxed font-sans">
              No local TTS voices detected. Standard system speech synthesizer will serve as storyteller.
            </p>
          )}
          <span className="text-[10px] text-amber-500/80 leading-normal block italic mt-1 font-sans">
            Note: Toggle the voice icon in header banner to mute/play speech dynamically.
          </span>
        </div>
      </CollapsibleSection>

      {/* 5. Tabletop CLI / AI Client Integration Section */}
      <CollapsibleSection title="Developer CLI & AI Client" icon={<Terminal className="w-4 h-4" />} initialOpen={false}>
        <div className="flex flex-col gap-3 font-sans text-xs">
          <p className="text-gray-400 font-medium leading-relaxed">
            Connect local script triggers, console debuggers, Matrix/Discord bots, or secondary AI players to interact with the game in real time.
          </p>

          <div className="border border-gray-800 bg-gray-950 rounded-lg p-2.5">
            <div className="flex justify-between items-center mb-1.5 pb-1 border-b border-gray-900">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest flex items-center gap-1">
                <Code className="w-3.5 h-3.5 text-amber-500" /> Active Endpoint Base
              </span>
              <button 
                onClick={() => {
                  if (typeof window !== 'undefined') {
                    window.open(`${window.location.origin}/api/cli/state`, '_blank');
                  }
                }}
                className="text-[10px] text-amber-500 hover:text-amber-400 font-semibold cursor-pointer underline flex items-center gap-0.5"
                title="View current live state JSON parsed from the React engine"
              >
                Inspect State JSON
              </button>
            </div>
            <code className="text-[11px] font-mono select-all text-gray-300 break-all bg-gray-900/60 px-1.5 py-1 rounded block border border-gray-850">
              {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}
            </code>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">1. Query State (GET)</span>
            <div className="bg-gray-950 rounded-lg p-2 font-mono text-[10px] text-gray-400 leading-normal relative border border-gray-900 select-all overflow-x-auto">
              curl -s {typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/cli/state | jq
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">2. Send Character Action (POST)</span>
            <div className="bg-gray-950 rounded-lg p-2 font-mono text-[10px] text-gray-400 leading-normal relative border border-gray-900 select-all overflow-x-auto block whitespace-pre">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/cli/action \
  -H "Content-Type: application/json" \
  -d '{"author": "Dan", "text": "I check the dusty alcove for traps"}'`}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wide">3. Trigger Dice Rolls (POST)</span>
            <div className="bg-gray-950 rounded-lg p-2 font-mono text-[10px] text-gray-400 leading-normal relative border border-gray-900 select-all overflow-x-auto block whitespace-pre">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'}/api/cli/action \
  -H "Content-Type: application/json" \
  -d '{"author": "Jess", "text": "Wants to pick the copper lock", "actionType": "DICE_ROLL", "notation": "1d20+3"}'`}
            </div>
          </div>

          <div className="mt-1 p-2 bg-emerald-950/10 border border-emerald-900/30 text-emerald-400 rounded-lg text-[10px] leading-relaxed font-sans">
            💡 <strong>API Polling Queue:</strong> Staged commands are automatically retrieved from the server queue and injected into the narrative stream.
          </div>
        </div>
      </CollapsibleSection>

      <style>{`
        @keyframes fadeInSlide {
          from { opacity: 0; transform: translateY(-4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in-slide {
          animation: fadeInSlide 0.2s ease-out forwards;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(17, 24, 39, 0.2);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(75, 85, 99, 0.4);
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(107, 114, 128, 0.6);
        }
      `}</style>
      {/* End of content */}
      {showForge && (
        <CharacterCreatorModal 
          onClose={() => setShowForge(false)}
          onAddPlayer={onAddPlayer}
          artStyle={artStyle}
        />
      )}
    </aside>
  );
};
