import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Lazy-initialized Gemini client with requested telemetry User-Agent
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not configured in Server Secrets. Please configure it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON bodies
  app.use(express.json());

  // API endpoints
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // PWA manifest endpoint
  app.get("/manifest.json", (req, res) => {
    res.json({
      name: "Chronicles: AI Tabletop RPG",
      short_name: "Chronicles",
      description: "DOPE AI Tabletop RPG with local multiplayer and offline capabilities",
      start_url: "/",
      display: "standalone",
      background_color: "#111827",
      theme_color: "#f59e0b",
      icons: [
        {
          src: "https://img.icons8.com/isometric/512/dungeons-and-dragons.png",
          sizes: "512x512",
          type: "image/png"
        },
        {
          src: "https://img.icons8.com/isometric/256/dungeons-and-dragons.png",
          sizes: "256x256",
          type: "image/png"
        }
      ]
    });
  });

  // PWA Service Worker endpoint
  app.get("/sw.js", (req, res) => {
    res.setHeader("Content-Type", "application/javascript");
    res.send(`
      const CACHE_NAME = 'chronicles-pwa-v1';
      const ASSETS = [
        '/',
        '/index.html',
        '/index.css',
        '/index.tsx'
      ];

      self.addEventListener('install', (e) => {
        e.waitUntil(
          caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS).catch(() => {});
          })
        );
      });

      self.addEventListener('fetch', (e) => {
        if (e.request.url.includes('/api/')) {
          return; // Do not cache API requests
        }
        e.respondWith(
          fetch(e.request).catch(() => {
            return caches.match(e.request);
          })
        );
      });
    `);
  });

  // Multi-player Room Synchronization
  interface Room {
    id: string;
    state: any;
    pendingActions: any[];
    lastHostSync: number;
    connections: number;
  }
  const activeRooms: Record<string, Room> = {};

  // Initialize/Join Room
  app.post("/api/room/:id/init", (req, res) => {
    try {
      const { id } = req.params;
      const rId = id.trim().toUpperCase();
      if (!activeRooms[rId]) {
        activeRooms[rId] = {
          id: rId,
          state: null,
          pendingActions: [],
          lastHostSync: Date.now(),
          connections: 1
        };
      } else {
        activeRooms[rId].connections += 1;
      }
      res.json({ roomId: rId, connections: activeRooms[rId].connections, success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Host Sync - push full state, pull guest actions
  app.post("/api/room/:id/host-sync", (req, res) => {
    try {
      const { id } = req.params;
      const rId = id.trim().toUpperCase();
      const { gameState } = req.body;
      
      if (!activeRooms[rId]) {
        activeRooms[rId] = {
          id: rId,
          state: gameState,
          pendingActions: [],
          lastHostSync: Date.now(),
          connections: 1
        };
      } else {
        activeRooms[rId].state = gameState;
        activeRooms[rId].lastHostSync = Date.now();
      }
      
      // Send pending actions and flush queue
      const actions = [...activeRooms[rId].pendingActions];
      activeRooms[rId].pendingActions = [];
      
      res.json({ success: true, pendingActions: actions });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Guest PlayerAction submissions
  app.post("/api/room/:id/player-action", (req, res) => {
    try {
      const { id } = req.params;
      const rId = id.trim().toUpperCase();
      const { action } = req.body;
      
      if (!activeRooms[rId]) {
        return res.status(404).json({ error: "Campaign Room not found." });
      }
      
      activeRooms[rId].pendingActions.push(action);
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Guest Poll - get current room state
  app.get("/api/room/:id/player-state", (req, res) => {
    try {
      const { id } = req.params;
      const rId = id.trim().toUpperCase();
      if (!activeRooms[rId]) {
        return res.status(404).json({ error: "Campaign Room not found." });
      }
      res.json({ 
        state: activeRooms[rId].state, 
        lastHostSync: activeRooms[rId].lastHostSync 
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Global game state mirror for CLI / external player query
  let currentLiveState: any = null;
  let pendingCliActions: any[] = [];

  // Synchronize state from user's live browser visual interface
  app.post("/api/state/sync", (req, res) => {
    try {
      const { gameState } = req.body;
      if (gameState) {
        currentLiveState = gameState;
      }
      res.json({ status: "synchronized" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Fetch pending CLI actions for UI to ingest
  app.get("/api/state/pending-actions", (req, res) => {
    try {
      const actions = [...pendingCliActions];
      pendingCliActions = []; // Flush queue
      res.json({ actions });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // CLI Endpoint: GET current tabletop game state
  app.get("/api/cli/state", (req, res) => {
    if (!currentLiveState) {
      return res.status(404).json({
        error: "Tabletop session is active but no state has been synchronized yet. Open the game in your browser to initialize the engine.",
        instructions: "The web client synchronizes real-time coordinates, adventurer assets, and lore history continuously."
      });
    }
    res.json({
      timestamp: new Date().toISOString(),
      activePlayerTurn: currentLiveState.currentPlayer,
      status: currentLiveState.status,
      adventurers: currentLiveState.players,
      creativeControls: {
        worldBible: currentLiveState.worldBible,
        toneAndTheme: currentLiveState.toneAndTheme,
        artStyle: currentLiveState.artStyle,
        gameRules: currentLiveState.gameRules
      },
      currentIllustration: currentLiveState.currentScene,
      recentMessages: currentLiveState.messages.slice(-10).map((msg: any) => ({
        id: msg.id,
        author: msg.author,
        role: msg.role,
        timestamp: msg.timestamp,
        text: msg.content
          .map((c: any) => {
            if (c.type === "TEXT") return c.text;
            if (c.type === "DICE_ROLL") return `[Rolled ${c.notation}: result ${c.result}]`;
            if (c.type === "IMAGE_GENERATION") return `[Visual: "${c.prompt}"]`;
            return "";
          })
          .filter(Boolean)
          .join(" ")
      }))
    });
  });

  // CLI Endpoint: POST action to inject moves or rolling triggers
  app.post("/api/cli/action", (req, res) => {
    try {
      const { author, text, actionType, notation } = req.body;
      if (!author || !text) {
        return res.status(400).json({
          error: "Missing required attributes",
          required: { author: "Who is making the move (e.g., 'Dan' or 'Jess')", text: "Action description" },
          optional: { actionType: "DICE_ROLL or TEXT", notation: "e.g. 1d20+2" }
        });
      }

      // Format action item and push to queue
      const actionItem = {
        id: Date.now().toString(),
        author,
        text,
        type: actionType || "TEXT",
        notation: notation || null
      };

      pendingCliActions.push(actionItem);

      res.json({
        status: "queued",
        message: `Your action was successfully staged into the Chronicles pipeline.`,
        action: actionItem
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Character Derivation from Camera
  app.post("/api/derive-character", async (req, res) => {
    try {
      const { imageBase64 } = req.body;
      const ai = getAiClient();
      
      const prompt = `Analyze this image of a person. Create an RPG character based on their appearance, vibe, and expression.
Return ONLY a raw JSON object with the following schema:
{
  "name": "A fitting fantasy/sci-fi name",
  "class": "A fitting RPG class (e.g., Rogue, Cyber-Mage, Brute)",
  "attributes": {
    "strength": number (1-20),
    "dexterity": number (1-20),
    "intelligence": number (1-20),
    "charisma": number (1-20)
  },
  "notes": "A brief background story or visual description based on the person",
  "portraitPrompt": "A highly detailed, cinematic prompt for image generation describing this person as the generated RPG character."
}`;

      // the imageBase64 has the prefix data:image/png;base64, which we need to strip
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, "");

      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: [
          { role: "user", parts: [
            { text: prompt },
            { inlineData: { data: base64Data, mimeType: "image/jpeg" } }
          ]}
        ],
        config: {
            temperature: 0.7,
            responseMimeType: "application/json"
        }
      });

      const resultText = response.text || "{}";
      const cleanedText = resultText.replace(/```(json)?/g, '').trim();
      res.json(JSON.parse(cleanedText));
    } catch (error: any) {
      console.error("Camera derivation error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Portrait Generation Wrapper
  app.post("/api/generate-portrait", async (req, res) => {
    try {
      const { prompt, artStyle } = req.body;
      const ai = getAiClient();
      
      const fullPrompt = `A professional RPG character portrait avatar. ${prompt}. Style: ${artStyle}. Centered, head and shoulders, cinematic lighting, 4k.`;
      
      const result = await ai.models.generateImages({
          model: 'imagen-3.0-generate-002',
          prompt: fullPrompt,
          config: {
              numberOfImages: 1,
              outputMimeType: 'image/jpeg',
              aspectRatio: '1:1',
          },
      });

      const base64Image = result.generatedImages[0].image.imageBytes;
      const url = `data:image/jpeg;base64,${base64Image}`;

      res.json({ url });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // GM Storyteller Response Endpoint
  app.post("/api/gm-response", async (req, res) => {
    try {
      const { history, gameState } = req.body;
      const ai = getAiClient();

      const playerStateSummary = (gameState.players || []).map((p: any) => {
        const stats = p.attributes 
          ? `STR: ${p.attributes.strength}, DEX: ${p.attributes.dexterity}, INT: ${p.attributes.intelligence}, CHA: ${p.attributes.charisma}`
          : 'None';
        const hpStr = p.hp ? `${p.hp.current}/${p.hp.max}` : 'N/A';
        const manaStr = p.mana ? `, Mana: ${p.mana.current}/${p.mana.max}` : '';
        return `Player: ${p.name} (${p.class || 'Adventurer'})\n` +
               `- HP: ${hpStr}${manaStr}\n` +
               `- Stats: ${stats}\n` +
               `- Inventory: ${p.inventory?.join(', ') || 'None'}\n` +
               `- Notes: ${p.notes || 'None'}`;
      }).join('\n\n');

      const worldElementsSummary = (gameState.worldElements || []).map((el: any) => 
        `[${el.type}] ${el.name}: ${el.description} (Permissive Token: ${el.licensing || 'Shared CC-BY'})`
      ).join('\n');

      const designRulesSummary = (gameState.worldDesignRules || []).map((r: any, idx: number) => 
        `${idx + 1}. ${r}`
      ).join('\n');

      const systemInstruction = `${gameState.worldBible}

COLLABORATIVE REGISTRY OF THE WORLD (OPENDESIGN ASSETS):
${worldElementsSummary || 'None registered yet.'}

CORE RULES FOR WORLD DESIGN:
${designRulesSummary || 'None registered yet.'}

CHARACTER STATE:
${playerStateSummary}

TONE & THEME:
${gameState.toneAndTheme}

ART STYLE:
${gameState.artStyle}

GAME RULES:
${gameState.gameRules}

SPECIAL NARRATOR TOOLS:
To make encounters feel cohesive and dynamic, we utilize procedural checks!
Whenever there is a challenging environment, combat threat, trap, or hazard requiring a character to act under high friction, you are encouraged to DEMAND an active attribute check from the current active player or another party member.
To do this, append exactly this syntax to the very end of your narration:
[ACTION:DEMAND_CHECK|PlayerName|AttributeName|DC]
Where:
- PlayerName is the exact name of the character (e.g. Dan, Jess, Kepler, Eleanor... matching their names in CHARACTER STATE)
- AttributeName is one of: strength, dexterity, intelligence, charisma
- DC is the Difficulty Class to match or exceed, a number between 10 (easy) and 20 (hard).

Example line: "Under the gargoyles' eerie gaze, Dan needs to keep a strong hold on the steel portcullis! [ACTION:DEMAND_CHECK|Dan|strength|14]"
Demand checks only when things get interesting! Do not flood every single response with checks.

ABSOLUTE RESTRICTION:
- NEVER control or decide the actions, thoughts, or speech of human players. 
- You MUST stop your response immediately before a player was about to take their action, let the player narrate their own choices.
- Only describe the environment, the consequences of previous actions, and the reactions of NPCs.
- SECRECY: Never explicitly read out or reveal the hidden Inventory items, backstories, or Notes of a player to the group unless the player mentions them in their own roleplay.`;
      
      const formattedHistory = (history || [])
        .filter((msg: any) => msg.role !== 'SYSTEM')
        .map((msg: any) => {
          const author = msg.author === 'GM' ? 'model' as const : 'user' as const;
          const textContent = msg.content
              .map((c: any) => {
                if (c.type === 'TEXT') return c.text;
                if (c.type === 'DICE_ROLL') return `[DICE ROLL: rolled ${c.notation} and got a ${c.result}]`;
                if (c.type === 'IMAGE_GENERATION') return `[SCENE ILLUSTRATION CONJURED: "${c.prompt}"]`;
                return '';
              })
              .filter(Boolean)
              .join('\n');
          return { role: author, parts: [{ text: textContent }] };
        });

      // Use gemini-3.5-flash as the recommended model for basic text storytelling
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: formattedHistory,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.9,
          topP: 1,
        }
      });
      
      const text = response.text || "The Game Master remains mysteriously silent.";
      res.json({ response: text });
    } catch (error: any) {
      console.error("Error in /api/gm-response:", error);
      res.status(500).json({ error: error.message || "An unknown error occurred." });
    }
  });

  // Companion Autopilot Response Endpoint
  app.post("/api/companion-response", async (req, res) => {
    try {
      const { history, gameState, companionName } = req.body;
      const ai = getAiClient();

      const companionState = (gameState.players || []).find((p: any) => p.name === companionName);
      if (!companionState) {
        return res.status(400).json({ error: `Companion player '${companionName}' not found in the game state.` });
      }

      const companionDetails = `
Character Profile:
- Name: ${companionState.name}
- Class/Archetype: ${companionState.class || 'Adventurer'}
- Stats: STR: ${companionState.attributes?.strength ?? 10}, DEX: ${companionState.attributes?.dexterity ?? 10}, INT: ${companionState.attributes?.intelligence ?? 10}, CHA: ${companionState.attributes?.charisma ?? 10}
- HP: ${companionState.hp ? `${companionState.hp.current}/${companionState.hp.max}` : '15/15'}
- Inventory: ${companionState.inventory?.join(', ') || 'None'}
- Notes/Backstory/Personality: ${companionState.notes || 'An energetic adventurer eager to complete the quest.'}
`;

      const otherPlayers = (gameState.players || [])
        .filter((p: any) => p.name !== companionName)
        .map((p: any) => `- Name: ${p.name} (${p.class || 'Adventurer'}), HP: ${p.hp?.current ?? 15}/${p.hp?.max ?? 15}`)
        .join('\n');

      let activeChallengeInstruction = '';
      if (gameState.activeChallenge && gameState.activeChallenge.player.toLowerCase() === companionName.toLowerCase()) {
        const attributeName = gameState.activeChallenge.attribute;
        const targetDc = gameState.activeChallenge.dc;
        let attributeValue = 10;
        if (companionState.attributes) {
          attributeValue = (companionState.attributes as any)[attributeName] ?? 10;
        }
        const modifierValue = Math.floor((attributeValue - 10) / 2);
        const signedModifier = modifierValue >= 0 ? `+${modifierValue}` : `${modifierValue}`;

        activeChallengeInstruction = `
⚠️ IMMINENT GM ATTRIBUTE CHALLENGE:
The GM has issued a critical ${attributeName} check (Difficulty DC ${targetDc}) directly targeting you!
You MUST face this challenge and incorporate your attempt in your narrative action.
To roll the check, you MUST include exactly the following action syntax in your message:
[ACTION:DICE_ROLL|1d20${signedModifier}]
Your score for ${attributeName} is ${attributeValue} (giving you a ${signedModifier} modifier to the d20 roll). Explain what you do to tackle the obstacle and show this exact roll action in your reply!`;
      }

      const systemInstruction = `You are a creative, immersive, and cooperative RPG player roleplaying as the character described below.
Your objective is to play collaboratively alongside human players and the Game Master (GM).

YOUR ROLEPLAY DICTUM:
- You must speak and act purely in the first person ("I") as your character.
- Craft a short, immersive, and vivid in-game response (no more than 3 sentences). Describe what your character says or does in reaction to the GM's previous prompt.
- Incorporate your character's class rules, inventory, and high/low attributes creatively. For example, if your character is strong, suggest heavy physical actions. If intellectual, try analyzing.
- You are cooperative! React to other player characters and help them solve challenges.
- DO NOT act on behalf of other players or the GM. Describe ONLY your own thoughts, words, and actions.
- IMPORTANT: You can optionally include one action or decision format like "[ACTION:DICE_ROLL|1d20+Modifier]" if you are attempting a check (such as searching, fighting, hacking, lockpicking) aligned is your skills or attributes. Example: "I raise my wanderer staff to light the crevices. [ACTION:DICE_ROLL|1d20+3]". Only include this if you try to perform an active check.
${activeChallengeInstruction}

${companionDetails}

YOUR COMPANIONS IN THE PARTY:
${otherPlayers || 'None'}

WORLD GUIDELINES:
- Tone/Theme: ${gameState.toneAndTheme}
- Game Rules: ${gameState.gameRules}
`;

      const formattedHistory = (history || [])
        .filter((msg: any) => msg.role !== 'SYSTEM')
        .map((msg: any) => {
          const author = msg.author === companionName ? 'model' as const : 'user' as const;
          const textContent = msg.content
              .map((c: any) => {
                if (c.type === 'TEXT') return c.text;
                if (c.type === 'DICE_ROLL') return `[DICE ROLL: rolled ${c.notation} and got a ${c.result}]`;
                if (c.type === 'IMAGE_GENERATION') return `[SCENE ILLUSTRATION CONJURED]`;
                return '';
              })
              .filter(Boolean)
              .join('\n');
          return { role: author, parts: [{ text: textContent }] };
        });

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: formattedHistory,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.85,
        }
      });

      const text = response.text || "";
      res.json({ response: text.trim().replace(/^"/, '').replace(/"$/, '').trim() });
    } catch (error: any) {
      console.error("Error in /api/companion-response:", error);
      res.status(500).json({ error: error.message || "An unknown error occurred while generating companion response." });
    }
  });

  // OpenDesign World Forge: enrich and deepen lore elements dynamically with AI
  app.post("/api/deepen-world", async (req, res) => {
    try {
      const { element, worldBible, toneAndTheme } = req.body;
      const ai = getAiClient();

      const promptText = `You are a legendary creative world designer and lead RPG lore writer. 
We are collaboratively designing a campaign settings registry under a permissive/open design licensing system.

Based on the existing world bible guidelines:
${worldBible || 'A dark tabletop adventure'}
Tone and Atmosphere: ${toneAndTheme || 'Epic and adventurous'}

We want you to take the following low-resolution world concept asset and DEEPEN it. Elevate the lore, detail, history, factions or structures, adding evocative sensory descriptions, mystery, and interactive secrets.

Concept Element to Deepen:
- Type: ${element.type}
- Name: ${element.name}
- Concept Description: ${element.description}

Write a detailed, high-fidelity lore narrative expansion. Keep it to one or two dense, engaging paragraphs, packed with rich flavor. Do not write game stats, just pure rich history and descriptive flavor. Do not say "Here is your expansion", write the lore directly.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash',
        contents: promptText,
        config: {
          temperature: 0.85,
        }
      });

      const expandedText = response.text || "No deeper lore could be forged.";
      res.json({ expandedText: expandedText.trim() });
    } catch (error: any) {
      console.error("Error in /api/deepen-world:", error);
      res.status(500).json({ error: error.message || "Failed to deepen world lore." });
    }
  });

  // secure image generation endpoint
  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt } = req.body;
      const ai = getAiClient();

      // Use gemini-2.5-flash-image for general image generation
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            { text: prompt }
          ]
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
          }
        }
      });

      let base64ImageBytes = "";
      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) {
            base64ImageBytes = part.inlineData.data;
            break;
          }
        }
      }

      if (base64ImageBytes) {
        res.json({ url: `data:image/png;base64,${base64ImageBytes}` });
      } else {
        throw new Error("No image data was found in response.");
      }
    } catch (error: any) {
      console.error("Error in /api/generate-image:", error);
      res.status(500).json({ error: error.message || "Failed to generate image." });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
