/* Shared project case-study data.
   Loaded (classic script) before script.js on index.html and before
   experience.js on experience.html. Single source of truth. */
const projectData = {
  steering: {
    "kicker": "Formula SAE / steering / fabrication",
    "title": "Mk.8 steering system",
    "image": "assets/cover-steering-system.webp",
    summary: "Redesigned and fabricated the Mk.8 steering system around driver reach, joint kinematics, and service access. Matched 27.5° U-joint bends support ripple cancellation in the model; hand calculations and FEA sized the shafts for a calculated 50 N·m load. The wheel sits 3.5 in closer and 15° more vertical, bearing cages shed 0.9 kg, and the installed system has run without reported issues.",
    "highlights": [
      "Matched dual U-joint bend angles to reduce rotational velocity ripple through the steering column.",
      "Mounted the steering rack at a larger angle, so the wheel sits 15 degrees more vertical than on Mk.7. The wheel is also 3.5 inches closer to the driver.",
      "Lightweighted the steering bearing cages, saving 0.9 kg over the previous year's design.",
      "Hand-calculated a 50 N·m worst-case steering torque from peak tire friction and the car's Ackermann geometry.",
      "Sized every steering shaft in torsion by hand and cross-checked each one in FEA.",
      "Personally fabricated every steering part: waterjet rack mounts, lathe-turned shafts, and TIG-welded chassis integration. The installed system has run without issues."
    ],
    "tools": [
      "SolidWorks",
      "MATLAB",
      "FEA",
      "Lathe",
      "Waterjet",
      "CNC mill",
      "TIG welding"
    ],
    "details": [
      {
        "title": "Role and objective",
        "points": [
          "Led cockpit-side steering design for OEM Mk.8, then stepped into Mechanical Lead ownership for broader vehicle integration.",
          "Required a precise, low-slop steering path within the cockpit template, preserving dashboard space and driver ingress.",
          "Required better ergonomics without binding, speed ripple, or hardware that was difficult to service."
        ]
      },
      {
        "title": "Kinematic decisions",
        "points": [
          "Matched dual U-joint bend angles around 27.5 degrees to better cancel input and output speed variation.",
          "Compared yoke phasing and shaft angles with a speed-ratio ripple model before finalizing column geometry.",
          "Reduced the operating angle of the two U-joints together from 60 degrees on Mk.7 (30 each) to 55 degrees (27.5 each)."
        ]
      },
      {
        "title": "Hardware and fabrication",
        "points": [
          "Designed rack mounts, shaft interfaces, bearing cages, and sensor packaging around available shop processes.",
          "The V2 lower bearing cage was designed with holes and standoffs for a sensor mount, plus a magnet mount, to hold the electrical team's Hall-effect steering-angle sensor. That team plans to use the angle for vehicle-dynamics tuning and as an input to future torque vectoring.",
          "Balanced bearing-cage mass and stiffness, removing 0.9 kg from the previous year's column.",
          "Personally lathe-turned splined shafts, waterjet-cut rack mounts, and TIG-welded chassis integration along the load paths.",
          "Used higher-grade critical fasteners and preload-aware retention to prevent looseness from becoming steering play."
        ]
      },
      {
        "title": "Status and validation",
        "points": [
          "The wheel sits 15 degrees more vertical than on Mk.7 (78 against 63), because the steering rack is mounted at a larger angle. It is also 3.5 inches closer to the driver (20.5 against 24).",
          "The matched 27.5-degree U-joint pair cancels speed ripple per the gallery's ripple-surface model.",
          "Personally made every steering part, with TIG-welded mounts joining the column to the Mk.8 chassis. The installed system has run without issues."
        ]
      },
      {
        "title": "Final hardware",
        "points": [
          "Final fastener size: M4.",
          "NARRco rack: 17.4 in eye-to-eye distance and 4.0 in/rev rack speed."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/linkedin-u-joint.webp",
        "alt": "Steering U-joint hardware installed in the chassis",
        "caption": "U-joint package"
      },
      {
        "src": "assets/fsae-mk8-live-4.webp",
        "alt": "Mk.8 steering CAD assembly",
        "caption": "Steering assembly CAD"
      },
      {
        "src": "assets/fsae-mk8-live-5.webp",
        "alt": "Steering speed-ratio ripple surface plot",
        "caption": "U-joint ripple model"
      },
      {
        "src": "assets/fsae-mk8-live-6.webp",
        "alt": "Elastic torsion sizing plot for steering shaft",
        "caption": "Shaft sizing model"
      },
      {
        "src": "assets/linkedin-steering.webp",
        "alt": "Steering hardware mounted inside a Formula SAE chassis",
        "caption": "Chassis packaging"
      },
      {
        "src": "assets/fsae-driver-live.webp",
        "alt": "Kefan driving the Formula SAE car",
        "caption": "Driver validation context"
      }
    ]
  },
  javelin: {
    "kicker": "Aerospace / VTOL / differential thrust",
    "title": "Javelin VTOL drone",
    "image": "assets/javelin-3q.webp",
    summary: "Designed and built a four-motor tail-sitter VTOL concept targeting 300 km/h through differential thrust without moving control surfaces. A 26-item requirements matrix guided structure, thermal packaging, sensing, and service access. The airframe and electronics are integrated; flight control, fail-safe verification, and demonstrated speed remain open in the project record.",
    "highlights": [
      "Targets 300 km/h without control surfaces: four-motor differential thrust provides yaw, pitch, and roll, placing control demands on autopilot tuning.",
      "Drag-driven airframe: Von Karman ogive nose, swept wing, NACA-0008 stabilizers, streamlined motor fairings, and CG ahead of the center of pressure for high-speed stability.",
      "Function-matched 3D-printed materials: PPA-CF chassis (stiffness/heat), ASA antenna fairings (RF-transparent), PC-FR parts (flame-retardant), and bonded 3x1.5 mm carbon-fiber tube spars through wing and tail.",
      "Avionics on a Matek H743-WING running ArduPlane: pitot/airspeed sensor for stall prevention, GPS auto-return-home, integrated Remote ID, and EMI-aware HV/LV cable separation.",
      "Designed from a 26-item requirements matrix, with custom carbon-tube cutting jig and motor thrust test stand, quick-release body, and XT90-S anti-spark connectors throughout.",
      "Built and fully modeled; awaiting flight while seeking FAA clearance to exceed the 100 mph UAS limit before a 300 km/h first flight."
    ],
    "tools": [
      "SolidWorks",
      "ArduPilot / ArduPlane",
      "CFD",
      "3D printing (PPA-CF / PC-FR)",
      "Carbon-rod reinforcement",
      "Differential thrust",
      "FPV"
    ],
    "details": [
      {
        "title": "Concept",
        "points": [
          "Four-motor tail-sitter, designed to take off vertically like a quadcopter and then tip over into forward flight. Neither has been done yet.",
          "No flaps, ailerons, rudders, or servos: simpler mechanics require harder software, with all attitude control through motor mixing.",
          "The 300 km/h target drives every shape and material decision."
        ]
      },
      {
        "title": "Aerodynamics and structure",
        "points": [
          "Von Karman ogive nosecone minimizes drag; the swept wing delays drag rise and houses motor arms.",
          "Thin symmetric NACA-0008 stabilizers and streamlined motor fairings reduce frontal drag.",
          "CG ahead of the center of pressure supports high-speed stability; embedded 3x1.5 mm carbon-fiber tubes are bonded through wing and stabilizers. Designed a dedicated tube-cutting jig."
        ]
      },
      {
        "title": "Propulsion and power",
        "points": [
          "Four T-Motor F90 2806 motors use tractor props for clean airflow and cooling.",
          "Two parallel 4S LiPo packs maintain 14.8 V while roughly doubling current and burst capacity for sustained high-speed power.",
          "The BOM lists four T-Motor F90 KV1300 motors, four Foxeer Reaper 80A F4 128k ESCs and two CNHL 4S 130C LiPo packs; the matrix answers its 'reaching high speed' requirement by connecting the two 4S packs in parallel.",
          "Testing multiple high-pitch APC props; standardized XT90-S anti-spark connectors manage inrush current."
        ]
      },
      {
        "title": "Avionics and electronics",
        "points": [
          "Matek H743-WING runs ArduPlane VTOL/tail-sitter modes and motor mixing; the Matek M10Q-5883 GPS/compass faces skyward.",
          "Matek ASPD-4525 airspeed sensor uses a pitot tube beyond the nose and short silicone tubing for accurate, low-lag stall-prevention readings.",
          "ELRS radio, FPV camera, 5.8 GHz VTX with tail-mounted antenna for clearance, Holybro Remote ID, and separated HV/LV cabling to minimize EMI.",
          "The matrix answers signal requirements with placement: the GPS module and the Remote ID unit both point to the sky, and the FPV camera is installed in the fairing with a seal, for which the BOM lists Permatex 82180 camera sealant."
        ]
      },
      {
        "title": "Status and next steps",
        "points": [
          "Airframe and full CAD complete; electronics selected and integrated.",
          "Not airborne yet by design: finalizing fail-safe behavior because failure at 300 km/h carries serious risk.",
          "Researching FAA compliance for speeds beyond small-UAS limits and tuning ArduPlane attitude control through differential-thrust mixing."
        ]
      },
      {
        "title": "Propeller selection",
        "points": [
          "The three propeller types serve low-speed tests, everyday operation and top-speed attempts.",
          "A local MATLAB study screens 10 candidates using estimated motor RPM, pitch speed, RPM limits and helical tip Mach.",
          "The study assumes 8S voltage and 10% slip; the build record documents parallel 4S batteries. Its calculated speeds are selection estimates rather than flight-test results."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/javelin-3q.webp",
        "alt": "Javelin VTOL drone three-quarter view showing the ogive nose, swept wings, and four motors",
        "caption": "Printed PPA-CF / PC-FR"
      },
      {
        "src": "assets/cover-javelin.webp",
        "alt": "Javelin front view with four motors in an X and the camera at the nose",
        "caption": "Front / X-config"
      },
      {
        "src": "assets/javelin-nose.webp",
        "alt": "Von Karman ogive nose with the extended pitot tube",
        "caption": "Ogive nose and pitot"
      },
      {
        "src": "assets/javelin-motor.webp",
        "alt": "T-Motor F90 and propeller mounted on the swept wing",
        "caption": "Tractor motor"
      },
      {
        "src": "assets/javelin-rear.webp",
        "alt": "Javelin rear three-quarter showing the swept wing and stabilizers",
        "caption": "Swept wing and tail"
      },
      {
        "src": "assets/javelin-outdoor.webp",
        "alt": "Javelin resting outdoors"
      }
    ]
  },
  ansysCfd: {
    kicker: "Ansys Fluent / PyFluent / CFD automation",
    title: "Agent-based CFD",
    image: "assets/cover-ansys-cfd.webp",
    summary: "Developed a reusable headless Ansys Fluent workflow through PyFluent, using Javelin at a prescribed 300 km/h cruise condition. Replaced a problematic wrap-mesh approach, added critical-setting readback and quality gates, and documented 11 real failures. The package demonstrates a reviewable process; its cases are not validated aerodynamic performance data.",
    highlights: [
      "Turned a completed Javelin VTOL cruise CFD run at 300 kph, Mach 0.245, into reusable agent instructions.",
      "Packaged a system prompt, workflow SOP, PyFluent playbook, failure recovery catalog, quality gates, templates, and verified reference scripts.",
      "Documented 11 real failures, including headless STEP import crashes, wrap-mesh traps, silent far-field key failures, and orphaned MPI processes holding a license seat.",
      "Replaced failed wrap-mesh refinement with a conforming multi-region mesh and one pressure-far-field boundary, preserving CAD fidelity.",
      "Added anti-fabrication gates: read back critical Fluent settings, label coefficients using estimated references as process-validation values, and exclude unverified results from design-grade claims."
    ],
    tools: ["Ansys Fluent 2024 R1", "PyFluent 0.17.1", "Python", "PowerShell", "CFD post-processing", "Quality gates"],
    details: [
      {
        title: "Project goal",
        points: [
          "Tested whether an AI coding agent could run a reviewable CFD workflow in desktop engineering software without a GUI.",
          "The teaching package covers launching Fluent, managing files, monitoring solves, and reporting credibility beyond a single simulation.",
          "The source Javelin VTOL cruise case runs at 300 kph, Mach 0.245; results using estimated references are explicitly labeled process-validation level."
        ]
      },
      {
        title: "Workflow package",
        points: [
          "Includes a system prompt, step-by-step SOP, PyFluent playbook with real 2024 R1 API keys, failure-recovery catalog, quality gates, report templates, and verified reference scripts.",
          "Reference scripts cover solver setup, conforming far-field solve, post-processing images, audit checks, and reporting, helping other agents avoid known failures.",
          "Every stage has a gate: geometry, mesh, solver setup, convergence, y+, force extraction, post-processing, and credibility labeling."
        ]
      },
      {
        title: "Technical breakthrough",
        points: [
          "The initial fault-tolerant wrap mesh ran but lost CAD surface fidelity and resisted reliable headless refinement.",
          "A conforming watertight mesh solved as a multi-region case with one pressure-far-field boundary preserved smooth CAD surfaces and avoided brittle region extraction.",
          "Final setup: compressible ideal-gas physics, k-omega SST, Mach 0.245, and a verified angle-of-attack flow vector."
        ]
      },
      {
        title: "Failure recovery",
        points: [
          "Cataloged 11 failures and fixes: SpaceClaim headless crashes, interactive TUI report loops, premature default convergence, hidden moment report defaults, and report-file liveness traps.",
          "Clean up the entire Fluent process family, including mpiexec and cortex, before relaunching; orphaned MPI processes can hold the license seat.",
          "Treat silent no-op settings as blockers: read back far-field Mach and flow direction, then abort on mismatches."
        ]
      },
      {
        title: "Professional standard",
        points: [
          "Clearly distinguishes process validation from design-grade CFD, making limitations visible in the reported results.",
          "Coefficients using estimated reference area, reference length, or moment center are labeled process-validation values only.",
          "Demonstrates simulation automation, engineering judgment, and agent instruction design through a disciplined CFD process."
        ]
      }
    ],
    gallery: [
      { src: "assets/cover-ansys-cfd.webp", alt: "Ansys Fluent pressure coefficient result on a VTOL drone model", caption: "Conforming Cp result" },
      { src: "assets/ansys-cfd-streamlines.webp", alt: "Velocity streamlines around a VTOL drone CFD model", caption: "Velocity streamlines" },
      { src: "assets/ansys-cfd-mach-plane.webp", alt: "Mach number plane plot around the VTOL drone", caption: "Mach plane" },
      { src: "assets/ansys-cfd-wall-shear.webp", alt: "Wall shear stress contour on the VTOL drone CFD model", caption: "Wall shear stress" },
      { src: "assets/ansys-cfd-20261222/task-list.webp", alt: "AI agent background tasks running a headless Ansys Fluent solve", caption: "Agent orchestration" }
    ]
  },
  seat: {
    "kicker": "Formula SAE / Mk.7 / seat design & fabrication",
    "title": "Mk.7 driver seat",
    "image": "assets/cover-aluminum-seat.webp",
    summary: "Designed and fabricated the 5052-H32 aluminum driver seat for the Mk.7 Formula SAE car. The project connects a perforated pan, back, and folded sides to their cockpit context; in a simulation of about 1 g of straight-line acceleration, 778 N on the back, the back moves by up to 14.3 mm.",
    "highlights": [
      "Designed and fabricated the Mk.7 driver seat.",
      "The Mk.7 seat geometry uses perforated panels and folded sides.",
      "The project gallery brings together the seat CAD, an analysis image, and Mk.7 vehicle context."
    ],
    "tools": [
      "Seat design",
      "Seat fabrication",
      "Cockpit integration"
    ],
    "details": [
      {
        "title": "My role",
        "points": [
          "I designed and made the Mk.7 driver seat.",
          "The work presented here covers the seat’s design and its fabrication for the Mk.7 car."
        ]
      },
      {
        "title": "Geometry and fabrication",
        "points": [
          "The CAD shows a perforated 5052-H32 aluminum seat with folded side panels.",
          "The seat was cut out with a plasma cutter, then bent on a sheet metal bender."
        ]
      },
      {
        "title": "Vehicle context",
        "points": [
          "The Mk.7 cockpit and vehicle photographs show the surrounding chassis and packaging.",
          "Seat geometry, frame clearance, and access are visible together in the project record.",
          "The seat bolts to the chassis at multiple points through weld nuts, an approach carried over from Mk.6 to reduce the tools and handling needed to remove and reinstall it. The multiple bolted points also restrain bending of the sheet and make the seat stronger."
        ]
      },
      {
        "title": "Supporting record",
        "points": [
          "The gallery retains the original seat CAD and support-analysis image as project context.",
          "Simulated at about 1 g of straight-line acceleration, 778 N on the back: the back moves by up to 14.3 mm."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/seat-cad.webp",
        "alt": "CAD model of a Formula SAE driver seat",
        "caption": "Seat CAD"
      },
      {
        "src": "assets/seat-fea.webp",
        "alt": "Seat support finite element analysis result",
        "caption": "Original saved study: 890 N on the back, 15.67 mm at most. The re-run at 778 N, about 1 g, gives 14.3 mm."
      },
      {
        "src": "assets/fsae-mk7-cockpit.webp",
        "alt": "Formula SAE cockpit and driver packaging image",
        "caption": "Cockpit package"
      },
      {
        "src": "assets/fsae-mk7-shop.webp",
        "alt": "Olin Electric Motorsports car in a paddock setting",
        "caption": "Vehicle context"
      },
      {
        "src": "assets/editorial/seat-sheet-20270118/seat-sheet-1800.webp",
        "alt": "CAD model of the Mk.7 seat's bent aluminum sheet on white",
        "caption": "Seat sheet CAD"
      }
    ]
  },
  carbonSeat: {
    "kicker": "Formula SAE / composites / support",
    "title": "Carbon fiber seat",
    "image": "assets/cover-carbon-fiber-seat.webp",
    summary: "Developed and fabricated a Mk.8 carbon cockpit-support shell to address shoulder and hip support, layup practicality, and service access. Used EL2 resin, 20 main plies of 3K 200 g/m² twill, and 5–10 local patch plies. The cured, demolded, and trimmed shell is ready to implement on Mk.8; support and repairability are design objectives.",
    "highlights": [
      "Added a carbon shoulder- and hip-support shell above the seat pan for retention under cornering load.",
      "Chose the carbon-fiber layup for stiffness-to-weight where driver retention mattered more than a metal pan.",
      "Designed shell and bodywork for removal, repair, and reassembly within a race weekend.",
      "Shaped geometry around practical layup and trimming limits.",
      "Used Mk.7 build experience to address Mk.8 cockpit support and service issues."
    ],
    "tools": [
      "Composite layup planning",
      "Carbon fiber",
      "Bodywork DFM",
      "Driver ergonomics",
      "Repairability review",
      "Easy Composites EL2",
      "3K 200 g/m² twill carbon cloth"
    ],
    "details": [
      {
        "title": "Design intent",
        "points": [
          "Targets the upper cockpit, where shoulder retention and upper-body support matter under cornering and other lateral loads.",
          "Uses flanges, support layers, and local stiffness around the driver's torso beyond a flat floor insert.",
          "Accommodates bodywork, harness routing, chassis tubes, and inspection access."
        ]
      },
      {
        "title": "Composite choices",
        "points": [
          "Used Easy Composites EL2 epoxy laminating resin.",
          "The main layup uses 20 plies of 3K, 200 g/m² twill carbon cloth, with another 5–10 plies of small patches for local reinforcement.",
          "Local patches reinforce selected areas; they are not additional full-shell plies."
        ]
      },
      {
        "title": "Manufacturing constraints",
        "points": [
          "Kept geometry compatible with practical layup and trimming, avoiding overcomplicated surfaces that work only in CAD.",
          "Used the Mk.7 build to identify seat support, bodywork, and cockpit service-access problems.",
          "Prioritized stiffness, driver fit, and repairability to justify composite weight and manufacturing effort."
        ]
      },
      {
        "title": "Status",
        "points": [
          "Complete: laid up, cured, and trimmed over the seat mold for the Mk.8 cockpit; gallery shows layup and weave.",
          "Designed for removal, repair, and reassembly within a race weekend, addressing Mk.7 service issues."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/cover-carbon-fiber-seat.webp",
        "alt": "Carbon fiber seat support shell filling the work surface",
        "caption": "Demolded"
      },
      {
        "src": "assets/carbon-seat-layup-interior.webp",
        "alt": "Carbon fiber seat layup around a gray mold",
        "caption": "Male mold"
      },
      {
        "src": "assets/carbon-seat-weave-close.webp",
        "alt": "Close view of the carbon fiber weave over the seat support surface",
        "caption": "Carbon fiber cloth layup"
      },
      {
        "src": "assets/carbon-seat-trimmed-shell.webp",
        "alt": "Trimmed carbon fiber seat support shell after curing",
        "caption": "Trimmed seat"
      }
    ]
  },
  brakeSim: {
    "kicker": "Formula SAE / Brake design / Thermal & structural analysis",
    "title": "FSAE Racecar Brake",
    "image": "assets/editorial/brake-dr-20261005/brakeSim-wide-1800.webp?v=8aba11208295",
    "summary": "Designed a lighter Mk.8 brake rotor around its endurance temperature range. The current version, V3, has 22% less mass and 21% less rotational inertia than Mk.7, with the front rotor predicted to spend 94.2% of the time after three warm-up laps at 350–450°C. Strength over one lap is calculated from test-day results and for the worst case, assuming perfect driving conditions and 2,450 N of downforce at 65 mph, the design target. Worst-case fatigue life: 15 endurance events (22 laps of 1 km each), calculated. Rotors are waterjet-cut, then surface-ground; caliper rebuilding and rear-rotor cooling remain next steps.",
    "highlights": [
      "Reduced the design mass from 1.39 to 1.09 lb and rotational inertia from 11.55 to 9.13 lb·in²: 22% and 21% below Mk.7, respectively.",
      "Predicted 94.2% front-rotor time at 350–450°C after three warm-up laps, exceeding the 80% design target in the simulation.",
      "Connected braking-energy input to speed-dependent convection, radiation and finite conduction paths in a lumped thermal model of the endurance cycle.",
      "Compared cooling behavior with a published FSAE brake study to check radiation and conduction; convection remained outside that validation.",
      "Carried braking heat and pad load into FEA and a fatigue study of the same lap. Based on test-day results, the lowest factor of safety is 2.95; based on the worst case, assuming perfect driving conditions and 2,450 N of downforce, it is 1.19."
    ],
    "tools": [
      "MATLAB",
      "Thermal modeling",
      "Rotor CAD",
      "Structural FEA",
      "Fatigue analysis",
      "Brake-system integration"
    ],
    "details": [
      {
        "title": "Requirements and design objective",
        "points": [
          "Keep the front rotor at 350–450°C for at least 80% of endurance after warm-up, while reducing rotor mass and rotational inertia.",
          "Use simple geometry and retain serviceable Mk.6 hardware where possible. The review requires simultaneous wheel lock and two independent hydraulic circuits.",
          "Pair the rotor with Wilwood BP28 pads, whose 0.47–0.48 target friction coefficient motivates the selected temperature range."
        ]
      },
      {
        "title": "Thermal model and assumptions",
        "points": [
          "Track segments from Michigan 2024 define braking and cooling periods. The design-review temperature plot covers 22 simulated laps.",
          "Separate lumped rotor, paired-pad, hub and caliper nodes store heat. The energy balance includes speed-dependent convection, radiation evaluated in kelvin, and finite conductive links between the components.",
          "The modeled scenario uses on/off braking, no trail braking, no aerodynamic drag and no regenerative braking. These assumptions define the scope of the predicted temperatures."
        ]
      },
      {
        "title": "Mk.7-to-Mk.8 design comparison",
        "points": [
          "The revised perforated, scalloped rotor is specified in ASTM A48 Class 40 cast iron.",
          "Mass falls from 1.39 lb on Mk.7 to 1.09 lb on V3, and rotational inertia from 11.55 to 9.13 lb·in²: 22% and 21% less.",
          "The front-rotor prediction reaches 94.2% time in the 350–450°C band after the three-lap warm-up. The rear rotor remains substantially colder, leaving a separate airflow and thermal-integration issue."
        ]
      },
      {
        "title": "Verification and limits",
        "points": [
          "The review compares cooling curves with Luis Alberto Mora’s 2018 MIT FSAE braking-system study. It uses matching component and material context to check radiation and conduction, with convection explicitly excluded from that validation.",
          "Strength is calculated over one settled lap, braking heat and pad load together, against the 276 MPa tensile strength of the iron, reduced for temperature. Based on test-day results: lowest factor of safety 2.95. Based on the worst case, assuming perfect driving conditions and 2,450 N of downforce at 65 mph, the design target: 1.19.",
          "The worst-case margin is small and depends on how hard the car brakes.",
          "The fatigue study counts the stress history of the worst-case lap to the first crack. Worst-case fatigue life: 15 endurance events (22 laps of 1 km each), against a goal above three. Calculated, not measured."
        ]
      },
      {
        "title": "Fabrication and next steps",
        "points": [
          "Rotors are waterjet-cut, then surface-ground. The retained calipers still have to be rebuilt.",
          "Inspect the Mk.6 brake-line hardware for reuse and complete line routing and service access.",
          "Resolve the cold rear-rotor condition with the aerodynamics team. Vehicle measurements would then test the modeled thermal behavior."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/home-20270107/brake-rotor-1400.webp",
        "alt": "V3 brake rotor seen at an angle: a wavy rim, 60 round holes in three sizes and six open pockets",
        "caption": "V3 rotor design"
      },
      {
        "src": "assets/brake-figures-20261005/energy-balance.png",
        "alt": "Original energy-balance equation relating heat input, convection, radiation and conduction to temperature change",
        "caption": "Rotor energy balance"
      },
      {
        "src": "assets/brake-dr-20261005/slide32-image3.png",
        "alt": "Full thermal figure embedded in the review, with front and rear rotor histories and final-lap comparison",
        "caption": "Thermal prediction for the design review rotor · full figure"
      },
      {
        "src": "assets/brake-v3-maps-20270108/strength-test-day.webp",
        "alt": "Factor of safety on the front of the V3 rotor, based on test-day results: mostly blue, 6 or more; lowest 2.95 at a pocket corner",
        "caption": "Based on test-day results: factor of safety, lowest 2.95"
      },
      {
        "src": "assets/brake-v3-maps-20270108/strength-worst-case.webp",
        "alt": "Factor of safety on the front of the V3 rotor, based on the worst case, same scale: green to red round the pockets; lowest 1.19 at a pocket corner",
        "caption": "Based on the worst case (perfect driving, 2,450 N of downforce): factor of safety, lowest 1.19"
      },
      {
        "src": "assets/brake-v3-maps-20270108/life-worst-case.webp",
        "alt": "Worst-case fatigue life on the front of the V3 rotor, log scale: green to red round the pockets, mostly blue outside them; shortest at a pocket corner",
        "caption": "Worst-case fatigue life: 15 endurance events, each 22 laps of 1 km (perfect driving, 2,450 N of downforce)"
      },
      {
        "src": "assets/brake-dr-20261005/slide32-image2.png",
        "alt": "Mk.7 baseline rotor with a circular perimeter and earlier perforation pattern",
        "caption": "Mk.7 baseline geometry"
      },
      {
        "src": "assets/brake-dr-20261005/slide31-image1.png",
        "alt": "Published MIT rotor cooling curves and exponential fits reproduced in the design review",
        "caption": "MIT cooling-curve reference"
      }
    ],
    "sources": [
      {
        "label": "Brake design review · slides 23–35",
        "href": "https://docs.google.com/presentation/d/1orhUsJPe5ssAuhbjYn1FMEqdGCs8-4Xmxa8L9I7TWK0/edit#slide=id.h1c191cab97b816b8_0_0"
      }
    ]
  },
  jacket: {
    "kicker": "Olin Mechanical Design / Wearable cooling",
    "title": "jA/Cket cooling module",
    "image": "assets/editorial/jacket-20261223/jacket-wide-1800.webp",
    "summary": "A backpack module built to cool the air blown into a jacket: four Peltier modules (flat electric heat pumps) and a water loop that carries their heat away. The heatsink on their cold side cooled by 17°C in about 6 minutes on a measured 96 W.",
    "highlights": [
      "Led the cooling module in a team of four, from concept to test.",
      "Built a thermal model of a PC liquid cooler and validated it on a real one; with assumed values, it then helped to size the jacket’s water loop.",
      "Machined the waterblock and sealed it with an O-ring; no leak was seen.",
      "Measured 96 W in the full-loop test, against a limit of 120 W."
    ],
    "tools": [
      "SolidWorks",
      "MATLAB",
      "CNC milling",
      "Waterjet cutting",
      "Soldering"
    ],
    "details": [
      {
        "title": "Tests",
        "points": [
          "Cold heatsink: 23°C at the start, below 7°C from minute 4 to the end at 6.5 minutes.",
          "Electrical power: 96 W, measured, against a limit of 120 W.",
          "Leakage: none was seen in any orientation tried.",
          "Run time: about 40 minutes, as the team reported it.",
          "Air from 30 to 20°C: open."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/jacket-20261224/module-close.webp",
        "alt": "The cooling module: a waterblock on top, clear water hoses, a small pump, a metal divider and a black radiator with two white fans, all on a wood board."
      },
      {
        "src": "assets/jacket-20261223/module-on-its-board.webp",
        "alt": "Render of the cooling module lying on a wood board, seen from the outlet side: the round red outlet in front, the aluminum waterblock with two clear hoses, a small pump, and the radiator with two white fans behind a metal divider.",
        "caption": "The assembled cooling module, as designed."
      },
      {
        "src": "assets/jacket-20261223/waterblock-apart.webp",
        "alt": "Exploded waterblock: a plate with two ports, a round seal, a base with 16 straight channels, and four square Peltier modules below it.",
        "caption": "Cover, O-ring, base and four Peltier modules, in order. The groove gives the round O-ring its square shape."
      },
      {
        "src": "assets/jacket-20261223/water-and-air.webp",
        "alt": "The module with one line, labeled Water, from radiator to pump to waterblock and back, and one line, labeled Air, up from the lower fan, along the cold fins and out to the left. Two arrows, labeled Warm air, leave the radiator on the right.",
        "caption": "Water carries the heat to the radiator; a separate fan blows air along the cold fins to the outlet."
      },
      {
        "src": "assets/jacket-20261223/width-before-after.webp",
        "alt": "Two views of the module at the same scale; in the second the cold-side fan sits below the fins and the module is narrower.",
        "caption": "371 mm wide before, 310 mm after, in the CAD."
      },
      {
        "src": "assets/jacket-20270116/model-before-after-correction.svg",
        "alt": "Chart of one processor at four power settings, logged at 76, 121, about 242 and about 265 W: measured 44, 52, 75 and 94°C; raw model 45.5, 60.1, 101.7 and 117.8°C; corrected by 2, 9, 28 and 27°C, it gives 43.5, 51.1, 73.7 and 90.8°C.",
        "caption": "One processor at four power settings: highest average core temperature, with the model before and after one fixed correction per run."
      },
      {
        "src": "assets/jacket-20270118/thermometer-at-the-outlet.webp",
        "alt": "Render of an infrared thermometer pointing into the module’s round outlet; a thin line runs from it to a small ring on the cold heatsink inside.",
        "caption": "How the temperature was read: an infrared thermometer aimed through the outlet at the cold heatsink. Schematic."
      },
      {
        "src": "assets/jacket-20261224/cold-heatsink-temperature.svg",
        "alt": "Line falling from 23.0°C at the start to 6.6°C at 4 minutes, a low of 5.2°C at 5 minutes and 5.5°C at 6.5 minutes.",
        "caption": "Cold heatsink temperature, read by infrared thermometer in the full-loop test."
      }
    ]
  },
  scanner: {
    kicker: "LiDAR / motion control / data capture",
    title: "LiDAR scanner",
    image: "assets/scanner-live-7.webp",
    summary: "Co-built a two-week LiDAR scanner, replacing a less accurate pan/tilt concept with Cartesian gantry motion. Calibrated TFmini-S readings at 14 distances, selected its stable range, and reduced electrical noise. The integrated system captured 2,206 readings over 140 × 165 mm; distance-calibration error was below roughly 3% in the stable range.",
    highlights: [
      "Calibrated at 14 known distances, reducing stable-range error below 3 percent beyond roughly 30 cm.",
      "Captured 2,206 measurements over a 140 mm by 165 mm area of a small test object.",
      "Designed the circuit; owned LiDAR calibration and gantry mechanism design with a teammate.",
      "Built around Arduino Nano ESP32, DRV8825 drivers, NEMA 17 steppers, 12 V supply, and an emergency stop.",
      "Replaced a less accurate servo pan/tilt concept with a gantry for repeatable scan coordinates.",
      "Reduced sensor power-supply noise through shielding, copper foil, and wiring changes."
    ],
    tools: ["Arduino Nano ESP32", "TFmini-S LiDAR", "MATLAB Curve Fitter", "Python", "DRV8825", "NEMA 17"],
    details: [
      {
        title: "Role and system",
        points: [
          "Designed and assembled the gantry, calibrated TFmini-S LiDAR, and designed and built the Arduino Nano ESP32 electrical system.",
          "Raster motion pairs each distance reading with carriage position to plot the object's digital outline.",
          "Worked with a teammate on repeatable motion and clean sensor data."
        ]
      },
      {
        title: "Calibration",
        points: [
          "Measured 14 known distances with a ruler and fitted a LiDAR correction curve in MATLAB Curve Fitter.",
          "Readings below about 30 cm were less stable, so sensor placement used the more reliable range.",
          "Calibration reduced stable-range error below roughly 3 percent at the intended object distance."
        ]
      },
      {
        title: "Electrical and EMI control",
        points: [
          "Used a 12 V, 12.5 A motor supply, DRV8825 drivers, motor-rail capacitors, and fan cooling.",
          "Emergency stop cuts motor voltage while keeping Arduino logic alive, preserving state during safer testing.",
          "Wrapped the PETG enclosure in copper foil as shielding, and shielded the LiDAR wiring, to reduce power-supply and motor noise."
        ]
      },
      {
        title: "Mechanical and motion logic",
        points: [
          "Built Y-axis motion with dual M8 lead screws and guide rods; belt-driven X axis uses 1/16 microstepping.",
          "Homed against physical limit switches to establish carriage coordinates before scanning.",
          "Captured 2,206 raster-scan LiDAR points, integrating motion, sensing, calibration, and data visualization."
        ]
      }
    ],
    gallery: [
      { src: "assets/scanner-live-7.webp", alt: "Physical gantry-based 3D scanner prototype", caption: "LiDAR scanner" },
      { src: "assets/scanner-live-5.webp", alt: "CAD model of the gantry-based 3D scanner", caption: "Gantry CAD" },
      { src: "assets/scanner-live-1.webp", alt: "LiDAR calibration curve and formula", caption: "Calibration curve" },
      { src: "assets/scanner-live-2.webp", alt: "LiDAR percentage error before and after calibration", caption: "Calibration result" },
      { src: "assets/scanner-live-3.webp", alt: "3D scanner wiring diagram", caption: "Electrical architecture" },
      { src: "assets/scanner-live-4.webp", alt: "TFmini-S LiDAR sensor and voltage converter", caption: "Sensor package" },
      { src: "assets/scanner-live-6.webp", alt: "Scanned Mercedes-style object and resulting scan plot", caption: "Scan output" }
    ]
  },
  formlabs: {
    kicker: "2.5-day hardware sprint",
    title: "Smelly",
    image: "assets/cover-perfume-dispenser.webp",
    summary: "Designed and fabricated the gantry and linear actuators for Smelly, a six-fragrance perfume-mixing prototype built in 2.5 days. Compared lead-screw and rack-and-pinion concepts and used resin/FDM printing for rapid integration. Sustained operation overheated the stepper lead-screw actuator, making runtime and thermal behavior part of the next design decision.",
    highlights: [
      "Built in 2.5 days around a digital scent profile and six fragrance bases.",
      "Designed and fabricated the custom gantry plus linear actuator mechanisms.",
      "Compared stepper lead-screw and rack-and-pinion actuators under hackathon time pressure.",
      "Fabricated quickly with Formlabs Form 4 and Bambu Lab P1S printers.",
      "Diagnosed continuous-duty lead-screw actuator overheating to inform actuator selection."
    ],
    tools: ["Raspberry Pi", "Formlabs Form 4", "Bambu Lab P1S", "Lead screw actuator", "Rack and pinion", "Rapid prototyping"],
    details: [
      {
        title: "Role and product concept",
        points: [
          "Worked with Team Scent-A-Tubbies on Smelly, an automated vending machine mixing perfume from digital scent profiles.",
          "Owned mechanical gantry and linear actuator design/fabrication; teammates integrated software and dispensing.",
          "Required motion between six fragrance bases and physical dispensing actuation within the short sprint."
        ]
      },
      {
        title: "Motion architecture",
        points: [
          "Designed a compact Raspberry Pi-controlled gantry to index the dispenser between fragrance bottles.",
          "Created stepper lead-screw and rack-and-pinion actuator concepts.",
          "Planned printing, assembly, and debugging to leave time for full-machine integration."
        ]
      },
      {
        title: "Fabrication constraints",
        points: [
          "Used Formlabs Form 4 and Bambu Lab P1S printing to balance fine-detail resin parts with faster FDM iteration.",
          "Prioritized motion-critical tolerances over details that would not affect the demo.",
          "Balanced ideal mechanisms against hardware that could be built within the day."
        ]
      },
      {
        title: "Failure and learning",
        points: [
          "Sustained operation overheated the stepper lead-screw actuator, exposing duty-cycle and thermal-management issues.",
          "Actuator selection must account for runtime alongside force, stroke, and CAD packaging.",
          "The team's recorded lessons include checking the BOM for part availability and compatibility, watching for interference within complex mechanisms, and focusing on the key features of a minimum viable product rather than getting stuck on minor issues."
        ]
      }
    ],
    gallery: [
      { src: "assets/cover-perfume-dispenser.webp", alt: "Automated perfume dispenser prototype with gantry and fragrance bottles", caption: "Integrated prototype" },
      { src: "assets/formlabs-smelly-actuator.webp", alt: "Wiring and actuator system for perfume dispenser", caption: "Actuator wiring" },
      { src: "assets/formlabs-smelly-table.webp", alt: "Perfume dispenser test setup with gantry and fragrance bases", caption: "Dispensing test" },
      { src: "assets/formlabs-smelly.webp", alt: "Smelly automated perfume dispenser close-up", caption: "Final presentation" }
    ]
  },
  vineRobot: {
    kicker: "Olin Vine Robotics Lab / pressure vessel / 2026",
    title: "Vine everting robot",
    image: "assets/cover-vine-robot.webp",
    gallery: [
      { src: "assets/vine-body-3partition.webp", alt: "The reinforced vine robot in the shop everting a large three-partition vine body across the bench", caption: "3-partition body everted" },
      { src: "assets/vine-body-stick.webp", alt: "The reinforced vine robot everting a stick-reinforced vine body, its bamboo rods visible along the length", caption: "Stick-reinforced body" },
      { src: "assets/vine-test-rig.webp", alt: "The deformation test rig: timber frame on adjustable feet with vertical guide rods, a load shape over the pressurised vine body, and the robot outlet at right", caption: "Deformation test rig" },
      { src: "assets/vine-robot-built.webp", alt: "The first build of the vine everting robot: transparent polypropylene pressure vessel with a bolted printed lid, bolted outlet flange and a vine body everted through the outlet", caption: "First build" },
      { src: "assets/vine-lid-exploded.webp", alt: "Exploded CAD view of the lid assembly: motor, printed lid, TPU gasket and the flange-gripping lid mount with its bolt ring", caption: "Lid assembly" },
      { src: "assets/vine-outlet-exploded.webp", alt: "Exploded CAD view of the vine outlet with its cross-section converter, gasket and bolt ring", caption: "Outlet + converter" },
      { src: "assets/vine-reinforced-cad.webp", alt: "CAD of the reinforced robot with aluminium plates on every face and three C-shaped steel brackets", caption: "Reinforced build" },
      { src: "assets/vine-fea-saved-20261205/vine-fea-displacement.webp", alt: "FEA displacement result on the reinforcement structure, peaking at 1.475 mm", caption: "FEA — 1.475 mm peak" },
      { src: "assets/vine-fea-saved-20261205/vine-fea-von-mises.webp", alt: "FEA von Mises stress detail on the reinforcement, peaking at 119.5 MPa", caption: "FEA — 119.5 MPa" },
    ],
    spec: {
      meta: [
        ["Role", "Research assistant"],
        ["Term", "May – Aug 2026"],
      ],
      stats: [
        ["5 psi", "Design pressure"],
        ["45", "Experiment runs"],
      ],
    },
    summary: "Built an eversion platform for three soft-vine body geometries and frequent specimen changes. Initial testing reached 1.2 psi with deformation and connection failures, prompting aluminum and steel reinforcement. The reinforced vessel is designed for 34 kPa (5 psi), backed by FEA rather than a 5 psi pressure test: about 3.3× the 1.5 psi maximum working pressure. The platform supported a 45-run experiment with directly measured contact force.",
    highlights: [
      "Bolted the lid against the underside of the pail flange with 39 Grade 12.9 M4x30 bolts, carrying the ~2,304 N (518 lbf) blow-off load in tension instead of a snap fit.",
      "Printed TPU 85A gaskets (0.5-3 mm) for five seal families; the soft durometer conforms to FDM layer lines under bolt preload, making the printed vessel sealable.",
      "Used a fixed outlet with swappable cross-section converters, making new vine geometry a one-part change instead of a rebuild; the outlet also stiffens the cut side wall.",
      "A spool holder transfers vine tension and spool weight from the motor shaft to a bearing; a flexible coupling absorbs misalignment.",
      "First test held 1.2 psi versus a 0.71 psi thin-wall hand calculation; failures progressed from coupler to vine-to-spool joint, then leaks.",
      "Reinforced all four faces with 6061 plate, an aluminum lid, and three C-shaped A36 brackets. FEA at 500 lbf per face (5.8 psi): 1.475 mm peak deformation, 119.5 MPa peak stress.",
      "Ran a 45-test factorial: three body types (circular, 3-partition, stick-reinforced), two load shapes, three pressures, and two loads.",
    ],
    tools: [
      "SolidWorks",
      "FEA (SolidWorks Simulation)",
      "FDM printing (PETG / TPU 85A)",
      "Instron 3345",
      "ASTM D882",
      "Aluminum + A36 fabrication",
      "Pressure testing",
      "3D scanning",
    ],
    details: [
      {
        title: "Role and requirements",
        points: [
          "Full-time summer research assistant, Olin Vine Robotics Lab (May - Aug 2026); owned the robot everting vine bodies for cross-section deformation experiments.",
          "Targets: a 34 kPa (5 psi) design pressure, a 3.33 factor of safety over the 10.3 kPa (1.5 psi) maximum working pressure; accept up to 571 mm (22.5 in) body circumference; swap bodies for more than 15 daily trials.",
          "Required three cross-sections (circular, 3-partition, stick-reinforced) and enough transparency to debug eversion faults externally.",
        ],
      },
      {
        title: "Pressure vessel and sealing",
        points: [
          "Selected a stock transparent 19 L (5 gal) polypropylene pail with 1.4 mm walls: the shop's sheet metal tooling and budget ruled out a precise custom metal vessel, while flat sides supported component mounts.",
          "The stock snap lid could neither seal nor support the motor and drive shaft. A custom PETG lid and mount grip behind the pail flange; the mount was later welded to the flange for airtightness.",
          "FDM-printed TPU 85A gaskets replace hand-cut seals to match each joint's geometry precisely; compared with machined faces, printed joints demand greater attention to stiffness and bolt count.",
          "On the lab's high-pressure air system, the earlier printed jar prototype extended at 3 psi and retracted at 2 psi, with slight buckling on retraction. Its TPU gasket sealed well, but the prototype had air-tightness problems and the hot glue holding the spool mount failed, so the team used bolted joints with TPU gaskets instead of hot glue on the pail build.",
        ],
      },
      {
        title: "Outlet and drivetrain",
        points: [
          "The hand-cut outlet is the robot's highest-stress region. It mounts from inside with wide flanges to increase both sealing contact area and area moment of inertia.",
          "Converters bolt to the fixed outlet through separate TPU gaskets, accommodating all three body types.",
          "Uneverted bodies wind onto an internal spool on two flanged ball bearings, DC-motor-driven through a McMaster 6133N114 flexible coupling and 8 mm steel shaft.",
          "A black fabric strip ties each body's inner end to the internal spool, so turning the spool retracts or extends the vine.",
        ],
      },
      {
        title: "Test, failure, reinforcement",
        points: [
          "Before the pail, the team built a printed PLA prototype around a food jar to try the swappable-converter idea. Its stick-reinforced test body matched the jar's 154 x 60 mm maximum outlet, but it folded to 225 mm wide (184 mm estimated) against the 171 mm the spool could take, so it would not wind onto the spool. The preferred fix was a larger vessel rather than a smaller body.",
          "Lab high-pressure testing: the pail held 1.2 psi, about 1.7 times the 0.71 psi at which a thin-wall hand calculation predicted wall yield, with significant deformation, TPU coupler decoupling, vine-to-spool connection failure, and minor leaks. The design notes attribute the gap to ignoring the pail's corner curvature and the lid's added stiffness. Even so, the stock pail reached only about a quarter of the 5 psi design pressure. That set the reinforcement strategy: external structure carries the pressure load, and the polypropylene wall only seals.",
          "Leaks were repaired by PLA welding. The reinforcement uses four 6.35 mm 6061-T6 plates, 190 x 292 mm on each side, 152 x 292 mm on the back and 206 x 249 mm on the bottom, plus an aluminum replacement lid. PETG connectors with heat-set inserts tie the plates to three C-shaped A36 brackets that close the load path; most of the reinforcement parts were waterjet-cut. Open cutouts preserved debugging visibility.",
          "The SolidWorks static study modeled the reinforcement structure alone, without the pail or lid and with the top open, on a 218,429-node mesh. Separate studies were run on the two bracket designs and the spool; of those, the first bracket was the weakest. Reinforcement FEA at 500 lbf per face (5.8 psi): 1.475 mm maximum deformation and 119.5 MPa maximum stress. This FEA backs the 5 psi design pressure; the reinforced vessel has not been pressure-tested at 5 psi.",
        ],
      },
      {
        title: "The experiment it runs",
        points: [
          "Full factorial: 3 body types x 2 load shapes x 3 pressures x 2 loads = 36 loaded conditions, plus 9 unloaded baselines, for 45 runs.",
          "The three bodies were made from single-side TPU-coated fabric joined with heat-sealed seams. The trial log records unloaded reference heights of 105 mm for the circular body, 80 mm for the three-chamber partitioned body and 82 mm for the stick-reinforced body.",
          "The rig uses four 10 mm steel rods, eight linear bearings, and a dovetail connector for quick load-shape swaps. A 0.01 kg scale directly beneath the vine measures actual force, since rod-bearing friction makes applied weight a poor proxy for the load reaching the body.",
          "For setup, the robot was laid on its side, its outlet axis shimmed level with 1/4 in aluminum stock, and the rig leveled on its four adjustable feet. Each trial tared the scale with the plate and unloaded body in place, loaded to the target, scanned the body, and logged its height and any collapse or metastable behavior.",
          "Two-stage regulation reduces 862 kPa (125 psi) shop air to a 34 kPa outlet gauge. The air line was switched to semi-stiff tubing to avoid leaks, and a Honeywell 0-5 psi gauge-pressure sensor on the lab's controller shield gave a pressure readout; each trial waited for that reading to settle before loading. Creality scans capture deformed geometry for comparison with the prediction model.",
        ],
      },
      {
        title: "Feeding the model",
        points: [
          "Measured membrane and rod bending stiffness on an Instron as direct model inputs, rather than using literature values; see the material property testing case study.",
        ],
      },
    ],
  },
  materialTest: {
    "kicker": "Olin Vine Robotics Lab / Instron / 2026",
    "title": "Material property testing",
    "image": "assets/cover-material-test.webp",
    "gallery": [
      {
        "src": "assets/cover-material-test.webp",
        "alt": "Engineering stress against extension over the first 25 mm for TD, MD and 45 degree fabric plus LDPE, each specimen drawn faintly behind its group mean",
        "caption": "Stress vs extension, 0–25 mm"
      },
      {
        "src": "assets/material-instron-frame.webp",
        "alt": "The Instron 3345 single-column test frame with its tensile grips and control panel",
        "caption": "Instron 3345"
      },
      {
        "src": "assets/material-specimen-td.webp",
        "alt": "Digital caliper measuring the width of a transverse-direction fabric specimen labelled TD-1 in the grips",
        "caption": "TD specimen"
      },
      {
        "src": "assets/material-specimen-md.webp",
        "alt": "Digital caliper measuring a machine-direction fabric specimen labelled MD-1",
        "caption": "MD specimen"
      },
      {
        "src": "assets/material-specimen-45.webp",
        "alt": "Digital caliper measuring a 45 degree fabric specimen labelled 45-1",
        "caption": "45° specimen"
      },
      {
        "src": "assets/material-specimen-ldpe.webp",
        "alt": "Digital caliper measuring an LDPE film specimen labelled LDPE-1",
        "caption": "LDPE specimen"
      },
      {
        "src": "assets/material-bending-fixture.webp",
        "alt": "A bamboo rod deflected between the outer supports of the flexure fixture during a bending test",
        "caption": "Bamboo in the fixture"
      },
      {
        "src": "assets/material-stress-extension-full.webp",
        "alt": "Engineering stress against extension over the full test range for every specimen group",
        "caption": "Full extension range"
      },
      {
        "src": "assets/material-stress-strain-md.webp",
        "alt": "Engineering stress-strain curves for the machine-direction fabric specimens",
        "caption": "MD stress–strain"
      },
      {
        "src": "assets/material-stress-strain-ldpe.webp",
        "alt": "Engineering stress-strain curves for the LDPE film specimens",
        "caption": "LDPE stress–strain"
      },
      {
        "src": "assets/material-tensile-summary.webp",
        "alt": "Bar chart of engineering tensile modulus with error bars for the fabric in TD, MD and 45 degrees plus LDPE film",
        "caption": "Tensile summary"
      },
      {
        "src": "assets/material-modulus-polar.webp",
        "alt": "Polar plot of the measured directional Young's modulus of the TPU-coated fabric, stiffest along the weave axes and minimum near 46 degrees",
        "caption": "Directional modulus"
      },
      {
        "src": "assets/material-bending-fits.webp",
        "alt": "Force-deflection curves for all eleven bamboo samples in three-point bending",
        "caption": "Force–deflection, 11 rods"
      },
      {
        "src": "assets/material-bending-summary.webp",
        "alt": "Historical per-rod EI and E plot; the modulus calculation requires a diameter-convention recheck",
        "caption": "Original EI / E calculation"
      }
    ],
    "spec": {
      "meta": [
        [
          "Role",
          "Research assistant"
        ],
        [
          "Standard",
          "ASTM D882"
        ]
      ],
      "stats": [
        [
          "30",
          "Tensile specimens"
        ],
        [
          "11",
          "Bending tests"
        ]
      ]
    },
    summary: "Measured stiffness inputs for the Olin Vine Robotics Lab using 30 membrane tensile specimens and 11 bamboo rods on an Instron 3345. Adapted the setup to available grips, characterized fabric directionality, and fitted rod force–deflection data. Measured rod stiffness supports EI = 0.672 ± 0.063 N·m²; the historical rod modulus requires a diameter-convention recheck.",
    "highlights": [
      "Tested TPU-coated fabric in three directions because its weave is orthotropic: MD 76.30 +/- 3.08 MPa, TD 69.89 +/- 2.47 MPa, 45 deg 41.78 +/- 0.99 MPa; LDPE film measured 100.96 +/- 5.00 MPa.",
      "Every tensile group's scatter was about 5% of its mean or less; on-axis fabric fits reached R2 0.992 (MD) and 0.993 (TD).",
      "The 45 deg modulus is ~55% of MD, indicating shear-governed off-axis response. Three measurements determine the plane-stress compliance model, with a minimum near 46 deg.",
      "Three-point bending on 11 rods: 81.7 +/- 7.7 N/mm stiffness and EI = 0.672 +/- 0.063 N.m2; every fit exceeded R2 0.999.",
      "Adapted gauge length to available grips: 100 mm versus 250 mm nominal, with crosshead speeds following the standard's strain-rate rule."
    ],
    "tools": [
      "Instron 3345 (5 kN)",
      "ASTM D882",
      "Three-point bending",
      "Orthotropic modelling",
      "Least-squares fitting",
      "Data analysis"
    ],
    "details": [
      {
        "title": "Why measure it at all",
        "points": [
          "The lab's cross-section prediction model takes vine membrane and bamboo rod bending stiffness directly, so using literature values would propagate those assumptions into every prediction.",
          "Vine bodies use single-side TPU-coated fabric or LDPE film; reinforced bodies add bamboo rods, requiring three separate material characterizations."
        ]
      },
      {
        "title": "Membrane tension, ASTM D882",
        "points": [
          "30 specimens: 7 machine-direction, 7 transverse, 8 at 45 deg for fabric, plus 8 LDPE, which showed no directional dependence in pilot testing.",
          "Widths: 23.6-25.4 mm within the standard's 5.0-25.4 mm range. Thickness: fabric 0.19-0.22 mm, LDPE 0.10-0.11 mm. Conditioned and tested at 23 +/- 2 C, 50 +/- 10 % RH.",
          "Standard strain-rate rule: 12.5 mm/min for fabric to 20% strain, 50 mm/min for LDPE to 200 mm. Modulus uses least-squares fitting of the initial linear region."
        ]
      },
      {
        "title": "Orthotropic model of the fabric",
        "points": [
          "The plane-stress orthotropic compliance relation converts three measured moduli into a full directional curve, rather than three isolated values.",
          "Solving the plane-stress orthotropic relation through the three measured mean moduli gives 1/E(θ) = cos⁴θ/(76.30 MPa) + sin⁴θ/(69.89 MPa) + (0.0683 MPa⁻¹) sin²θ cos²θ, with θ measured from the machine direction. Three directions fix only the combined coupling term (2S₁₂ + S₆₆), not S₁₂ and S₆₆ separately, but that is enough to give the uniaxial modulus at any in-plane angle.",
          "Fabric model inputs: MD maximum 76.3 MPa, TD 69.9 MPa, and minimum near 41.8 MPa at about 46 deg.",
          "Lower fit quality at 45 deg and for LDPE (R2 0.967 and 0.950) reflects mild curvature in the fit window, limiting confidence in those moduli."
        ]
      },
      {
        "title": "Rod bending",
        "points": [
          "No bending standard covers a 0.25 in wood rod. The repeatable setup uses a 73.37 mm support span, 12.5 mm/min crosshead, and 11 rods selected for straightness from the supplied batch.",
          "Fitted each force-deflection curve's initial linear region, roughly 1.3-1.8 mm travel, then converted stiffness to EI using the simply-supported central-load relation.",
          "EI is the model input and primary result; derived modulus is reported only for comparison."
        ]
      },
      {
        "title": "Bamboo specimen geometry",
        "points": [
          "The recorded 5.79–6.33 mm dimensions are bamboo-rod diameters.",
          "The original per-rod plot is retained as a historical calculation. Its E values require a diameter-convention recheck; no corrected modulus is claimed here. The measured force–deflection stiffness and derived EI do not depend on that cross-section convention."
        ]
      }
    ]
  },
  aura: {
    "kicker": "Autonomous luggage robot / swerve drive / 2025",
    "title": "AURA swerve drive",
    "image": "assets/aura-swerve.jpeg",
    "scrub": {
      "base": "assets/aura_explode/frame_",
      "count": 60
    },
    "spec": {
      "meta": [
        [
          "Role",
          "Mechanical Engineer"
        ],
        [
          "Process",
          "Waterjet · TIG weld"
        ]
      ],
      "stats": [
        [
          "About 400 lb",
          "Tested payload"
        ],
        [
          "18:80",
          "Steer ratio"
        ]
      ]
    },
    summary: "Designed and fabricated the front-wheel swerve mechanics for Project AURA, targeting a 200 lb payload. Independent steering, chain reductions, MY1016Z drive motors, and A36 mounts were revised to address interference and chain skipping. The robot carried a race car and its driver, about 400 lb together, in testing; slower steering remained a tradeoff of the revised step setting.",
    "highlights": [
      "Owned mechanical swerve-drive design for an initial 200 lb payload target; the robot carried a race car and its driver, about 400 lb together, in testing.",
      "Combined drive and steering in two front modules to preserve maneuverability.",
      "Used Ackermann-aware independent steering to reduce scrub and improve turning under heavy load.",
      "Packaged MY1016Z 24 V DC motors with a 9:16 sprocket ratio for loaded traction and acceleration.",
      "Used NEMA 23 steppers and an 18:80 sprocket reduction at each front wheel to prioritize steering torque.",
      "Fabricated 0.25 in A36 mild-steel wheel housings and motor mounts using OMAX waterjet cutting, TIG welding, and corrosion-control paint."
    ],
    "tools": [
      "Swerve drive",
      "Ackermann steering",
      "Chain drive",
      "NEMA 23 stepper motors",
      "MY1016Z 24 V DC motors",
      "A36 steel",
      "Waterjet",
      "TIG welding"
    ],
    "details": [
      {
        "title": "Swerve-drive responsibility",
        "points": [
          "My contribution centered on front-wheel swerve drive mechanics, not the full autonomy stack.",
          "The original payload target was 200 lb; in an extreme test the robot drove with a race car and its driver, about 400 lb together.",
          "Combining drive and steering in the front modules created a compact packaging challenge: motors, sprockets, shafts, chains, bearings, and mounts all had to fit around each wheel."
        ]
      },
      {
        "title": "Steering geometry and actuation",
        "points": [
          "The two front wheels steer independently to approach Ackermann behavior, reducing wheel scrub when turning under load.",
          "Each NEMA 23 stepper drives an 18:80 sprocket reduction, trading steering speed for torque under load.",
          "Steering-motor placement constrained the design: moving motors toward the robot's center increased sprocket spacing and helped reduce chain skipping."
        ]
      },
      {
        "title": "Drive and load path",
        "points": [
          "Two MY1016Z 24 V DC motors and a 9:16 sprocket ratio target roughly 1 m/s^2 acceleration under payload.",
          "LPD3806 encoders on 3/8 in front wheel shafts were intended to provide speed and displacement feedback. At full wheel speed the Raspberry Pi missed encoder pulses, so measured distance and speed undercounted; the team's conclusion was that each encoder needs a dedicated hardware counter or real-time microcontroller.",
          "The drivetrain uses heavy-duty solid rubber wheels, eight bearings across the wheel assemblies, and steel shafts with redundancy for expected load cases. Solid rubber wheels were chosen so the loaded robot carries no puncture risk."
        ]
      },
      {
        "title": "Fabrication and iteration",
        "points": [
          "Used 0.25 in A36 mild steel for strong, weldable wheel housings and motor mounts suited to shop fabrication.",
          "OMAX-waterjetted, TIG-welded, and spray-painted the parts for corrosion protection.",
          "The hardest packaging issue was fitting chains, sprockets, wheels, mounts, and drive hardware without steering interference; testing spacers and shortening mounting hardware resolved it."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/aura-swerve.jpeg",
        "alt": "AURA front-wheel swerve drive system showing independent steering wheel modules",
        "caption": "Swerve drive system"
      },
      {
        "src": "assets/aura-chain-tensioner.jpeg",
        "thumbnail": "assets/gallery-previews/aura-chain-tensioner-640.webp",
        "alt": "AURA steering chain tensioner and sprocket package",
        "caption": "Steering chain package"
      },
      {
        "src": "assets/aura-swerve-mount.jpeg",
        "thumbnail": "assets/gallery-previews/aura-swerve-mount-640.webp",
        "alt": "AURA waterjet and welded swerve mount fabrication",
        "caption": "A36 steel mount"
      },
      {
        "src": "assets/aura-motor.png",
        "alt": "MY1016Z 24 volt DC motor used for the AURA drive system",
        "caption": "Drive motor"
      },
      {
        "src": "assets/aura-wheels-bearing-shaft.jpeg",
        "thumbnail": "assets/gallery-previews/aura-wheels-bearing-shaft-640.webp",
        "alt": "AURA wheel, bearing, and shaft hardware",
        "caption": "Wheel and shaft"
      },
      {
        "src": "assets/aura-rotary-encoder.jpeg",
        "thumbnail": "assets/gallery-previews/aura-rotary-encoder-640.webp",
        "alt": "AURA rotary encoder mounted to wheel shaft",
        "caption": "Encoder feedback"
      },
      {
        "src": "assets/aura-battery.jpeg",
        "alt": "AURA 24 volt LiFePO4 battery",
        "caption": "Power package"
      },
      {
        "src": "assets/aura-system-diagram.png",
        "thumbnail": "assets/gallery-previews/aura-system-diagram-640.webp",
        "alt": "AURA system diagram with Raspberry Pi, sensors, and front wheel drive modules",
        "caption": "System context"
      }
    ]
  },
  lineFollower: {
    kicker: "Robotics / compact embedded build",
    title: "LineFollower robot",
    image: "assets/line-follower-cover.webp",
    summary: "Built and iterated a two-week line-following robot in two generations around an Arduino Mega and 14 reflectance channels. Switched from 4 mm to 8 mm sensor pitch, revised feedback control, and reduced mass from 428 g to 284 g before the tail ballast. The best recorded lap was 18 s on the course, short of the under-15-second target.",
    highlights: [
      "Packaged an Arduino Mega, motor drivers, battery, sensors, and drive into a compact chassis.",
      "Ran the taped course with front-mounted sensing and a two-wheel differential drive.",
      "Kept wiring short and serviceable for debugging after assembly.",
      "Tuned sensor thresholds, driver wiring, and drive balance for repeatable tracking.",
      "Integrated controls, packaging, power, and fabrication in a small electromechanical platform."
    ],
    tools: ["Arduino Mega", "Motor drivers", "Sensor packaging", "Embedded wiring", "Mobile robotics"],
    details: [
      {
        title: "System architecture",
        points: [
          "Combined Arduino Mega, front-mounted sensing, motor drivers, compact battery, and two-wheel drive.",
          "Kept electronics visible and wiring orderly within a compact chassis.",
          "Placed the sensor line, wheelbase, and center of mass close together.",
          "I selected the sensors and designed the circuit that connects the battery, Arduino Mega, motor drivers, and motors; a toggle switch at the front cuts the 11.4 V supply."
        ]
      },
      {
        title: "Mechanical packaging",
        points: [
          "Stacked the visible controller, wiring, and drive modules around a small wheelbase.",
          "Fit numerous electrical interfaces into limited space.",
          "Kept wire runs short, connector routing clear, and components accessible for iteration."
        ]
      },
      {
        title: "Status",
        points: [
          "Built a compact package with Arduino Mega, dual motor drivers, IR reflectance sensing, and power.",
          "Short wiring and accessible connectors allow sensor and drive-module swaps between iterations."
        ]
      }
    ],
    gallery: [
      { src: "assets/line-follower-cover.webp", alt: "Compact line follower robot on a scale", caption: "Full robot package" },
      { src: "assets/line-follower-wiring.webp", alt: "Line follower robot wiring and Arduino Mega", caption: "Before the tail wing: 284 g" },
      { src: "assets/line-follower-built.webp", alt: "Built line follower robot with dense wiring", caption: "Prototype: 428 g" }
    ]
  },
  pool: {
    kicker: "Assistive mechanism / powertrain",
    title: "Pool Sniper",
    image: "assets/pool-sniper.webp",
    summary: "Built a compact pool-cue launcher intended to support users who find traditional aiming or striking difficult. Surgical tubing stores energy, the trigger releases the cue at any point of the pullback, and laser aiming supports alignment. My documented work covered the cue and cue base; fabrication iteration, including a switch from plasma-cut plates to a waterjet-cut aluminum side plate, brought the mechanism to working condition. In play, beginners and people with hand disabilities did noticeably better with it than with a standard cue.",
    highlights: [
      "Built for break-shot power with adjustable shot force.",
      "Used surgical tubing for energy storage and a sliding trigger for adjustable release.",
      "Added laser aiming and a simple switch to ease shot alignment.",
      "Used a 2:1 sprocket and gear chain drive with rack-and-pinion cue pullback.",
      "Iterated on wiring, compact packaging, plasma-cut tolerances, and long-part lathe work."
    ],
    tools: ["Rack and pinion", "Chain drive", "Surgical tubing", "Laser pointer", "Waterjet", "Lathe", "Tensioner design"],
    details: [
      {
        title: "Objective",
        points: [
          "Designed for beginners, disabled users, and people who struggle to sight or strike a cue consistently.",
          "Required enough stored energy to break, adjustable shot strength, and compact packaging.",
          "Preserved user control through aiming and force selection while automating the shot."
        ]
      },
      {
        title: "Launch mechanism",
        points: [
          "Surgical tubing stores energy; a sliding trigger releases the cue at adjustable pullback distances.",
          "Rack-and-pinion pullback loads the cue; the release position along the loading track sets launch force.",
          "Chain drive and sprocket ratio package the motion and provide sufficient pull force; an adjustable tensioner reduces chain skipping."
        ]
      },
      {
        title: "Aiming and usability",
        points: [
          "Laser aiming enables shots without traditional pool stance or sighting skill. One switch charges up or lets down the energy stored in the tubing, a separate switch turns on the trajectory laser, and the wiring includes battery charging.",
          "Kept the device compact and hand-operable.",
          "The sliding trigger provides intuitive, physical shot-power control instead of a hidden software parameter."
        ]
      },
      {
        title: "Build challenges",
        points: [
          "Tight packaging required wire-length planning and fit checks to preserve routing and component access.",
          "Switched from plasma-cut plates with uncontrolled tolerances to a waterjet-cut aluminum side plate for the final build.",
          "Long cue machining required manual finishing; shop iteration brought the mechanism to working condition."
        ]
      }
    ],
    gallery: [
      { src: "assets/pool-sniper.webp", alt: "Pool Sniper cue launcher CAD render", caption: "Full mechanism" },
      { src: "assets/pool-sniper-exploded.webp", alt: "Exploded Pool Sniper mechanism CAD", caption: "Exploded assembly" },
      { src: "assets/pool-sniper-build.webp", alt: "Machined Pool Sniper component plate", caption: "Plasma-cut plate" }
    ]
  },
  education: {
    kicker: "Product design / education / user testing",
    title: "Guitar education kit",
    image: "assets/education-kit.webp",
    summary: "Designed and fabricated a guitar-building kit in a team project, around a $100 target price and student assembly. Two children, ages 8 and 9, finished the first kit in about 10 minutes, and it was too easy. We added assembly steps. One ninth grader and two eighth graders then built the second kit in about 45 minutes, and the difficulty was right. Feedback shifted the product toward an age-appropriate STEAM build experience.",
    highlights: [
      "Set a target price of $100 per kit to broaden access to hands-on engineering education.",
      "Used letter-coded screws, color-coded solderless wiring, preassembled shielding, and written instructions.",
      "The team ran two assembly trials and interviewed parents, teachers and community educators.",
      "The first kit was too easy for ages 8 and 9. With more steps, the second was the right level for grades 8 and 9.",
      "The team used feedback to raise challenge level, ease wiring concerns, and clarify instructions."
    ],
    tools: ["User testing", "Market research", "3D printing", "Electronics", "Instruction design", "Product iteration"],
    details: [
      {
        title: "Product objective",
        points: [
          "Designed for students to assemble working hardware while learning engineering concepts.",
          "Targeted under-resourced programs with a $100 target price.",
          "Required good sound and durability for classroom handling."
        ]
      },
      {
        title: "Design choices",
        points: [
          "Used a 3D printed body, affordable electronics, preassembled copper shielding, and solderless color-coded wiring.",
          "Letter-coded screws and matching instructions reduced first-time builder confusion.",
          "Pre-adjusted neck, bridge, and pickups to improve playability after assembly."
        ]
      },
      {
        title: "Customer experiments",
        points: [
          "The team interviewed at least five children and parents; parent research compared the importance of the build experience and finished product in purchasing.",
          "Two children, ages 8 and 9, finished in about 10 minutes with the neck already fitted. They were bored, and parents were concerned about the wiring.",
          "At a high school, one ninth grader and two eighth graders assembled the second kit in about 45 minutes, including fitting the neck. Guided stringing took about 30 more minutes.",
          "All Saints Church in Worcester expressed interest for its Afternoon Tunes charity music program."
        ]
      },
      {
        title: "Learning",
        points: [
          "Feedback favored STEAM learning over imitating a cheap instrument.",
          "Teacher and community-program feedback emphasized durability, instruction quality, and feasibility within class sessions."
        ]
      }
    ],
    gallery: [
      { src: "assets/education-kit.webp", alt: "Guitar education kit laid out as components", caption: "Kit layout" },
      { src: "assets/education-kit-render.webp", alt: "Blue guitar kit render", caption: "Guitar CAD" },
      { src: "assets/education-kit-experiment.webp", alt: "Exploded CAD view of the guitar kit parts on white", caption: "Exploded view" },
      { src: "assets/education-kit-parts.webp", alt: "STEAM hardware kit market test poster", caption: "Poster used to test interest with parents and children." }
    ],
    // The original room has no kit exhibit; its separate 3D workbench remains available.
    noStudio: false,
  },
  telecaster: {
    "kicker": "CNC / finishing / electronics integration",
    "title": "Telecaster guitar",
    "image": "assets/cover-telecaster.webp",
    summary: "Built a playable walnut-body Telecaster-style guitar from raw stock as a solo project. Glued smaller pieces into an affordable blank, CNC-routed pockets and wiring channels, and used laser-cut templates to check post-CNC drilling. Multi-coat finishing and Fender Deluxe Drive installation completed the manufacturing and integration sequence.",
    "highlights": [
      "Glued smaller walnut pieces into a blank, controlling cost while preserving material quality.",
      "ShopBot CNC-routed body pockets and wiring channels after planning toolpaths and hold-downs.",
      "Validated drilling locations and pocket geometry with laser-cut templates.",
      "Applied a multi-layer white finish in a temporary paint setup over more than a week.",
      "Installed Fender Deluxe Drive pickups after body fabrication and finishing."
    ],
    "tools": [
      "ShopBot CNC",
      "Woodworking",
      "Laser-cut templates",
      "Finishing",
      "Electronics",
      "Fixture planning"
    ],
    "details": [
      {
        "title": "Material strategy",
        "points": [
          "Built the walnut body using smaller walnut pieces glued into a cost-effective blank.",
          "Used Titebond III and overnight clamping before CNC operations.",
          "Fabricated from raw materials rather than assembling a kit."
        ]
      },
      {
        "title": "CNC and post-processing",
        "points": [
          "ShopBot-routed the body outline, electronics pocket, and wiring channels.",
          "Pre-drilled the inner wire holes before the glue-up, drilled the jack hole with the template after routing, and checked pockets before sanding and finishing.",
          "Laser-cut hole templates reduced hand-drilling errors after CNC work."
        ]
      },
      {
        "title": "Finish and electronics",
        "points": [
          "Sanded body and edges, then applied a multi-layer white finish in a temporary paint tent.",
          "Surface preparation, drying, and repeat coats extended finishing beyond a week.",
          "Installed Fender Deluxe Drive pickups and the controls after finishing to make the guitar playable."
        ]
      },
      {
        "title": "Status",
        "points": [
          "Finished, strung, and playable, with working pickups, controls, and output jack on the walnut body.",
          "Documented glue-up, ShopBot routing, laser-cut drilling templates, multi-coat white finish, and electronics installation."
        ]
      }
    ],
    "gallery": [
      {
        "src": "assets/cover-telecaster.webp",
        "alt": "Finished Telecaster-style guitar in a case",
        "caption": "Finished guitar"
      },
      {
        "src": "assets/telecaster-body.webp",
        "alt": "White Telecaster-style guitar body",
        "caption": "Finished body"
      },
      {
        "src": "assets/telecaster-wood.webp",
        "alt": "Guitar body with its first layer of primer",
        "caption": "First layer of primer"
      },
      {
        "src": "assets/telecaster-cnc.webp",
        "alt": "Guitar body in the painting setup",
        "caption": "Painting setup"
      },
      {
        "src": "assets/telecaster-finish.webp",
        "alt": "Guitar body clamped during glue-up",
        "caption": "Wood-gluing the body"
      },
      {
        "src": "assets/telecaster-shopbot.webp",
        "alt": "Walnut guitar body being cut on a ShopBot 3-axis CNC router, dust brush over the blank",
        "caption": "ShopBot 3-axis CNC router"
      },
      {
        "src": "assets/telecaster-assembly.webp",
        "alt": "Drilling the guitar body holes with a jig",
        "caption": "Drilling holes with a jig"
      }
    ]
  },
  ftc: {
    kicker: "Competition robotics / mechanism design",
    title: "FTC robot",
    image: "assets/cover-ftc-robot.webp",
    summary: "Contributed as Senior Mechanical Engineer on Pioneer Robotics FTC Team 12589 to the 2022–2023 cone-handling robot. Linkage extension, claw/arm intake, string-driven lift, rotational deposit, and mecanum drive were integrated for repeated scoring and repair access. The team earned Massachusetts Championship Tournament Winning Alliance.",
    highlights: [
      "Supported the 2022-2023 cone intake and deposit robot as Senior Mechanical Engineer.",
      "Contributed to linkage extension, claw and arm intake, string-driven slide, rotational deposit, and mecanum drivetrain.",
      "Robot won the Massachusetts Championship Tournament Winning Alliance.",
      "Team also earned Motivate and Gracious Professionalism awards.",
      "Used odometry and encoders for repeatable autonomous position tracking."
    ],
    tools: ["FTC robotics", "Mecanum drive", "Odometry", "String-driven slides", "Linkage design", "Competition testing"],
    details: [
      {
        title: "Role and season",
        points: [
          "Senior Mechanical Engineer on Pioneer Robotics FTC Team 12589 at Saint John's.",
          "Built for the 2022-2023 cone game with intake, transfer, lift, and deposit functions.",
          "Earned Massachusetts Championship Tournament Winning Alliance and additional team awards."
        ]
      },
      {
        title: "Mechanisms",
        points: [
          "Used linkage extension to reduce unnecessary autonomous movement.",
          "Built claw and arm intake hardware to collect cones and transfer them for scoring.",
          "Integrated string-driven slide and rotational deposit mechanisms for vertical scoring."
        ]
      },
      {
        title: "Drive and autonomous",
        points: [
          "Used belt-drive mecanum for field maneuverability.",
          "Combined odometry and encoders to give the autonomous program the robot's position.",
          "Designed for repeated competition cycles, quick repairs, and driver practice."
        ]
      },
      {
        title: "Result",
        points: [
          "Demonstrates fast iteration, subsystem integration, and performance under competition pressure.",
          "Established mechanism experience that carried into FSAE vehicle systems."
        ]
      }
    ],
    gallery: [
      { src: "assets/cover-ftc-robot.webp", alt: "FTC robot competing on a field with cone scoring elements", caption: "Robot in competition" },
      { src: "assets/ftc-mechanism.webp", alt: "FTC robot slide mechanism close-up", caption: "Slide mechanism prototype" },
      { src: "assets/ftc-action.webp", alt: "FTC competition scoreboard", caption: "269-point alliance score, Qualification 5, Massachusetts State Championship." },
      { src: "assets/ftc-cad.webp", alt: "FTC trophies and awards", caption: "Team trophies and awards." },
      { src: "assets/ftc-robot.webp", alt: "FTC team photo", caption: "Pioneer Robotics, FTC Team 12589" }
    ]
  }
};

if (typeof window !== 'undefined') window.projectData = projectData;
