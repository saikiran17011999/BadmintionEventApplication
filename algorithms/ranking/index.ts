/**
 * Ranking Algorithm Registry
 *
 * Centralized registry for all ranking algorithms.
 * To add a new algorithm:
 * 1. Create a new file implementing RankingAlgorithm interface
 * 2. Import and register it here
 */

import { RankingAlgorithm, RankingInput, RankingOutput } from './types';
import { eloRankingAlgorithm } from './elo-ranking';
import { simpleRatingAlgorithm } from './simple-rating';

// Algorithm registry
const algorithms: Map<string, RankingAlgorithm> = new Map();

// Register default algorithms
algorithms.set('elo', eloRankingAlgorithm);
algorithms.set('simple', simpleRatingAlgorithm);

/**
 * Get an algorithm by name
 */
export function getAlgorithm(name: string): RankingAlgorithm | undefined {
  return algorithms.get(name);
}

/**
 * Register a new algorithm
 */
export function registerAlgorithm(algorithm: RankingAlgorithm): void {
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
 * Calculate new ratings using specified algorithm
 */
export function calculateRatings(
  algorithmName: string,
  input: RankingInput
): RankingOutput {
  const algorithm = algorithms.get(algorithmName) || eloRankingAlgorithm;
  return algorithm.calculateNewRatings(input);
}

/**
 * Get default rating for new players
 */
export function getDefaultRating(algorithmName: string): number {
  const algorithm = algorithms.get(algorithmName);
  return algorithm?.defaultRating || 1500;
}

// Re-export types
export * from './types';

// Export individual algorithms
export { eloRankingAlgorithm } from './elo-ranking';
export { simpleRatingAlgorithm } from './simple-rating';
