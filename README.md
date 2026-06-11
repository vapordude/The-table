# AI Tabletop RPG Game Master & Creative Forge

Welcome to the **AI Tabletop RPG Game Master**, an immersive, multi-agent cooperative roleplaying engine. It transforms single-player gaming into a vibrant, collaborative party experience by blending a sophisticated **AI Game Master** (powered by Gemini) with autonomous **AI Player Companions (Autopilot Bots)** and a flexible world-building suite called the **OpenDesign World Forge**.

With this system, you can sit down alone or with a friend, spin up **intelligent, self-playing AI party members**, and embark on deeply atmospheric campaigns governed by custom mechanics.

---

## 🎲 Immersive Multi-Agent Play Style (1 Human, 2 AIs, 1 GM)

This application is designed specifically to solve the "lonely tabletop" problem. It natively supports a **4-entity system**:

1. **You (The Human Player)**: Directs your character, issues commands, types custom dialogue, and makes manual dice rolls.
2. **AI Player Companion 1 (Autonomous)**: Actively reacts in the first-person ("I") to the GM's narration, coordinates with you, and automatically executes actions/skills.
3. **AI Player Companion 2 (Autonomous)**: Offers a second unique personality (e.g., an intellectual mage to contrast a sneaky rogue) to debate plans, support in combat, and enrich party banter.
4. **The AI Game Master (The Director)**: Orchestrates the scene, rolls opposing checks, adjudicates actions, and summons stunning visual representations of the journey.

---

## 🛠️ Key Architectural Features

### 1. AI Companion Autopilot System
Under the hood, player sheets carry an `isAiCompanion` flag. Turning on Autopilot grants characters independent agency:
- **Heuristic Context Injection**: For every companion turn, their entire **Character Sheet** (Stats/Attributes, remaining HP, full Inventory, and Backstory Notes) is contextualized into their cognitive prompt.
- **Automated Actions & Dice Rolls**: Companions don't just chat. They analyze the scenario, choose actions fitting their archetype (e.g., trying to pick a lock or cast a spell), and outputs direct dice rolling signals (e.g., `[ACTION:DICE_ROLL|1d20+3]`). The frontend automatically parses these cues and fires real-time digital rolls on their behalf!
- **Cooperative Synergy**: AI players actively read previous message logs to coordinate strategies, reference your decisions, and support your actions.

### 2. OpenDesign World Forge
A powerful canvas for world building, allowing users to pre-define rules or design them collaboratively on the fly:
- **Core World Design Rules**: Set immutable gameplay constraints (e.g., *Rule of Sulphur Toll: Characters take 1 passive heat damage for every deeper tier descended unless shielded*).
- **Collective Lore Registry**: Register in-game entities across 5 distinct classes: **Factions**, **Locations**, **Relics**, **Secrets**, and **Lore**. Each entry includes Licensing tags for open-license community assets.
- **AI-Powered Lore Deepening**: Clicking "Deepen Lore" sends the registered item to the AI model, expanding brief prompts into detailed historical documents that the GM uses to enrich subsequent descriptions.

### 3. Responsive Scene Drawing & Illustration
- Uses generative capabilities to illustrate crucial plot moments and environments as they happen.
- Each scene represents a persistent, atmospheric stage background, reinforcing immersion.

### 4. High-Fidelity Narration (TTS Integration)
- Connects directly to localized text-to-speech synthesizers.
- GM and Companion replies are spoken aloud in selectable, expressive voices, creating an interactive audio-drama feeling.

---

## 🚀 How to Run a 3-Player + GM Immersive Campaign

To begin a campaign with **1 Human Player** and **2 AI Player Companions**:

### Step 1: Inscribe and Setup Your Characters
1. Open the **Side Panel** and select one of the four premium campaign presets (e.g., *Mount Grimspire*, *The Starfarer Hull*, *Cthulhu Beacon*, or *Neon Grid Heist*).
2. Click **Reset Campaign** to initialize the settings.
3. Under the **Player Party Settings**, you will see your active party roster. Ensure your character is set to `MANUAL` (Human Roleplay Mode) and the other two party members are toggled to `AUTOMATED` (Autonomous Autopilot).
4. Feel free to edit their attributes, max HP, inventories, and custom backstory guidelines. These notes directly shape how the AIs act!

### Step 2: The Gameplay Cycle
1. **The Game Master Introduces the Scene**: The GM generates an opening layout, introduces the conflict, and establishes the environment.
2. **First Player's Turn**: If it is an AI Companion's turn, the app displays a beautiful amber status card stating *“Companion: [Name] is deciding dynamic action...”*. Within 1.8 seconds, the companion will formulate and post their reaction, potentially rolling a d20 to handle a challenge.
3. **Your Turn**: When the rotation lands on you, describe your action, click to roll dice, or write direct speech.
4. **Narrative Fusion**: Once the party's rounds are complete, the Game Master aggregates the cumulative actions, calculates consequences, rolls threats, and progresses the narrative state.

---

## 🔮 Opportunities for Future Upgrades

To make campaigns even more immersive, consider implementing the following opportunities:

1. **Integrated Audio Ambient Synthesizer**: Add a looping background synthesizer that matches the current campaign preset (e.g., dripping cave eery reverb for *Mount Grimspire*, white noise and hums for *Starfarer*, or rain and synthwave chords for the *Neon Grid*).
2. **Procedural Attribute Checks (GM-driven)**: Empower the GM API to issue strict, automated "attribute difficulty target" checks (e.g., *"GM demands a Dexterity save (DC 14)"*) that freeze the input bar until the targeted player clicks to roll or accepts an automated autopilot roll.
3. **Shared Lobby Webhooks**: Integrate Matrix, Discord, or simple WebSocket servers to let a second human player join the session remotely, with AI companions filling the remaining party slots.
4. **Visual Battlemap Engine**: Add a lightweight grid layout underneath the scene illustration where tokens representing you, your companion bots, and hostile enemies can be dragged and oriented.
