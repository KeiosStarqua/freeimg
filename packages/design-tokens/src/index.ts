export * from './tokens.ts';
export * from './css.ts';
import { designTokens } from './tokens.ts';
import { renderTokensCss } from './css.ts';

export const tokensCss: string = renderTokensCss(designTokens);
