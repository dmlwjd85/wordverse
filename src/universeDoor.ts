import { btn, icon, make } from './ui';
import './universeDoor.css';

// All three entrances lead to the same child's sky. Don't start a second game
// or create stars here; only a solved word can unlock a star.
export function universeDoor(parent: HTMLElement, go: () => void, compact = false) {
  const label = compact ? '나의 우주' : '나의 우주로 떠나기';
  const door = btn(parent, compact ? 'universe-door chip' : 'universe-door', label, go);
  const ship = document.createElement('img');
  ship.src = import.meta.env.BASE_URL + 'voyage/ship.png';
  ship.alt = '';
  door.append(ship);
  make(door, 'span', '', label);
  if (!compact) icon(door, 'chevron-right');
  return door;
}
