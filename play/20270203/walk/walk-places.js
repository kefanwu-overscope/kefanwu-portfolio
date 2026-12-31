// What the hall says at each place and what one can open there: from the table of the games (shell.js, PLAYS) and the titles of the project pages.
import { findPlay, PLAYS } from '../shell.js?v=play-20270203';

const NOT_YET = 'Not open yet: this game is still being built.';
const same = (a, b) => a.toLowerCase().replace(/[^a-z0-9]/g, '') === b.toLowerCase().replace(/[^a-z0-9]/g, '');
// for readHall(layout, { names }): the name as it stands on the machine, one line, the title of the project behind it, and the project's page. projects: { key: { title, kicker } }, window.projectData or the page's own list
export const namesOf = ({ plays = PLAYS, projects = {} } = {}) => (item) => {
  const play = item.game && findPlay(item.game, plays); if (play) return { name: play.sign, line: play.ready ? play.line : NOT_YET, project: play.project, title: Object.hasOwn(projects, play.project) && !same(projects[play.project].title, play.sign) ? projects[play.project].title : '' };
  if (item.kind === 'resume') return { name: 'RÉSUMÉ', line: 'Read it here or save it as a PDF.' };
  const page = Object.hasOwn(projects, item.project || '') ? projects[item.project] : null; if (!page) return {};
  return { line: same(page.title, item.sign || '') ? page.kicker || '' : page.title };
};
// for createWalk({ offers }): what a place offers, the first with E, a click or a tap
export const offersOf = ({ plays = PLAYS } = {}) => (place) => {
  const project = { what: 'project', text: 'Open project' }; if (place.kind === 'resume') return [{ what: 'resume', text: 'Read' }];
  return place.game && findPlay(place.game, plays)?.ready ? [{ what: 'play', text: 'Play' }, project] : [project];
};
// The place to stand at for a project's page: its own exhibit, else the machine of its game.
export const placeOfProject = (hall, key) => hall.places.find((place) => place.kind === 'display' && place.key === key) || hall.places.find((place) => place.key === key) || null;
export const placeOfGame = (hall, key) => hall.places.find((place) => place.game === key) || null; // (the jacket's name is both an exhibit's and a game's)
