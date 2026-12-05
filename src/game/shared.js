// Small definitions more than one part of the game needs.

// Plank decks, lifts and crumbling logs are thin: Pipo lands on them but passes through from
// below and from the side, so a deck overhead never blocks a jump.
export const isDeck = (b) => b.kind === 'platform' || b.kind === 'moving' || b.kind === 'crumble';
