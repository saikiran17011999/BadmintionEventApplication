/**
 * Matchmaking Algorithm Registry
 *
 * This module provides a centralized registry for all matchmaking algorithms.
 * To add a new algorithm:
 * 1. Create a new file implementing MatchmakingAlgorithm interface
 * 2. Import and register it in this file
 * 3. The system will automatically make it available
 */

import { MatchmakingAlgorithm, MatchmakingInput, MatchmakingOutput } from './types';
import { balancedDoublesAlgorithm } from './balanced-doubles';
import { balancedSinglesAlgorithm } from './balanced-singles';
import { randomMatchmakingAlgorithm } from './random-matchmaking';

// Algorithm registry
const algorithms: Map<string, MatchmakingAlgorithm> = new Map();

// Register default algorithms
algorithms.set('balanced-doubles', balancedDoublesAlgorithm);
algorithms.set('balanced-singles', balancedSinglesAlgorithm);
algorithms.set('random', randomMatchmakingAlgorithm);

/**
 * Get an algorithm by name
 */
export function getAlgorithm(name: string): MatchmakingAlgorithm | undefined {
  return algorithms.get(name);
}

/**
 * Register a new algorithm
 */
export function registerAlgorithm(algorithm: MatchmakingAlgorithm): void {
  algorithms.set(algorithm.name, algorithm);
}

/**
 * Get all available algorithms
 */
export function getAvailableAlgorithms(): { name: string; description: string }[] {
  return Array.from(algorithms.values()).map((a) => ({
    name: a.name,
    description: a.description,
  }));
}

/**
 * Generate matches using the specified algorithm
 * Falls back to appropriate default if algorithm not found
 */
export function generateMatches(
  algorithmName: string,
  input: MatchmakingInput
): MatchmakingOutput {
  let algorithm = algorithms.get(algorithmName);

  // Fallback to appropriate default
  if (!algorithm) {
    algorithm =
      input.matchType === 'doubles'
        ? balancedDoublesAlgorithm
        : balancedSinglesAlgorithm;
  }

  return algorithm.generateMatches(input);
}

// Re-export types
export * from './types';

// Export individual algorithms for direct use
export { balancedDoublesAlgorithm } from './balanced-doubles';
export { balancedSinglesAlgorithm } from './balanced-singles';
export { randomMatchmakingAlgorithm } from './random-matchmaking';
