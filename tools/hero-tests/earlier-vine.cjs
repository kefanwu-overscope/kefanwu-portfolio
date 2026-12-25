// The vine robot's tour of 2026-12-21, put back for one browser context by Playwright's route(): its data module, its nine steps and the
// model it was made on (the one assets/studio-motion/index.json still names for the pinned story). The site plays its tour of 20261223; the
// shared engine can still do what only the earlier one shows (one timeline without chapters, a model whose own recorded motion a tour can
// need), and the tests of those use it. Nothing on the site changes. `patch` rewrites the module's text before it is served.
"use strict";
const fs = require("fs"), path = require("path");
const SITE = path.resolve(__dirname, "../..");
const read = (name) => fs.readFileSync(path.join(SITE, name), "utf8");
function swap(source, from, to, what) { if (source.split(from).length !== 2) throw new Error(`earlier-vine.cjs: ${what} is not there as expected.`); return source.replace(from, to); }
exports.earlierVine = async (context, patch = (text) => text) => {
  const send = (match, body) => context.route(match, (route) => route.fulfill({ status: 200, contentType: "text/javascript; charset=utf-8", body: body() }));
  await send(/project-model-tour-vineRobot-20261223\.js(\?|$)/, () => patch(read("project-model-tour-vineRobot-20261221.js")));
  await send(/\/case-study\.js(\?|$)/, () => swap(read("case-study.js"), /vineRobot: \{ id: 'vineRobot-20261223', module: '20261223', steps: 14, chapters: \[\['Design', 9\], \['Fabrication', 5\]\],/, "vineRobot: { id: 'vineRobot-20261205', module: '20261223', steps: 9,", "the vine robot's line in TOUR_PROJECTS"));
  await send(/\/project-case-3d\.js(\?|$)/, () => swap(read("project-case-3d.js"), /\n +vineRobot: 'assets\/studio-motion\/vine-robot-[^\n]+/, "", "the vine robot's line in TOUR_MODELS"));
};
