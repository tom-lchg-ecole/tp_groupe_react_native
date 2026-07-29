/**
 * Tokens Épure — doivent rester synchronisés avec `tailwind.config.js` (source de vérité
 * pour le styling via className). Ce fichier n'existe que pour les cas où une valeur brute
 * est nécessaire hors NativeWind (ex. tintColor d'une icône, couleur de statusBar).
 * Source : docs/design/pure/DESIGN.md.
 */
import '@/global.css';

export const colors = {
  surface: '#f9f9f9',
  surfaceDim: '#dadada',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#f3f3f3',
  surfaceContainer: '#eeeeee',
  surfaceContainerHigh: '#e8e8e8',
  onSurface: '#1a1c1c',
  onSurfaceVariant: '#584141',
  outline: '#8c7071',
  primary: '#570013',
  onPrimary: '#ffffff',
  primaryContainer: '#800020',
  secondary: '#5f5e5e',
  background: '#f9f9f9',
  borderFine: '#e5e5e5',
  accentMuted: '#f2e6e9',
  error: '#ba1a1a',
} as const;

export const spacing = {
  unit: 4,
  gutter: 12,
  containerMargin: 24,
  sectionGap: 48,
  hairline: 0.5,
} as const;

/** Cible tactile minimale Apple HIG (44x44pt). */
export const MIN_TAP_TARGET = 44;
