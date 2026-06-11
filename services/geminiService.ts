import { Message, GameState } from '../types';

/**
 * Communicates with the secure full-stack backend endpoint to fetch GM storyteller response.
 */
export const getGmResponse = async (history: Message[], gameState: GameState): Promise<string> => {
  try {
    const response = await fetch("/api/gm-response", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ history, gameState })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    return data.response;
  } catch (error) {
    console.error("Error calling backend GM response:", error);
    if (error instanceof Error) {
        return `The Game Master encountered an issue: ${error.message}. Please check if GEMINI_API_KEY is configured correctly in Settings > Secrets.`;
    }
    return "An unknown error occurred while contacting the Game Master.";
  }
};

/**
 * Communicates with the secure full-stack backend endpoint to generate high-fidelity scene illustration.
 */
export const generateImage = async (prompt: string): Promise<string> => {
  try {
    const response = await fetch("/api/generate-image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ prompt })
    });

    if (!response.ok) {
      const errData = await response.json();
      throw new Error(errData.error || `HTTP error ${response.status}`);
    }

    const data = await response.json();
    return data.url;
  } catch (error) {
    console.error("Error calling backend Image generation:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to generate cloud image: ${error.message}`);
    }
    throw new Error("An unknown error occurred during cloud image generation.");
  }
};

/**
 * Generates local story themed image urls on the fly when developer is running in Fast/Offline mode.
 */
export const generateLocalImagePlaceholder = (prompt: string): string => {
    const seed = prompt.replace(/[^a-zA-Z0-9]/g, '');
    return `https://picsum.photos/seed/${seed}/1024/576`;
};
