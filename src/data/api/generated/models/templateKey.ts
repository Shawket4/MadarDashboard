/* eslint-disable */
// @ts-nocheck

/**
 * The template a choice was started from. Provenance only
 * (`modifier_groups.template_key`); it never changes behaviour.
 */
export type TemplateKey = typeof TemplateKey[keyof typeof TemplateKey];


export const TemplateKey = {
  milk: 'milk',
  beans: 'beans',
  extras: 'extras',
  sugar: 'sugar',
  espresso: 'espresso',
} as const;
