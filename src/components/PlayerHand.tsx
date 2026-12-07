import { useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import type { ActionCard, AnyCard } from '../types/cards';
import type { ActionAvailability } from '../engine';
import { Card, CARD_WIDTH_PX } from './Card';
import { stagger, spring } from '../ui/motion';

interface PlayerHandProps {
  cards: ActionCard[];
  selectedId?: string | null;
  /** Per-card legality (from the engine's handCardPlayable); missing → playable. */
  availabilityOf?: (card: ActionCard) => ActionAvailability;
  onSelect?: (card: AnyCard) => void;
}

const CARD_HEIGHT_PX = (CARD_WIDTH_PX * 7) / 5;

/* Fan geometry — cards splay outward from the center and overlap like a hand
   held in real life, each one rotated/offset by its distance from center and
   dropping slightly along an arc. Hovering straightens, lifts, and raises a
   card above its neighbors so it reads clearly despite the overlap. */
const MAX_SPREAD_DEG = 42;
const ANGLE_STEP_DEG = 7;
const OVERLAP_PX = 58;
const ARC_DROP_PX = 10;
const HOVER_LIFT_PX = 56;
const HOVER_SCALE = 1.12;

/** The active player's hand, fanned out like cards held in hand; hovering brings one to the front. */
export function PlayerHand({ cards, selectedId, availabilityOf, onSelect }: PlayerHandProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const mid = (cards.length - 1) / 2;
  const angleStep = cards.length > 1 ? Math.min(ANGLE_STEP_DEG, MAX_SPREAD_DEG / (cards.length - 1)) : 0;

  return (
    <section className="panel" aria-label="Your hand">
      <header className="panel-head">
        <h2 className="panel-title">Your Hand</h2>
        <span className="text-xs text-fog">{cards.length} cards</span>
      </header>

      {cards.length === 0 ? (
        <p className="text-sm text-fog">No cards in hand.</p>
      ) : (
        <motion.div
          variants={stagger}
          initial="hidden"
          animate="show"
          className="relative mx-auto"
          style={{ height: CARD_HEIGHT_PX + HOVER_LIFT_PX + 16 }}
        >
          {cards.map((card, i) => {
            const offset = i - mid;
            const angle = offset * angleStep;
            const x = offset * OVERLAP_PX;
            const y = Math.abs(offset) ** 1.5 * ARC_DROP_PX;
            const hovered = hoveredId === card.id;
            const legal = availabilityOf?.(card) ?? { enabled: true };

            const variants: Variants = {
              hidden: { opacity: 0, x, y: y + 16, rotate: angle, scale: 0.92 },
              show: {
                opacity: 1,
                x,
                y: hovered ? y - HOVER_LIFT_PX : y,
                rotate: hovered ? 0 : angle,
                scale: hovered ? HOVER_SCALE : 1,
                transition: spring,
              },
            };

            return (
              <motion.div
                key={card.id}
                variants={variants}
                className="absolute bottom-0 left-1/2 origin-bottom"
                style={{ marginLeft: -CARD_WIDTH_PX / 2, zIndex: hovered ? 50 : 10 + i }}
                onMouseEnter={() => setHoveredId(card.id)}
                onMouseLeave={() => setHoveredId(null)}
              >
                <Card
                  card={card}
                  selected={card.id === selectedId}
                  dimmed={!legal.enabled}
                  reason={legal.reason}
                  preview
                  onClick={onSelect}
                />
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </section>
  );
}
