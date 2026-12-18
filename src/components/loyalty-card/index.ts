// DesignedCard is deliberately not re-exported as a value: lazy-designed-card.tsx
// loads it (with the card wasm package) on first use, and a static export here
// would pull it into every chunk that imports this barrel. Import it from
// "./designed-card" where the eager component is wanted.
export type { DesignedCardProps } from "./designed-card";
export { LazyDesignedCard, useDesignedCard } from "./lazy-designed-card";
export { StripSvg } from "./strip-svg";
