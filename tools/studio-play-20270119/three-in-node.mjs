// Lets node load the site's browser modules: 'three' and 'three/addons/' as the pages' import map has them, without the ?v= labels.
import { registerHooks } from 'node:module';
const root = new URL('../../', import.meta.url).href, V = `${root}vendor/three/0.185.0/`;
registerHooks({ resolve(name, context, next) {
  if (name === 'three') return next(`${V}build/three.module.js`, context);
  if (name.startsWith('three/addons/')) return next(`${V}examples/jsm/${name.slice(13)}`, context);
  return next(name.replace(/\?v=.*$/, ''), context);
}, load(url, context, next) { return next(url, url.startsWith(root) && url.endsWith('.js') ? { ...context, format: 'module' } : context); } });
