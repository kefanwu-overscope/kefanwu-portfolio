// The walnut Telecaster, to play. Everything is in guitar-play.js, which the education kit shares.
import { playGuitar } from './guitar-play.js';
export const create = (ctx) => playGuitar(ctx, { key: 'telecaster', body: 'solid' });
