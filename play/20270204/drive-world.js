// The landscape of FULL THROTTLE (drive): the races' own, made in steps, round this circuit. tools/studio-play-20270119/race-scenery.md
import { fromTrack } from './race-scenery-course.js';
import * as steps from './race-scenery-steps.js';
import * as track from './drive-track.js';

export const buildWorld = (options) => steps.buildWorld({ ...options, course: () => fromTrack(track) });
export const beginWorld = (options) => steps.beginWorld({ ...options, course: () => fromTrack(track) });
