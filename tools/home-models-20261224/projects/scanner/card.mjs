// The head scans: the gantry rises while the carriage crosses in front of the box, and both come back over the same way. This is the package's own
// stored movement (41 mm up, 120 mm across), with the lead screws, the belt, its pulleys and the two sleeves going along: it starts at rest,
// turns at rest and is home a little before the end, where the card stays on the cover.
const HOME = .94;
export default {
  frames: 150, fps: 60, mode: 'assembly',
  what: 'The head scans: the gantry rises on its lead screws while the carriage crosses on its belt, and both come back to where they started.',
  progress: (t) => Math.min(1, t / HOME),
};
