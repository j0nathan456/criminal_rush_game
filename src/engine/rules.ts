/**
 * src/engine/rules.ts
 *
 * Pure rule helpers shared by the reducer. No React, no UI, no constants
 * imports — just functions over GameState.
 */

import type { GameState, Player } from '../types/game.js';
import type { EvidenceCategory, Team } from '../types/cards.js';
import { determineWinner } from './scoring.js';

/** Base actions granted each turn before role/perk modifiers. */
export const ACTIONS_PER_TURN = 3;

/**
 * Perks with an engine-backed "Action:" ability (see applyPerk in reducer.ts).
 * Single source of truth for both the reducer's own switch and the UI's
 * "is this perk something you can spend an action on" checks.
 */
export const ACTIONABLE_PERKS = new Set([
  'Water Bottle', 'Bank', 'Credit Card', 'Recycling Bin', 'Hacked Passwords', 'Alarm Clock', 'Coffee Machine',
  'Trash Can', 'Manipulate', 'Shady Press', 'Radio',
]);

/**
 * Actions a player receives at the start of their turn (Mayor gets +1). An
 * injured or captured Mayor loses the bonus that turn — it's a role ability,
 * and injured/captured players cannot use role abilities.
 */
export function actionsForTurn(player: Player): number {
  const mayorBonus = player.role.id === 'mayor' && !player.isInjured && !player.isCaptured ? 1 : 0;
  return ACTIONS_PER_TURN + mayorBonus;
}

/** Total Evidence cards sitting in the grid, across every category. */
export function evidenceGridTotal(grid: GameState['evidenceGrid']): number {
  return (Object.keys(grid) as EvidenceCategory[]).reduce((n, c) => n + grid[c].cards.length, 0);
}

/**
 * Evidence cards an Expose costs: 3 for the first Criminal caught this game,
 * 2 for the second, 1 for the third on — floors at 1 once more Criminals have
 * been caught than the table covers. Makes Exposing progressively easier as
 * Civilians close in, rather than a flat full-grid cost every time.
 */
const EXPOSE_COSTS = [3, 2, 1];

/**
 * How many Criminals have been exposed or captured so far. Expose only ever
 * adds to this — capture flips isExposed off and isCaptured on, but nothing
 * ever reverts a Criminal to "never caught" — so it doubles as "how many
 * Exposes have already happened."
 */
function criminalsCaughtSoFar(state: GameState): number {
  return state.players.filter((p) => p.team === 'CRIMINAL' && (p.isExposed || p.isCaptured)).length;
}

/** Evidence cards the next Expose costs — see EXPOSE_COSTS. */
export function exposeCost(state: GameState): number {
  return EXPOSE_COSTS[Math.min(criminalsCaughtSoFar(state), EXPOSE_COSTS.length - 1)];
}

/** True when the grid holds enough Evidence (any mix of categories) to Expose right now. */
export function canExpose(state: GameState): boolean {
  return evidenceGridTotal(state.evidenceGrid) >= exposeCost(state);
}

/**
 * True once every Criminal has been dealt with — currently exposed, or
 * already captured (capturing un-exposes them, so "exposed OR captured"
 * is what "caught" actually means once combat has run its course). Gates
 * cashing in an Evidence card for $2 instead of playing it into the grid —
 * once nobody's left to expose, extra grid cards stop being worth as much.
 */
export function allCriminalsExposed(state: GameState): boolean {
  return state.players.filter((p) => p.team === 'CRIMINAL').every((p) => p.isExposed || p.isCaptured);
}

/** Append a message to the game log (returns a new state). */
export function log(state: GameState, message: string): GameState {
  return { ...state, gameLog: [...state.gameLog, message] };
}

/** Index of a player by id, or -1. */
export function playerIndexById(state: GameState, id: string): number {
  return state.players.findIndex((p) => p.id === id);
}

/** Replace one player via an updater function (returns a new state). */
export function updatePlayer(
  state: GameState,
  index: number,
  update: (p: Player) => Player,
): GameState {
  if (index < 0 || index >= state.players.length) return state;
  const players = state.players.slice();
  players[index] = update(players[index]);
  return { ...state, players };
}

/** The ids of the two players seated on either side of `index`. */
export function neighborIds(state: GameState, index: number): string[] {
  const n = state.players.length;
  if (n < 2) return [];
  const left = state.players[(index - 1 + n) % n].id;
  const right = state.players[(index + 1) % n].id;
  return left === right ? [left] : [left, right];
}

/**
 * Add points to a team, recompute the winner (Civilians win ties), and log.
 */
export function applyScore(state: GameState, team: Team, points: number, message: string): GameState {
  const teamScores = { ...state.teamScores, [team]: state.teamScores[team] + points };
  const winner = determineWinner(teamScores, state.vpTargets, state.winner);
  return { ...log({ ...state, teamScores }, message), winner };
}
