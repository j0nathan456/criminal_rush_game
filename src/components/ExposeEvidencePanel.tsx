import { useState } from 'react';
import type { GameState } from '../types/game';
import { exposeCost } from '../engine';
import { EVIDENCE_ORDER, CATEGORY_META, TEAM_META } from '../constants/theme';

export interface ExposeEvidencePanelProps {
  state: GameState;
  viewerIndex: number;
  /** The Criminal being exposed (already chosen via TargetPicker). */
  targetId: string;
  onSubmit?: (targetId: string, evidenceCardIds: string[]) => void;
  onCancel?: () => void;
}

/**
 * Expose spends `exposeCost(state)` Evidence cards from the grid — fewer each
 * time a Criminal has already been caught (see rules.ts) — freely chosen by
 * the exposing Civilian from any category; the rest stay in the grid.
 */
export function ExposeEvidencePanel({ state, viewerIndex, targetId, onSubmit, onCancel }: ExposeEvidencePanelProps) {
  const viewer = state.players[viewerIndex];
  const target = state.players.find((p) => p.id === targetId);
  const [selected, setSelected] = useState<string[]>([]);
  const cost = exposeCost(state);

  if (!viewer || !target) return null;

  const toggle = (cardId: string) => {
    setSelected((cur) => {
      if (cur.includes(cardId)) return cur.filter((id) => id !== cardId);
      if (cur.length >= cost) return cur;
      return [...cur, cardId];
    });
  };

  const canSubmit = selected.length === cost;

  return (
    <section className="cr-role" aria-label="Expose — choose evidence">
      <header className="cr-role__head" style={{ color: TEAM_META[viewer.team].color }}>
        <h2>🚨 Expose {target.name}</h2>
      </header>
      <p className="cr-role__desc">
        Choose {cost} Evidence card{cost === 1 ? '' : 's'} to spend ({selected.length}/{cost} selected) — the rest stay in the grid.
      </p>
      <div className="cr-role__body">
        {EVIDENCE_ORDER.map((cat) => {
          const cards = state.evidenceGrid[cat].cards;
          if (cards.length === 0) return null;
          return (
            <div key={cat}>
              <p className="cr-role__sub">{CATEGORY_META[cat].icon} {CATEGORY_META[cat].label}:</p>
              <div className="cr-role__chips">
                {cards.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className={`cr-role__chip${selected.includes(c.id) ? ' is-selected' : ''}`}
                    onClick={() => toggle(c.id)}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="cr-role__actions">
        <button
          type="button"
          className="cr-role__use"
          disabled={!canSubmit}
          onClick={() => onSubmit?.(targetId, selected)}
        >
          Expose {target.name}
        </button>
        <button type="button" className="cr-role__cancel" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}
