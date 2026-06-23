// Renderer entry — mounts the game into #root
import { mountGame } from './main';

const root = document.getElementById('root');
if (root) {
  mountGame(root);
}
