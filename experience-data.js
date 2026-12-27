/* ============================================================
   experience-data.js  (ES module)
   RESUME — compact biography and the room's skills hover matrix.
   The printed desk sheet uses the actual PDF through experience-resume.js.
   Rich case-study content is read from window.projectData
   (shared with the homepage; see project-data.js wiring).
   ============================================================ */

// Condensed resume, composed from on-site information (English only).
export const RESUME = {
  name: "Kefan Wu",
  role: "Mechanical Lead — Olin Electric Motorsports",
  meta: "MechE @ Olin College of Engineering '28 · GPA 3.9",
  summary:
    "Mechanical engineering student leading 30 mechanical engineers at Olin Electric Motorsports, building tested hardware across motorsport, robotics, and fabrication — from load cases and CAD to machined, welded, and validated parts.",
  highlights: [
    "Mechanical Lead directing 30 mechanical engineers across 4 subteams on an 85 kW FSAE electric racecar, from design reviews to fabrication and vehicle integration.",
    "Cut brake rotor mass 22% and inertia 21% against Mk.7, with calculated strength and fatigue life; steering on matched 27.5° dual U-joints with bearing cages 0.9 kg lighter.",
    "Summer research at the Olin Vine Robotics Lab: a pressure-vessel robot designed for 5 psi by FEA (3.3x its 1.5 psi max working pressure), plus 30 ASTM D882 tensile tests feeding a deformation model.",
    "Comfortable from kinematics and FEA/CFD to lathe, waterjet, CNC, TIG, and composites.",
  ],
  skills: [
    { group: "CAD & modeling",          items: ["SolidWorks", "AutoCAD", "Topology study"] },
    { group: "Simulation & analysis",   items: ["FEA", "CFD", "MATLAB"] },
    { group: "CNC & machining",         items: ["CNC mill", "Lathe", "Waterjet"] },
    { group: "Fabrication & composites", items: ["TIG welding", "Carbon fiber", "3D printing"] },
    { group: "Electronics & controls",  items: ["Arduino", "ESP32", "Embedded sensors"] },
    { group: "Software & leadership",   items: ["Team management", "Automation / scripting"] },
  ],
  contact: [
    { label: "kwu@olin.edu",           href: "mailto:kwu@olin.edu" },
    { label: "LinkedIn",               href: "https://www.linkedin.com/in/kefan-wu-olin/" },
    { label: "Download resume (PDF)",  href: "assets/kefan-wu-resume.pdf?v=c11b1c3b3de1" },
  ],
};
