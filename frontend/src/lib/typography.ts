/**
 * Maps to global `.type-*` classes in `src/app/globals.css`.
 * Use either `className={ty.sectionTitle}` or `className="type-section-title"` directly.
 */
export const type = {
  eyebrow: "type-eyebrow",
  eyebrowCaps: "type-eyebrow-caps",
  sectionTitle: "type-section-title",
  featureTitle: "type-feature-title",
  heroTitle: "type-hero-title",
  panelTitle: "type-panel-title",
  flowTitle: "type-flow-title",
  cardTitle: "type-card-title",
  body: "type-body",
  bodySm: "type-body-sm",
  label: "type-label",
  caption: "type-caption",
  ui: "type-ui",
  micro: "type-micro",
  stat: "type-stat",
  nav: "type-nav",
  step: "type-step",
} as const;

export type TypeClass = (typeof type)[keyof typeof type];
