import { bericht, inhalte as geladen } from '../src/content';

if (!geladen) throw new Error(bericht.fehler.join('\n'));
export const inhalte = geladen;
