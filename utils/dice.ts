/**
 * Parses a dice notation string (e.g., "1d20", "2d6+3") and returns the result.
 * @param notation The dice notation string.
 * @returns The result of the roll.
 */
export const rollDice = (notation: string): number => {
  const diceRegex = /(\d+)d(\d+)([+-]\d+)?/;
  const match = notation.trim().match(diceRegex);

  if (!match) {
    console.warn(`Invalid dice notation: "${notation}". Defaulting to 1d20.`);
    return Math.floor(Math.random() * 20) + 1;
  }

  const numDice = parseInt(match[1], 10);
  const numSides = parseInt(match[2], 10);
  const modifier = match[3] ? parseInt(match[3], 10) : 0;

  let total = 0;
  for (let i = 0; i < numDice; i++) {
    total += Math.floor(Math.random() * numSides) + 1;
  }

  return total + modifier;
};
