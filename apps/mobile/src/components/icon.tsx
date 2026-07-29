import { MaterialIcons } from '@expo/vector-icons';
import { SymbolView } from 'expo-symbols';
import type { SFSymbol } from 'expo-symbols';
import type { ColorValue } from 'react-native';

/**
 * Les maquettes utilisent Material Symbols Outlined (voir docs/design/todo-frontend.md).
 * L'app cible étant iOS uniquement (plan.md), on rend les vraies SF Symbols natives via
 * expo-symbols — plus proche d'Apple HIG que d'émuler un jeu d'icônes Google — avec un
 * repli MaterialIcons pour le web (utile en développement via `expo start --web`).
 */
export type IconName = keyof typeof ICONS;

const ICONS: Record<
  string,
  { sf: SFSymbol; sfFilled?: SFSymbol; material: keyof typeof MaterialIcons.glyphMap }
> = {
  menu: { sf: 'line.3.horizontal', material: 'menu' },
  close: { sf: 'xmark', material: 'close' },
  back: { sf: 'chevron.left', material: 'chevron-left' },
  settings: { sf: 'gearshape', material: 'settings' },
  search: { sf: 'magnifyingglass', material: 'search' },
  sort: { sf: 'arrow.up.arrow.down', material: 'sort' },
  filter: { sf: 'slider.horizontal.3', material: 'tune' },
  chevronDown: { sf: 'chevron.down', material: 'expand-more' },
  add: { sf: 'plus', material: 'add' },
  addCircle: { sf: 'plus.circle', sfFilled: 'plus.circle.fill', material: 'add-circle-outline' },
  addPhoto: { sf: 'photo.badge.plus', material: 'add-a-photo' },
  camera: { sf: 'camera.fill', material: 'camera-alt' },
  wardrobe: { sf: 'tshirt', sfFilled: 'tshirt.fill', material: 'checkroom' },
  grid: { sf: 'square.grid.2x2', sfFilled: 'square.grid.2x2.fill', material: 'grid-view' },
  favorite: { sf: 'heart', sfFilled: 'heart.fill', material: 'favorite-border' },
  person: { sf: 'person', sfFilled: 'person.fill', material: 'person-outline' },
  bag: { sf: 'bag', sfFilled: 'bag.fill', material: 'shopping-bag' },
  share: { sf: 'square.and.arrow.up', material: 'share' },
  checkCircle: { sf: 'checkmark.circle.fill', material: 'check-circle' },
  check: { sf: 'checkmark', material: 'check' },
  delete: { sf: 'trash', material: 'delete' },
  help: { sf: 'questionmark.circle', material: 'help-outline' },
  externalLink: { sf: 'arrow.up.right', material: 'north-east' },
  flashOff: { sf: 'bolt.slash.fill', material: 'flash-off' },
  flipCamera: { sf: 'arrow.triangle.2.circlepath.camera', material: 'flip-camera-ios' },
  location: { sf: 'location.fill', material: 'location-on' },
  sparkles: { sf: 'sparkles', material: 'auto-awesome' },
  edit: { sf: 'pencil', material: 'edit' },
  more: { sf: 'ellipsis', material: 'more-horiz' },
  tag: { sf: 'tag', material: 'sell' },
  ruler: { sf: 'ruler', material: 'straighten' },
  waterdrop: { sf: 'drop', material: 'opacity' },
  flame: { sf: 'flame', material: 'local-fire-department' },
  list: { sf: 'list.bullet', material: 'list' },
};

export interface IconProps {
  name: IconName;
  size?: number;
  color: ColorValue;
  filled?: boolean;
}

export function Icon({ name, size = 24, color, filled = false }: IconProps) {
  const spec = ICONS[name];
  const symbolName = filled && spec.sfFilled ? spec.sfFilled : spec.sf;

  return (
    <SymbolView
      name={symbolName}
      size={size}
      tintColor={color}
      weight="regular"
      fallback={<MaterialIcons name={spec.material} size={size} color={color} />}
    />
  );
}
