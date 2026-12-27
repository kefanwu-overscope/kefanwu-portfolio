/* Editorial summaries for all seventeen standalone project pages.
   A number is a place in the homepage list; ansysCfd (owner, 2026-12-24) and formlabs (owner, 2026-12-25) are not in it and have none.
   Full galleries and technical records continue to come from project-data.js.
   Runtime animation covers override these fallback renders when available.
   Photographs and engineering plots remain unchanged in the shared galleries. */
window.caseStudyData = {
  steering: {
    number: '01',
    title: 'Mk.8 steering system.',
    label: 'Formula SAE / Design & fabrication',
    deck: "Improve driver reach without compromising the steering path.",
    description: "A Mk.7-to-Mk.8 redesign connecting cockpit packaging, U-joint kinematics, shaft sizing, and personally fabricated hardware.",
    engineering: {
      "goal": "Improve steering reach and reduce column mass while keeping a precise, serviceable path from wheel to rack.",
      "constraints": [
        "Cockpit template, dashboard space, driver ingress, and chassis clearance; the design goals also called for minimal slop and backlash, a new bearing-cage mount, a column package under 50 mm wide, and better driver ergonomics.",
        "Joint angles, shaft torsion, bearing stiffness, and available shop processes."
      ],
      "checks": [
        [
          "Driver reach and mass",
          "Mk.7-to-Mk.8 geometry and component comparison",
          "Wheel 3.5 in closer; bearing cages 0.9 kg lighter.",
          "Built revision"
        ],
        [
          "Smooth torque transmission",
          "U-joint angle and yoke-phasing model",
          "Matched 27.5° bends cancel ideal speed variation; the 3° misalignment / 3° phasing case reaches a 1.032 maximum speed ratio.",
          "Calculated"
        ],
        [
          "Shaft load capacity",
          "Peak tire-friction load, hand torsion sizing, and FEA",
          "50 N·m calculated design load used to size and cross-check each shaft.",
          "Calculated + simulated"
        ],
        [
          "Vehicle integration",
          "Fabrication, installation, and use",
          "Installed system has run without reported issues.",
          "Observed operation"
        ]
      ],
      "iteration": "Mk.7 packaging informed the closer wheel and lighter cages. The column was then refined through successive design reviews, from November 2025 to the 9 February 2026 Delta review: the bearing support began as a weld-on steel cage with two bearings and became the V2 layout, an upper cage plus a lower cage with a single bearing, and the rack joint changed from a press fit with a grade 12.9 M3 bolt to a friction joint checked against the required bolt preload. The model also exposes the remaining sensitivity: joint alignment and phasing matter as much as nominal shaft strength. Next step: measure steering input and output motion with encoders and run a torque–twist test, so the predicted ripple and shaft twist can be checked against measurements."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/steering-wide-1800.webp?v=1dc33b0efc43",
      "alt": "Steering wheel, column, universal joints and rack in their neutral position.",
      "caption": "The steering assembly, from rack to wheel.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/steering-wide-480.webp?v=6db6807f9bf0 480w, assets/editorial/neutral-20260915/steering-wide-960.webp?v=14b1d151b82a 960w, assets/editorial/neutral-20260915/steering-wide-1800.webp?v=1dc33b0efc43 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Cockpit-side design, shaft sizing, and fabrication of every steering part; later vehicle integration as Mechanical Lead."
      ],
      [
        "Result",
        "0.9 kg less bearing-cage mass than Mk.7. Wheel 3.5 in closer to the driver.",
        "0.9 kg"
      ],
      [
        "Status",
        "Installed and operating without reported issues; joint ripple and shaft loads remain model predictions."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Driver reach and cockpit clearance",
        "paragraphs": [
          "The Mk.8 revision moved the wheel 3.5 inches closer to the driver and reduced bearing-cage mass by 0.9 kg relative to Mk.7.",
          "As steering lead in the Cockpit subteam, I wrote the system’s requirements document. It required the column to turn steering-wheel motion into wheel motion, to achieve Ackermann geometry together with the front-knuckle steering arms, to minimize steering force, to mount through brackets welded to the chassis, and to stay clear of the suspension and the driver’s legs. Cockpit-template clearance, dashboard space, ingress, and hardware access then set the shaft path before sizing."
        ],
        "detailParagraphs": [
          "The Mk.8 column had to improve driver reach while preserving the cockpit template, dashboard space, ingress, and access to the hardware. Those interfaces constrained the steering path before shaft sizes were chosen.",
          "I used Mk.7 as the baseline, moving the wheel 3.5 inches closer and reducing bearing-cage mass by 0.9 kg. The task joined ergonomics, kinematics, and fabrication in one assembly."
        ],
        "image": 1,
        "evidence": "Assembly CAD",
        "note": "Wheel reach, joint angles, and chassis interfaces were designed together."
      },
      {
        "id": "decisions",
        "label": "Decisions",
        "title": "U-joint angles and phasing",
        "paragraphs": [
          "In the ideal model of two U-joints in series, speed ripple cancels only when both bend angles are equal (θ₁ = θ₂) and yoke phasing is minimized. I set both bends to 27.5°, the smallest angle the physical constraints allowed. Mk.7 used 30° per joint: 60° between the input and output axes, against 55° on Mk.8.",
          "The sensitivity case predicts a 1.032 maximum speed ratio with 3° misalignment and 3° phase error, so clearance alone could not determine the layout. The shaft section stayed at Mk.7’s 0.75 in outside diameter and 0.53 in bore, because the bore is set by the NARRco rack and spline-joint interfaces."
        ],
        "detailParagraphs": [
          "A bent U-joint introduces rotational speed variation. I compared shaft angles and yoke phasing, choosing matched bends around 27.5° to cancel that variation in the ideal paired-joint model.",
          "Packaging could not be judged by clearance alone: misalignment and phase error degrade the cancellation. The sensitivity case with 3° of each predicts a 1.032 maximum speed ratio, giving the geometry review a concrete consequence."
        ],
        "image": 2,
        "evidence": "Kinematic model",
        "note": "Speed-ratio modeling informed the final column geometry."
      },
      {
        "id": "build",
        "label": "Build",
        "title": "Fabricated column and rack interfaces",
        "paragraphs": [
          "I fabricated every steering part, waterjet-cutting rack mounts, lathe-turning shafts, and TIG-welding the chassis integration. V2 uses an upper cage and a single-bearing lower cage. It retains the sensor mount and tolerance for misalignment and unexpected loads, while reducing mass and lowering the center of mass relative to V1.",
          "Because the bearing cages are welded to the chassis, the welding plan called for steel-shielded bearings, skip and short stitch welds, and pauses between welds to limit warping. The built assembly uses M4 fasteners and a NARRco rack: 17.4 inches between heim-joint attachment bolts and 4.0 inches of travel per pinion revolution."
        ],
        "detailParagraphs": [
          "I waterjet-cut rack mounts, lathe-turned shafts, and TIG-welded the chassis integration. Removing bearing-cage material traded mass against stiffness; critical fasteners and preload-aware retention addressed play at the interfaces.",
          "The final hardware uses M4 fasteners and a NARRco rack with 17.4 inches between heim-joint attachment bolts and 4.0 inches of travel per pinion revolution. These interfaces tied the column design to the built car."
        ],
        "image": 0,
        "evidence": "Fabricated hardware",
        "note": "Actual U-joint hardware and its chassis packaging."
      },
      {
        "id": "validation",
        "label": "Validation",
        "title": "Shaft sizing and operation",
        "paragraphs": [
          "The installed steering system has run without reported issues. Before fabrication, a calculated 50 N·m worst-case torque from tire friction and Ackermann geometry guided hand torsion sizing and FEA.",
          "Operation supports the installation result; joint ripple and shaft-load predictions remain model outputs, without instrumented verification."
        ],
        "detailParagraphs": [
          "Peak tire friction and Ackermann geometry produced a calculated worst-case torque of 50 N·m. I sized each shaft in torsion by hand and cross-checked it in FEA before fabricating the assembly.",
          "The installed system has run without reported issues. That operating result closes the build-and-integration loop; the ripple and torsion values remain model predictions rather than instrumented measurements."
        ],
        "image": 3,
        "evidence": "Shaft sizing model",
        "note": "Hand calculations and FEA informed shaft sizing."
      }
    ],
    recordNote: 'The original notes include wheel-orientation and column-posture figures without specifying both angle references. The overview emphasizes the documented 3.5-inch reach change.',
    next: 'vineRobot'
  },
  vineRobot: {
    number: '02',
    title: 'Vine everting robot.',
    label: 'Olin Vine Robotics Lab / Summer 2026',
    deck: "A pressurized rig for testing soft vine robots with interchangeable bodies.",
    description: "A soft-robot pressure vessel revised after deformation and drivetrain failures, then used for a 45-run cross-section study.",
    engineering: {
      "goal": "Evert interchangeable vine bodies and measure how cross-section, pressure, and contact load change their shape.",
      "constraints": [
        "34 kPa (5 psi) design pressure, about 3.3× the 1.5 psi (10.3 kPa) maximum working pressure; bodies up to 571 mm circumference; more than 15 daily swaps targeted.",
        "Limited sheet-metal tooling and budget, visible eversion, and sealing against printed surfaces."
      ],
      "checks": [
        [
          "Pressure containment",
          "Initial physical test and subsequent reinforcement FEA",
          "First vessel held 1.2 psi with substantial deformation. Reinforcement at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; this FEA, not a pressure test, backs the 5 psi design pressure.",
          "Tested, then simulated"
        ],
        [
          "Interchangeable body geometry",
          "Fixed outlet with replaceable converters",
          "Circular, three-partition, and stick-reinforced bodies used in the experiment.",
          "Built + used"
        ],
        [
          "Controlled contact force",
          "Scale beneath the vine; adjust within ±0.05 kg of target",
          "Actual transmitted force sets the load despite guide-bearing friction.",
          "Measured"
        ],
        [
          "Experimental coverage",
          "36 loaded combinations and nine unloaded baselines",
          "45 runs across three body types and three pressure settings.",
          "Completed experiment"
        ]
      ],
      "iteration": "Observed wall deformation, coupling release, spool-joint failure, and leaks determined the reinforcement work. The reinforced vessel is designed for 5 psi on the strength of FEA; it has not been pressure-tested at 5 psi, and the research runs stay at or below the 1.5 psi maximum working pressure."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/vineRobot-wide-1800.webp?v=883f0f7423bf",
      "alt": "Vine robot pressure vessel with its translucent tube retracted.",
      "caption": "The eversion platform and its reinforcement.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/vineRobot-wide-480.webp?v=6e95ec264865 480w, assets/editorial/neutral-20260915/vineRobot-wide-960.webp?v=ad5c38b9ce84 960w, assets/editorial/neutral-20260915/vineRobot-wide-1800.webp?v=883f0f7423bf 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Summer research assistant owning eversion hardware, reinforcement, and the 45-run experiment."
      ],
      [
        "Result",
        "45 runs across three body types. The first vessel held 1.2 psi but deformed substantially, so it was reinforced."
      ],
      [
        "Status",
        "Reinforced vessel designed for 5 psi with FEA, about 3.3× the 1.5 psi max working pressure; not pressure-tested at 5 psi."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Interchangeable vine bodies",
        "paragraphs": [
          "The platform supplied validation data for the team’s CAD and simulation tool, which predicts how a proposed vine cross-section deforms under internal pressure and external load. Uses such as eldercare, where a vine grows beneath a patient to support them, often call for non-circular cross-sections. The platform accepted bodies up to 571 mm circumference, with frequent swaps between three cross-sections.",
          "A transparent 19 L polypropylene pail provided visible eversion and flat mounting faces within the available tooling and budget. The vessel is designed for 34 kPa (5 psi), about 3.3× the 1.5 psi maximum working pressure; choosing the pail also introduced a stiffness problem exposed by the first pressure test."
        ],
        "detailParagraphs": [
          "The lab needed circular, three-partition, and stick-reinforced vine bodies for deformation research. The platform targeted 34 kPa (5 psi), accepted body circumferences up to 571 mm, and needed frequent swaps without hiding eversion faults.",
          "A custom metal vessel was constrained by tooling and budget. A transparent 19 L polypropylene pail gave visibility and flat mounting faces, accepting a stiffness problem that the first pressure test would expose."
        ],
        "image": 5,
        "evidence": "Outlet assembly CAD",
        "note": "A fixed outlet, swappable converters, and geometry-matched TPU seals."
      },
      {
        "id": "decisions",
        "label": "Decisions",
        "title": "Lid, seals, and drive supports",
        "paragraphs": [
          "A flange-gripping bolted mount replaced the stock lid’s inadequate support, carrying the calculated blow-off load in tension. Because hot glue had failed on the earlier jar prototype, the pail build used bolted joints with TPU gaskets instead of hot glue; the TPU 85A gaskets conform to the printed surfaces.",
          "A fixed outlet stiffens the cut wall while interchangeable converters change body geometry. Separate spool bearings carry weight and vine tension; a flexible coupling accommodates motor alignment."
        ],
        "detailParagraphs": [
          "The stock snap lid could not support the drive hardware or pressure load. A bolted mount grips behind the pail flange, carrying the calculated blow-off load in tension; printed TPU 85A gaskets conform to the FDM surfaces.",
          "A fixed, wide-flanged outlet stiffens the cut wall while interchangeable converters change the vine geometry. Spool bearings carry weight and vine tension, and a flexible coupling accommodates motor alignment. Each interface has a distinct structural or sealing job."
        ],
        "image": 4,
        "evidence": "Lid assembly CAD",
        "note": "The lid, gasket, and flange-gripping mount share the same bolt pattern."
      },
      {
        "id": "build",
        "label": "Iteration",
        "title": "Pressure failures and reinforcement",
        "paragraphs": [
          "The pail held 1.2 psi, about 1.7 times the 0.71 psi at which a thin-wall hand calculation predicted wall yield, yet that was only about a quarter of the 5 psi design pressure. It also deformed substantially, the coupling released, the spool connection failed, and leaks appeared.",
          "That set the reinforcement strategy: external structure carries the pressure load, and the polypropylene wall only seals. I added four 6.35 mm 6061-T6 plates, an aluminum lid, and three C-shaped A36 brackets while retaining viewing cutouts. FEA at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment."
        ],
        "detailParagraphs": [
          "The first vessel held 1.2 psi with substantial deformation, compared with a 0.71 psi thin-wall hand estimate. The coupling released, the vine-to-spool connection failed, and leaks appeared: pressure retention alone did not describe the complete system.",
          "I added 6061 plates, an aluminum lid, and three C-shaped A36 brackets. Open cutouts retained debugging visibility. Reinforcement FEA then evaluated the revised load path, with the outlet still the weakest region."
        ],
        "image": 6,
        "evidence": "Reinforced assembly CAD",
        "note": "Reinforcement adds a load path around the original vessel."
      },
      {
        "id": "validation",
        "label": "Validation",
        "title": "Force measurement and 45-run study",
        "paragraphs": [
          "The experiment completed 36 loaded conditions and nine unloaded baselines. A scale beneath the vine set transmitted force within ±0.05 kg of target, accounting for friction that made applied weight unreliable.",
          "Before the main matrix, loaded tests at a constant 7.2 lbf on the square block, at 0.23 to 0.4 psi, showed no mechanical failure or obvious leaks. The scanner struggled where the body meets the floor, so a fabric-wrapped round tube resting on the floor was scanned in the rig as a qualitative check; it gave a reliable result, though not a calibrated accuracy figure. Scans then captured deformation for the prediction model."
        ],
        "detailParagraphs": [
          "I ran 36 loaded conditions plus nine unloaded baselines. A scale directly below the body measured the transmitted force because friction in the guide bearings made applied weight an unreliable proxy; the procedure set load within ±0.05 kg of target.",
          "Scans captured the deformed geometry for the prediction model. At 500 lbf per face, reinforcement FEA predicted 6.524 mm displacement and 0.2339 GPa peak stress. The 45 research runs and the containment analysis answer different verification questions."
        ],
        "image": 2,
        "evidence": "Experiment setup",
        "note": "Guide rods constrain the load shape; the scale measures the force reaching the body."
      }
    ],
    next: 'brakeSim'
  },
  javelin: {
    "number": "06",
    "title": "Javelin VTOL drone.",
    "label": "Aerospace / Airframe & integration",
    deck: "Translate a speed target into an integrated airframe.",
    description: "A built tail-sitter concept whose 26-item requirements review separates packaging progress from flight performance still to be demonstrated.",
    engineering: {
      "goal": "Combine vertical takeoff with a low-drag forward-flight airframe, targeting 300 km/h.",
      "constraints": [
        "Four-motor differential thrust must provide control without conventional control surfaces.",
        "Structure, RF transmission, heat separation, pitot exposure, and access share a compact printed airframe."
      ],
      "checks": [
        [
          "Packaging requirements",
          "April 2026 review of the 26-item matrix",
          "23 items marked met; cooling ducts, ArduPlane ecosystem control, and a stressed-skin composite wing remained unchecked.",
          "Dated design review"
        ],
        [
          "Propeller suitability",
          "MATLAB screening of 10 candidates for RPM, pitch speed, and tip Mach",
          "Three propeller types serve low-speed tests, routine operation, and top-speed attempts; screening assumes 8S and 10% slip.",
          "Calculated selection"
        ],
        [
          "Integrated hardware",
          "Completed CAD and airframe with selected electronics",
          "Parallel 4S build retains 14.8 V; this differs from the 8S propeller study.",
          "Built configuration"
        ],
        [
          "300 km/h and flight control",
          "Flight tests after control and fail-safe work",
          "In progress. Speed remains a design target, not flight-validated.",
          "Open verification"
        ]
      ],
      "iteration": "The next design gate is controlled flight and fail-safe evidence. Propeller analysis must use the tested battery configuration before calculated pitch speeds can inform a flight-performance claim."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/javelin-wide-1800.webp?v=0a01908c1725",
      "alt": "Javelin airframe suspended above the studio floor with four propellers.",
      "caption": "The Javelin airframe, four motors, and high-speed packaging.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/javelin-wide-480.webp?v=115fac6ef051 480w, assets/editorial/neutral-20260915/javelin-wide-960.webp?v=5e4ed14637b7 960w, assets/editorial/neutral-20260915/javelin-wide-1800.webp?v=0a01908c1725 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Individual project — designed and built the airframe and propulsion packaging and integrated the avionics, from a 26-item requirements matrix."
      ],
      [
        "Result",
        "Airframe and CAD complete, electronics integrated; 23 of 26 requirements met in the April 2026 review."
      ],
      [
        "Status",
        "In progress. 300 km/h is a design target, not flight-validated; fail-safe behavior, differential-thrust tuning, and flight testing are the recorded next steps."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Differential-thrust flight control",
        "paragraphs": [
          "Four-motor differential thrust replaces flaps, ailerons, rudders, and servos in Javelin’s intended vertical-takeoff and forward-flight sequence. Fewer mechanical control surfaces make motor mixing responsible for attitude control.",
          "A 26-item requirements matrix guided packaging and system decisions, pairing each listed requirement with the design decision that answers it: stall prevention with an airspeed sensor, anti-spark connection with standardized XT90-S connectors, battery removal with a quick-release body, and regulatory compliance with an integrated Remote ID module. The 300 km/h speed remains a design target, separate from demonstrated flight performance."
        ],
        "detailParagraphs": [
          "Javelin is designed to take off vertically and transition into forward flight. Removing flaps, ailerons, rudders, and servos reduces mechanical complexity but makes four-motor differential-thrust mixing responsible for attitude control.",
          "The 300 km/h target and a 26-item requirements matrix guided the design. Speed is an intended operating condition, while the matrix tracks whether individual packaging and system requirements have been addressed."
        ],
        "image": 1,
        "evidence": "Airframe documentation",
        "note": "The four-motor X configuration and compact nose package."
      },
      {
        "id": "decisions",
        "label": "Decisions",
        "title": "Airframe geometry and materials",
        "paragraphs": [
          "The airframe combines a Von Karman ogive nose, swept wing, NACA-0008 stabilizers, and motor fairings to pursue low drag. Its center-of-gravity and center-of-pressure relationship supports the intended stability strategy.",
          "PPA-CF serves stiff, heat-exposed structure; ASA permits RF transmission; PC-FR serves flame-retardant parts. Carbon tubes reinforce the wing and tail, with a dedicated cutting jig."
        ],
        "detailParagraphs": [
          "The low-drag design uses a Von Karman ogive nose, swept wing, thin NACA-0008 stabilizers, and streamlined motor fairings. The center-of-gravity / center-of-pressure relationship is part of the intended stability strategy.",
          "PPA-CF supports stiff, heat-exposed structure; ASA permits RF-transparent antenna fairings; PC-FR serves flame-retardant parts. Bonded 3 × 1.5 mm carbon-fiber tubes reinforce the wing and tail, with a dedicated jig for repeatable tube cutting."
        ],
        "image": 2,
        "evidence": "Nose and sensor detail",
        "note": "The ogive nose with a pitot tube extending into the incoming flow."
      },
      {
        "id": "integration",
        "label": "Integration",
        "title": "Powertrain and electronics integration",
        "paragraphs": [
          "The BOM lists four T-Motor F90 KV1300 motors, four Foxeer Reaper 80A F4 128k ESCs and two CNHL 4S 130C LiPo packs; the matrix answers its ‘reaching high speed’ requirement by connecting the two 4S packs in parallel, which keeps the powertrain at 14.8 V. XT90-S connectors manage inrush, and the BOM designates 10 AWG silicone wire as the high-voltage wire, in line with the matrix decision to run high- and low-voltage cables separately to minimize EMI.",
          "Three propeller types support testing, routine use, and speed attempts. MATLAB screened 10 candidates using an 8S / 10% slip assumption, a separate configuration from the built power system."
        ],
        "detailParagraphs": [
          "Four T-Motor F90 motors use tractor propellers. Parallel 4S packs retain 14.8 V, and XT90-S connectors manage connection inrush. The Matek H743-WING, airspeed sensor, GPS/compass, radio, and FPV system share the airframe with separated high- and low-voltage routes.",
          "Three propeller types serve low-speed testing, routine operation, and top-speed attempts. MATLAB screened 10 candidates using motor RPM, pitch speed, RPM limits, and tip Mach, but its 8S / 10% slip assumptions are a separate configuration from the parallel-4S build."
        ],
        "image": 3,
        "evidence": "Propulsion hardware",
        "note": "A tractor motor and propeller mounted to the swept wing."
      },
      {
        "id": "status",
        "label": "Review",
        "title": "Airframe and planned flight tests",
        "paragraphs": [
          "The airframe and CAD are complete, with electronics integrated. The April 2026 matrix marks 23 of 26 requirements met; cooling ducts, ArduPlane ecosystem control, and a stressed-skin composite wing remained unchecked.",
          "The motors have been spun on a bench stand, but the aircraft has not flown. Fail-safe behavior, thrust-mixing tuning, and flight testing following regulatory review remain next work. The animation illustrates the intended flight sequence; measured speed is still a separate milestone."
        ],
        "detailParagraphs": [
          "The April 2026 matrix marks 23 of 26 requirements met, including pitot extension and thermal separation. Cooling ducts, ArduPlane ecosystem control, and a stressed-skin composite wing remained unchecked in that review.",
          "The airframe and full CAD are complete and electronics are integrated. The recorded next work is fail-safe behavior, differential-thrust tuning, and flight testing following regulatory review. The animated flight pose shows the intended behavior; measured flight speed is still a separate milestone."
        ],
        "image": 5,
        "evidence": "Built-airframe documentation",
        "note": "Javelin resting outdoors; this image is not a flight-test result."
      }
    ],
    "next": "materialTest"
  },
  scanner: {
    number: '05',
    title: 'LiDAR scanner.',
    label: 'Olin PIE / Motion & measurement',
    deck: "A Cartesian gantry that scans an object with a calibrated LiDAR sensor.",
    description: "A two-week scanner build revised from servo scanning to a Cartesian gantry, then checked through calibration and a 2,206-point scan.",
    engineering: {
      "goal": "Reconstruct an object’s geometry by pairing each LiDAR distance reading with a known scanner position.",
      "constraints": [
        "Two-week build using TFmini-S LiDAR, available motors, and an Arduino Nano ESP32.",
        "Sensor instability below about 30 cm, motor noise, and mechanical coordinate repeatability."
      ],
      "checks": [
        [
          "Reliable distance data",
          "14 ruler-referenced distances and a MATLAB correction curve",
          "Below roughly 3% distance error in the stable range beyond about 30 cm.",
          "Measured calibration"
        ],
        [
          "Repeatable scan coordinates",
          "Homing switches and Cartesian raster motion",
          "2,206 paired readings captured over a 140 × 165 mm region.",
          "Integrated scan"
        ],
        [
          "Usable reconstruction",
          "Coordinate mapping, cubic interpolation, and Gaussian filtering",
          "The scan reconstructs the test object’s outline; the interpolated 300 × 300 grid does not increase the number of measurements.",
          "Processed measurement"
        ]
      ],
      "iteration": "The project changed both the motion architecture and the operating range in response to observed errors. The X axis ran unevenly near both ends of travel: the team traced it to the two horizontal M8 guide rods being slightly out of parallel because of 3D-printing tolerances, which raised resistance at the ends, and planned CNC-machined parts or a design with more tolerance. Unmanaged wiring made first-day faults hard to trace; the whole system was rewired over about three hours before debugging, and testing then went smoothly. Building the software in separate blocks, first a script that only read the LiDAR, then one that only moved a single stepper, then combining them step by step, made debugging much easier. A next version would replace the breadboards with a PCB; independent geometry checks would quantify full point-cloud accuracy."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/scanner-wide-1800.webp?v=ffd3ab3e99cd",
      "alt": "LiDAR scanner with acrylic side plates, blue printed mounts, a red emergency-stop cap and a plywood base.",
      "caption": "A Cartesian gantry for repeatable sensor positioning.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/scanner-wide-480.webp?v=0ac2fcfffca5 480w, assets/editorial/neutral-20260915/scanner-wide-960.webp?v=d6ba17ad1cb8 960w, assets/editorial/neutral-20260915/scanner-wide-1800.webp?v=ffd3ab3e99cd 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Circuit design. Gantry design and assembly and LiDAR calibration with a teammate."
      ],
      [
        "Result",
        "2,206 readings over 140 × 165 mm. Below roughly 3% calibrated distance error in the stable sensor range.",
        "2,206"
      ],
      [
        "Status",
        "Built and demonstrated end to end in two weeks; full point-cloud accuracy has not been independently checked."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Cartesian scan coordinates",
        "paragraphs": [
          "The two-week build replaced a servo pan/tilt concept with a Cartesian gantry, giving each distance reading a controlled raster coordinate. On the first test day the servo pan/tilt proved less accurate than expected, with angular error above 10°.",
          "Angular sweeping also made measured distances inconsistent, which would have needed software compensation, and it was poorly suited to capturing detail at object edges, so the team moved to a gantry that translates the sensor in X and Y for more precise positioning. The gantry traded structural complexity for repeatability; pan/tilt remained an option for wider coverage at lower precision."
        ],
        "detailParagraphs": [
          "The scanner needed a known location for every distance reading. During the two-week build, we replaced a less accurate servo pan/tilt concept with a Cartesian gantry for controlled raster coordinates.",
          "The gantry added mechanical structure in exchange for repeatability. Servo pan/tilt remained available for wider-range, lower-precision scanning, making the accuracy-versus-coverage tradeoff explicit."
        ],
        "image": 1,
        "evidence": "Gantry CAD",
        "note": "Dual lead screws drive Y; a belt-driven carriage controls X."
      },
      {
        "id": "decisions",
        "label": "Calibration",
        "title": "Distance calibration and working range",
        "paragraphs": [
          "A linear correction fitted to 14 ruler-measured distances was validated by a second round of measurements. Calibration reduced percentage error across the measured range, most of all below 30 cm, and after calibration the error was below 3% beyond 30 cm.",
          "The TFmini-S datasheet indicates accurate distances without external calibration, but bench tests with a cardboard target showed noticeable errors. Readings were inconsistent between 10 and 30 cm, where the calibration plot changes slope, and consistent and accurate beyond 100 cm, so the test object was placed about 30 cm from the scanner, at the near edge of the range treated as stable. The check covers the sensor, not the full reconstruction."
        ],
        "detailParagraphs": [
          "I measured 14 known distances with a ruler and fitted a TFmini-S correction curve in MATLAB. Readings below about 30 cm were less stable, so sensor placement kept the intended scan within the more reliable range.",
          "Calibration reduced distance error below roughly 3% in that range. This check evaluates the sensor; gantry positioning, sampling, and surface processing also affect the final reconstruction."
        ],
        "image": 3,
        "evidence": "Measured calibration result",
        "note": "Before-and-after distance error; the claim applies beyond roughly 30 cm."
      },
      {
        "id": "build",
        "label": "Integration",
        "title": "Gantry drive and electrical noise",
        "paragraphs": [
          "At start-up, Y homes to its limit switch first, then X, which sets the scan origin. Two NEMA 17 motors, commanded to the same position by the firmware, drive Y through the dual 235 mm M8 lead screws, guided by two M8 steel rods; a belt drives X, with DRV8825 drivers on the steppers.",
          "Motor-rail capacitors, a copper-foil wrap around the electronics box, and shielded sensor wiring reduced noise; the LiDAR wiring is also wrapped in aluminum shielding because the cables pass close to the power supply as the gantry moves. The emergency stop cuts motor voltage while retaining controller logic and test state."
        ],
        "detailParagraphs": [
          "Dual M8 lead screws and guide rods control Y travel; a belt drives X. NEMA 17 motors, DRV8825 drivers, and physical homing switches establish the raster path and its coordinate origin.",
          "Motor-rail capacitors, copper-lined packaging, and shielded sensor wiring reduced electrical noise. The emergency stop cuts motor voltage while retaining controller logic, preserving state during testing."
        ],
        "image": 4,
        "evidence": "Electrical architecture",
        "note": "Motion, sensing, and stop behavior are explicit in the wiring architecture."
      },
      {
        "id": "validation",
        "label": "Validation",
        "title": "Measured samples and reconstruction",
        "paragraphs": [
          "The scanner captured 2,206 readings across 140 × 165 mm, pairing each distance with carriage position and demonstrating the complete motion, acquisition, calibration, and reconstruction chain. The test object, about 2.25 in (57 mm) in radius, combines sharp corners with a circular outer boundary, so a single scan exercised both small edge features and curvature.",
          "Contour plots with light and strong Gaussian filtering were compared on the interpolated 300 × 300 grid; filtering smoothed surface irregularities, which is a presentation choice and adds no measured samples. Sensor calibration alone does not establish full point-cloud accuracy."
        ],
        "detailParagraphs": [
          "The scanner captured 2,206 distance readings across a 140 × 165 mm region. Each reading was paired with carriage position, demonstrating the complete motion, acquisition, calibration, and reconstruction chain.",
          "The archived processing script interpolates onto a 300 × 300 grid and applies a Gaussian filter. Those steps improve visualization; the measured sample count remains 2,206, and sensor calibration alone does not establish full point-cloud accuracy."
        ],
        "image": 6,
        "evidence": "Scan output",
        "note": "The test object and its scan plot, preserved from the project record."
      }
    ],
    next: 'javelin'
  },
  brakeSim: {
    "number": "03",
    "title": "FSAE Racecar Brake.",
    "label": "Formula SAE / Thermal & structural design",
    "deck": "Reduce rotor mass while keeping the brakes in their working temperature range.",
    "description": "A Mk.7-to-Mk.8 rotor redesign connects an endurance thermal model to lighter geometry, strength on a normal lap, worst-case fatigue life, and brake-system integration.",
    "engineering": {
      "goal": "Reduce rotor mass and rotational inertia while keeping the front rotor at 350–450°C for at least 80% of endurance after warm-up.",
      "constraints": [
        "Two independent hydraulic circuits, simultaneous wheel lock, chassis clearance and reuse of serviceable Mk.6 hardware.",
        "Simple rotor geometry, ASTM A48 Class 40 cast iron, Wilwood GP200 calipers and BP28 pads.",
        "Repeated braking across the endurance cycle, limited convection validation, and a rear rotor that remains colder than desired."
      ],
      "checks": [
        [
          "Rotor mass and inertia",
          "Mk.7-to-Mk.8 design comparison",
          "Mass: 1.39 → 1.09 lb (−22%). Inertia: 11.55 → 9.13 lb·in² (−21%).",
          "Design comparison"
        ],
        [
          "Front-rotor working range",
          "22-lap thermal prediction; evaluate after the first three laps",
          "94.2% of the remaining time at 350–450°C, against an 80% target.",
          "Simulated"
        ],
        [
          "Cooling-model plausibility",
          "Reproduce the component and cooling-curve conditions of the cited MIT study",
          "Radiation and conduction compared with the reference; convection remained outside the validation.",
          "Reference comparison"
        ],
        [
          "Strength on a normal lap",
          "FEA of braking heat and pad load on a settled lap, based on test-day results and on the worst case",
          "Lowest factor of safety. Based on test-day results: 2.95. Based on the worst case: 1.19 (perfect driving, 2,450 N of downforce at 65 mph, the design target).",
          "Calculated"
        ],
        [
          "Worst-case fatigue life",
          "Assuming perfect driving conditions and 2,450 N of downforce, counted to the first crack",
          "15 endurance events of 22 km each. The target is more than three.",
          "Calculated"
        ]
      ],
      "iteration": "At the February 2026 review the Mk.8 rotor was still a fallback design: a “sure thing” derived from the Mk.7 rotor (30 holes per revolution) and intended to brake much like Mk.7 while the thermal model remained unvalidated. Further iteration with the thermal model led to the lighter 72-hole rotor in the later design review. V3 followed from strength and fatigue on a normal lap: wider pocket corners lower the peak stress, and 60 holes in three sizes keep it light. Caliper rebuilding and brake-line inspection are still ahead. The cold rear rotor keeps airflow integration open; measured vehicle temperatures would complete the model-to-hardware comparison."
    },
    "cover": {
      "src": "assets/editorial/brake-dr-20261005/brakeSim-wide-1800.webp?v=8aba11208295",
      "alt": "Mk.8 brake rotor V3 with its hub, pins and caliper: a wavy rim and 60 round holes in three sizes.",
      "caption": "Rotor geometry connects braking heat storage with mass and inertia.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/brake-dr-20261005/brakeSim-wide-480.webp?v=1ff94cc7ef6c 480w, assets/editorial/brake-dr-20261005/brakeSim-wide-960.webp?v=52a14279cd8a 960w, assets/editorial/brake-dr-20261005/brakeSim-wide-1800.webp?v=8aba11208295 1800w",
      "width": 1800,
      "height": 1200
},
    "summary": [
      [
        "My role",
        "Individual project — rotor design, endurance thermal modeling, structural FEA, and fatigue analysis."
      ],
      [
        "Result",
        "22% less rotor mass and 21% less inertia than Mk.7; front rotor predicted at 350–450°C for 94.2% of the time after three warm-up laps (target 80%).",
        "22%"
      ],
      [
        "Status",
        "V3 designed and analyzed. Rotors are waterjet-cut, then surface-ground. Temperature, strength, and fatigue figures are calculated, not measured."
      ]
    ],
    "chapters": [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Rotor thermal requirements",
        "paragraphs": [
          "Rotor mass and inertia could fall only while meeting a thermal target: 350–450°C for at least 80% of endurance after warm-up. That band supports the BP28 pad’s target friction coefficient of 0.47–0.48.",
          "Calipers, pads, the master cylinder, brake lines and fittings are commercial parts selected for the car; the design work concentrates on the rotor geometry and the brake temperature model behind it. Manufacturable geometry, two independent hydraulic circuits, simultaneous wheel lock, chassis clearance, and reuse of serviceable Mk.6 parts constrain the redesign."
        ],
        "detailParagraphs": [
          "The design starts with a temperature requirement: keep the front rotor at 350–450°C for at least 80% of endurance after warm-up. That range supports the BP28 pad’s target friction coefficient of 0.47–0.48. Mass and rotational inertia should fall while the geometry stays practical to make.",
          "The brake system also needs two independent hydraulic circuits, simultaneous wheel lock and clearance above the lower chassis surface. Reusing serviceable Mk.6 parts keeps the rotor redesign connected to the existing car."
        ],
        "image": 0,
        "evidence": "Mk.8 rotor geometry",
        "note": "A perforated, scalloped cast-iron rotor developed around the thermal and manufacturing requirements."
      },
      {
        "id": "decisions",
        "label": "Thermal model",
        "title": "Thermal model and validation limits",
        "paragraphs": [
          "The 22-lap simulation tracks braking heat through lumped rotor, pad, hub, and caliper nodes. Michigan 2024 track segments set heat input; convection, radiation, and conduction provide cooling.",
          "On/off braking excludes trail braking, aerodynamic drag, and regeneration. In spring 2026 the team’s car had no brake-temperature sensor, so the model could not be calibrated against track data; the February 2026 review presented it as unvalidated. The later design review compared only its radiation and conduction behavior with a published MIT FSAE brake study; convection remains outside that validation, and endurance performance is not measured."
        ],
        "detailParagraphs": [
          "Track segments from Michigan 2024 turn speed changes and braking demand into heat input. Separate lumped rotor, pad, hub and caliper nodes store heat; speed-dependent convection, radiation and conduction to adjacent components remove it. The design-review plot spans 22 simulated laps.",
          "The scenario uses on/off braking, no trail braking, no aerodynamic drag and no regenerative braking. Radiation uses absolute temperature, while finite conduction links let the neighboring hardware warm with the rotor.",
          "Cooling curves from a published MIT FSAE brake study provide the comparison for radiation and conduction. The review explicitly leaves convection outside that validation, so this comparison does not establish measured endurance performance."
        ],
        "image": 1,
        "evidence": "Rotor energy balance",
        "note": "Heat in, minus convection, radiation and conduction, sets the rotor temperature."
      },
      {
        "id": "hardware",
        "label": "Design result",
        "title": "Rotor mass and predicted temperature",
        "paragraphs": [
          "V3 has 22% less mass and 21% less inertia than Mk.7. The endurance model predicts 94.2% front-rotor time at 350–450°C after three warm-up laps, above the 80% target.",
          "The colder rear rotor leaves airflow integration open. V3 is 0.187 in (4.75 mm) thick, and its mass, inertia and thermal prediction are calculated from the CAD outline shown here."
        ],
        "detailParagraphs": [
          "The Mk.8 design moves from 1.39 to 1.07 lb and from 11.55 to 9.35 lb·in² of rotational inertia: reductions of 23% and 19% relative to Mk.7. The review pairs ASTM A48 Class 40 cast iron with Wilwood GP200 calipers and BP28 pads.",
          "The front rotor is predicted to spend 90.75% of the time after three warm-up laps in the 350–450°C band, exceeding the 80% target. That gives the lighter geometry a specific thermal criterion rather than a mass result alone.",
          "The rear rotor remains much colder in the same plot. Rear airflow and brake-system integration remain open design work."
        ],
        "image": 2,
        "evidence": "Thermal result, design review rotor",
        "note": "The design review version spends 90.75% of the time after lap three at 350–450°C; V3, in the same model, 94.2% (simulated)."
      },
      {
        "id": "validation",
        "label": "Checks & next steps",
        "title": "Strength and worst-case fatigue life",
        "paragraphs": [
          "One lap is based on test-day results, the other on the worst case, assuming perfect driving conditions and 2,450 N of downforce. That is the design target at 65 mph. Both take the braking heat and the pad load of a settled lap. Worst-case fatigue life: 15 endurance events of 22 km each. Calculated, not measured.",
          "Rotors are waterjet-cut, then surface-ground. Caliper rebuilding, line inspection, rear-cooling work, and vehicle-temperature comparison remain next steps."
        ],
        "detailParagraphs": [
          "The structural case uses 14.93 kN pad force from a 2 kN pedal load, 1,517.96 N·m torque and 450°C. The design review reports a 2.455 factor of safety and 0.52 mm maximum deformation.",
          "Thermal histories and calculated brake forces feed the reference fatigue analysis. The DR reports 5.561 equivalent 22 km endurances and 53.95% maximum reference damage. These reference outputs do not establish physical fatigue life or a demonstrated pass of the separate three-endurance / 66-lap target.",
          "The next steps are waterjet cutting, surface grinding, caliper rebuilding and inspection of the brake lines for reuse. Resolving rear-rotor cooling and comparing vehicle temperatures with the model would complete the remaining design loop."
        ],
        "image": 3,
        "evidence": "Factor of safety",
        "note": "Blue 6+ to red 1, the same scale for both maps. The ring marks the lowest factor, at a pocket corner in both.",
        "maps": [
          { "images": [3, 4], "evidence": "Factor of safety", "note": "Blue 6+ to red 1, the same scale for both maps. The ring marks the lowest factor, at a pocket corner in both." },
          { "images": [5], "evidence": "Worst-case fatigue life", "note": "Endurance events to the first crack, log scale: blue 100 million+ to red 15. The ring marks the shortest life." }
        ],
        "cases": {
          "caption": "Strength of V3 on a normal lap, based on test-day results and on the worst case, and its worst-case fatigue life.",
          "head": ["Normal lap", "Based on test-day results", "Based on the worst case"],
          "rows": [
            ["Condition", "Average braking from the test-day log", "Perfect driving conditions, 2,450 N of downforce at 65 mph, the design target"],
            ["Disc temperature", "197–279°C", "346–525°C"],
            ["Peak tension", "88 MPa at 227°C", "199 MPa at 412°C"],
            ["Lowest factor of safety", "2.95", "1.19"],
            ["Worst-case fatigue life", "", "15 endurance events of 22 km each"]
          ]
        }
      }
    ],
    "recordNote": "Results are for V3, the current rotor design. Mass and inertia are design comparisons; temperature, strength and fatigue figures are calculated, not measured. Methods and limits are recorded below.",
    "next": "jacket"
  },
  jacket: {
    "number": "04",
    "title": "jA/Cket cooling module.",
    "label": "Olin Mechanical Design / Wearable cooling",
    "deck": "Cool the air for a jacket from a module on the wearer’s back.",
    "description": "A backpack module built to cool the air blown into a jacket: four Peltier modules (flat electric heat pumps) and a water loop that carries their heat away. The heatsink on their cold side cooled by 17°C in about 6 minutes on a measured 96 W.",
    "engineering": {
      "goal": "Cool the air blown into a jacket from 30 to 20°C within 20 minutes.",
      "constraints": [
        "At least 100 W of heat removed from the air, at most 120 W of electrical power, and at least 30 minutes at full power.",
        "No leakage, inside 350 × 350 × 200 mm, with a waterblock the school shop can make."
      ],
      "checks": [
        [
          "Cold heatsink temperature",
          "Infrared thermometer aimed at the heatsink through the outlet, full loop, one reading every 30 seconds.",
          "23°C at the start, below 7°C from minute 4 to the end at 6.5 minutes.",
          "Measured"
        ],
        [
          "Electrical power, at most 120 W",
          "Programmable power supply, with the Peltier modules, pump and three fans running.",
          "96 W.",
          "Measured"
        ],
        [
          "Leakage, none",
          "Filled loop, turned through different orientations.",
          "No leak was seen in any orientation tried.",
          "Observed"
        ],
        [
          "Run time, at least 30 minutes",
          "Full power on a full charge.",
          "About 40 minutes, as the team reported it.",
          "Team report"
        ],
        [
          "Air from 30 to 20°C, at least 100 W removed",
          "Needs the temperature and the flow of the air.",
          "Open.",
          "Target"
        ]
      ],
      "iteration": "The first test ran before the water loop was connected, and the hot side reached about 125°C. The module could not keep running that way; the second test ran with the loop connected."
    },
    "cover": {
      "src": "assets/editorial/jacket-20261223/jacket-wide-1800.webp",
      "alt": "The cooling module: a waterblock on top, clear water hoses, a small pump, a metal divider and a black radiator with two white fans, all on a wood board.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/jacket-20261223/jacket-wide-480.webp 480w, assets/editorial/jacket-20261223/jacket-wide-960.webp 960w, assets/editorial/jacket-20261223/jacket-wide-1200.webp 1200w, assets/editorial/jacket-20261223/jacket-wide-1800.webp 1800w",
      "width": 1800,
      "height": 1200
    },
    "summary": [
      [
        "My role",
        "Cooling lead in a team of four — I designed the cooling CAD, machined the waterblock, assembled the module, ran its tests, and led the electrical and control design."
      ],
      [
        "Result",
        "17°C drop at the cold heatsink in about 6 minutes, on a measured 96 W. No leak was seen.",
        "17°C"
      ],
      [
        "Status",
        "Built and bench tested for the course’s runway demonstration. The goal for the air is still open, because neither its temperature nor its flow was measured."
      ]
    ],
    "chapters": [
      {
        "id": "requirements",
        "label": "Goal & requirements",
        "title": "A backpack to cool a jacket’s air",
        "paragraphs": [
          "jA/Cket is a backpack and a jacket: the backpack is built to blow cooled or heated air into the jacket. Four students built it in a Mechanical Design course, and I led the cooling module.",
          "The cooling module had to take air from 30 to 20°C within 20 minutes and remove at least 100 W of heat. The limits were 120 W of electrical power, no leakage and a 350 × 350 × 200 mm envelope."
        ],
        "detailParagraphs": [
          "The backpack carries the cooling module, a heating module, one 12 V battery and the controls. Two flexible hoses carry the air to the jacket, one from the cold side and one from the hot side. The resistive heating module is the work of teammates.",
          "The team compared Peltier cooling with two refrigeration-cycle concepts. Peltier cooling scored highest of the three for safety and feasibility, and its estimated time to temperature was 2 to 3 minutes against 11 and 21 minutes. It was not the lowest-power choice: my first estimate was 54 W, against 15 and 17 W for the two refrigeration concepts when cooling. All of these were estimates or scores made before any test.",
          "The temperature target was 21°C in the design review and 20°C in the final review. The module had to run for at least 30 minutes at full power. The complete system also had limits of 20 lb and $225."
        ],
        "image": 1,
        "evidence": "Module CAD",
        "note": "The assembled cooling module, as designed."
      },
      {
        "id": "cooling",
        "label": "Design decisions",
        "title": "The hot side sets the design",
        "paragraphs": [
          "Four Peltier modules move heat from a finned heatsink on the cold side to a machined waterblock on the hot side. Current through pairs of n- and p-type semiconductors takes up heat on one face and gives it off on the other. The modules add their own electrical power as heat, so the cooling is limited by how well the hot side sheds all of it.",
          "Water runs through 16 channels in the waterblock, then to a radiator with two 120 mm fans. A third fan blows air along the cold fins to the outlet for the jacket."
        ],
        "detailParagraphs": [
          "The modules are TEC1-12706 parts, 40 × 40 × 3.6 mm each, set two by two. The waterblock has a base and a cover, each 120 × 120 × 10 mm. The base has 16 channels, 3 mm wide and 6 mm deep, and a groove for the O-ring that seals it to the cover. Twelve M3 screws close the cover, and two G1/4 ports in it carry the water.",
          "The loop runs from the radiator to the pump, through the waterblock and back to the radiator. The pump chosen at the design review is rated at 3.6 L/min, and each radiator fan at 77 CFM. Those are catalogue figures; the flow in the finished loop was not measured.",
          "A sheet metal divider separates the warm radiator side from the cold side. The cold-side fan first stood upright and blew straight at the fins. Laying it flat below them cut the module’s width from 371 to 310 mm in the CAD, so that it fits the backpack better, at the cost of some air speed. The wood backboard went from 330 × 330 to 270 × 330 mm."
        ],
        "image": 2,
        "evidence": "Assembly CAD",
        "note": "Cover, O-ring, base and four Peltier modules, in order. The groove gives the round O-ring its square shape."
      },
      {
        "id": "model",
        "label": "Thermal model",
        "title": "A thermal model validated on a PC cooler",
        "paragraphs": [
          "I had built a thermal model of a PC liquid cooler and validated it on real hardware: one Core Ultra 9 285K at four power settings, drawing 76 to about 265 W. It has two energy balances, one for the heat source and one for the coolant and radiator, solved in MATLAB.",
          "I tuned the model to match: I adjusted its thermal resistance and set an offset by hand for each run. With the offsets, it ended within 3.2°C of the measured maximum; without them it came out 1.5 to 27°C too hot. It was then used beside energy balances to size the jacket’s water loop. There I assumed a different thermal resistance, so its figures for the jacket are estimates that the validation does not cover. The model describes only how the hot side sheds heat, not the Peltier modules."
        ],
        "detailParagraphs": [
          "The model comes from my final project in a thermodynamics course in December 2025, on a 240 mm liquid cooler and a Core Ultra 9 285K. One temperature stands for the processor and one for the coolant and radiator together. Two thermal resistances link them to each other and to the room air. Their total was tuned against the three lower-power runs; the fourth was meant as the prediction, and it was given an offset too.",
          "Each run held a processor stress test at a fixed power limit in a 21°C room. The highest average core temperatures were 44, 52, 75 and 94°C. Before the offsets the model gave 45.5, 60.1, 101.7 and 117.8°C; after them, 43.5, 51.1, 73.7 and 90.8°C. The model was run at 76, 121, 250 and 300 W; the logs show about 242 and 265 W in the last two runs. In the last run the logged average updated only three times, each time higher, so it does not show a steady temperature.",
          "For the jacket, energy balances beside the model set the minimum flows: 0.74 L/min of water and 37.3 CFM of radiator air for 103 W, letting the water warm by 2°C and the air by 5°C. That load was assumed before the build, with about 46 W going into the Peltier modules. The team’s slides give 82 W for the finished ones, so the real load may be higher. Three more figures rest on the thermal resistances I assumed: 32.3°C water, 34.4°C at the modules’ hot face and a minimum of 83.4 CFM of radiator air. The equations hold no link between flow and heat transfer, so these minimums do not show that a pump or fan is enough. A teammate ran the module’s thermal simulation, based on this model."
        ],
        "image": 5,
        "evidence": "Model against logged data",
        "note": "One processor at four power settings; each dot is the highest average core temperature of a run, and the model is drawn with and without its offset."
      },
      {
        "id": "build-test",
        "label": "Build & test",
        "title": "Machined, sealed and tested",
        "paragraphs": [
          "I machined the waterblock on the waterjet and the CNC mill, assembled the module, filled the loop with water and ran the tests. An infrared thermometer aimed at the cold heatsink read 23°C at the start and below 7°C from minute four until the test ended at 6.5 minutes.",
          "The module drew 96 W, measured with a programmable power supply, and no leak was seen in any orientation tried. What is left to measure is the temperature and the flow of the air."
        ],
        "detailParagraphs": [
          "The cover was cut on the waterjet, and its two ports are threaded for the hose fittings. The base took about two hours on the CNC mill, because the channels are deep. The loop did not leak on its first assembly. What mattered was the O-ring groove, a fill point at the highest position and patience in getting the air out.",
          "The first test, for the review on November 19, ran the Peltier modules before the water loop was connected: the cold side read about 9°C within 3 minutes and the hot side about 125°C. The second, for the review on December 3, ran the full loop. An infrared thermometer pointed through the outlet at the cold heatsink, and its reading was noted every 30 seconds. The lowest reading was 5.2°C, at 5 minutes. The test started at 23°C, so cooling from 30°C was not shown. No emissivity setting is given for this test, so the true surface temperatures may differ from the readings.",
          "The team’s slides split the 96 W into 82 W for the Peltier modules and 14 W for the pump and fans. The team reported about 40 minutes at full power on a full charge, and 9.59 lb for the whole system. I also designed, soldered and wired the circuit that runs the Peltier modules, pump and fans from the 12 V battery."
        ],
        "image": 7,
        "evidence": "Measured result",
        "note": "Infrared readings of the cold heatsink. Drawn again from the team’s plot; the values were read off it."
      }
    ],
    "next": "scanner"
  },
  aura: {
    "number": "08",
    "title": "AURA swerve drive.",
    "label": "Autonomous luggage robot / Mechanical Engineer",
    deck: "Front-wheel swerve modules for a luggage robot with a 200 lb payload target.",
    description: "Front-wheel swerve modules developed through chain, clearance, and steering revisions; the robot carried 300 lb against a 200 lb target.",
    engineering: {
      "goal": "Drive and steer a luggage robot under a 200 lb payload using two compact front modules.",
      "constraints": [
        "Drive and steering chains, shafts, bearings, and mounts must clear one another throughout wheel motion.",
        "Loaded steering torque, chain engagement, fabrication access, and controller feedback.",
        "An early team requirement bounded the package: the robot had to fit through a 38-inch-wide campus doorway and move at walking pace."
      ],
      "checks": [
        [
          "Payload capacity",
          "Loaded robot test",
          "300 lb carried, exceeding the initial 200 lb target.",
          "Tested"
        ],
        [
          "Steering engagement",
          "Motor placement and step-setting revisions",
          "Moving motors inward improved spacing; changing 200 to 1600 steps reduced skipping but slowed steering.",
          "Observed tradeoff"
        ],
        [
          "Mechanical clearance",
          "Assembly checks with spacers and shortened fasteners",
          "Revisions resolved interference within the wheel package.",
          "Build iteration"
        ],
        [
          "Drive response",
          "MY1016Z motors, 9:16 reduction, and shaft encoders",
          "Roughly 1 m/s² remains the drivetrain design target; the encoders were intended to supply speed/displacement feedback, but the Raspberry Pi missed pulses at full wheel speed.",
          "Intended performance"
        ]
      ],
      "iteration": "Payload testing met the original carrying objective, but steering speed and chain engagement remained coupled. Below 1600 steps the chain slipped quickly, and the team noted that 1600 steps instead of 200 makes steering eight times slower, on top of the 18:80 reduction. Steering was open-loop, so a skip or an off-center wheel could not be detected or corrected; steering lagged the responsive drive, and in autonomous following, fast or side-to-side movement by the user could make the cart lose the person. This is why DC steering motors with absolute encoders are the identified redesign."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/aura-wide-1800.webp?v=6033855dcc5f",
      "alt": "Assembled AURA swerve module with its wheel, motors and metal structure.",
      "caption": "The AURA front-wheel swerve assembly and its drive and steering hardware.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/aura-wide-480.webp?v=e0be22136f68 480w, assets/editorial/neutral-20260915/aura-wide-960.webp?v=18b57246c239 960w, assets/editorial/neutral-20260915/aura-wide-1800.webp?v=6033855dcc5f 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Mechanical Engineer — front-wheel swerve mechanics: steering, drive reduction, shafts, bearings, and fabricated mounts."
      ],
      [
        "Result",
        "300 lb carried in testing, against a 200 lb initial payload target.",
        "300 lb"
      ],
      [
        "Status",
        "Built and load-tested. Chain-skipping fixes slowed steering; DC steering with absolute encoders is the identified redesign."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Front-wheel swerve packaging",
        "paragraphs": [
          "The front-wheel swerve layout combines traction and steering around a 200 lb payload target. My scope covered the motors, chains, sprockets, shafts, bearings, and mounts needed for those two motions.",
          "Front-wheel swerve was chosen over front-wheel steering with rear-wheel drive, which would have reduced maneuverability and made traction harder to keep. Steering each front wheel independently also let the wheel angles approach Ackermann behavior, with one wheel steering less than the other to reduce loaded scrub; the cost was a harder packaging and integration problem that later forced several parts to be rethought."
        ],
        "detailParagraphs": [
          "Project AURA began with a 200 lb payload target. My scope was the front-wheel swerve mechanics: combining traction and steering while accommodating motors, sprockets, chains, shafts, bearings, and mounts.",
          "Independent front-wheel angles approach Ackermann behavior to reduce scrub under load. That makes clearance and steering torque system requirements, alongside the ability to carry weight."
        ],
        "image": 0,
        "evidence": "Built swerve hardware",
        "note": "The two front modules combine traction and steering."
      },
      {
        "id": "decisions",
        "label": "Tradeoffs",
        "title": "Chain reduction and steering response",
        "paragraphs": [
          "Chain skipping shaped the steering drive. Space was tight around the MY1016Z drive motors, so the steering steppers were first mounted at the robot’s corners, driving through a 10-tooth sprocket; there they were unstable and left the sprockets too close together to tension the chain, and with the large difference in sprocket sizes and the short center distance the chain skipped.",
          "Moving the steppers toward the center, at the cost of a slightly smaller maximum steering angle, and redesigning the mount for an 18-tooth driving sprocket set farther away gave enough sprocket spacing to tension the chain and reduced skipping; the final steering reduction is 18:80. Raising the step setting from 200 to 1600 reduced skipping further but slowed steering."
        ],
        "detailParagraphs": [
          "Each NEMA 23 steering stepper uses an 18:80 sprocket reduction, exchanging steering speed for torque. MY1016Z 24 V drive motors use a separate 9:16 ratio, keeping the traction and steering choices distinct.",
          "Moving steering motors toward the center increased sprocket spacing and helped reduce chain skipping. Increasing the step setting from 200 to 1600 reduced skipping further, but slowed steering: the revised setting improved one behavior at the expense of another."
        ],
        "image": 1,
        "evidence": "Steering-chain hardware",
        "note": "Chain and sprocket spacing was a mechanical packaging decision."
      },
      {
        "id": "build",
        "label": "Iteration",
        "title": "Fabricated mounts and clearance",
        "paragraphs": [
          "The drivetrain was kept as compact as possible to minimize steering resistance, which left little room for the wheel, wheel mount and wheel sprocket; the chain interfered with bolts in that space and broke. After testing several sprocket spacers, the thinnest one that cleared was kept, and shorter bolts were used to mount the drivetrain, freeing space for the rotating parts.",
          "Before the steel parts were waterjet-cut and welded, the drivetrain was built as a 3D-printed subassembly to test the fit, and the motor mount was slotted so the chain could be tensioned. Quarter-inch A36 steel provided strong, weldable housings and motor mounts suited to the available waterjet, TIG-welding, and painting processes."
        ],
        "detailParagraphs": [
          "Quarter-inch A36 steel provided strong, weldable wheel housings and motor mounts that could be OMAX-waterjetted, TIG-welded, and painted using available shop processes.",
          "Assembly exposed interference in the tightly packed wheel hardware. Testing spacers and shortening fasteners resolved the contact, turning the CAD package into an operable mechanism."
        ],
        "image": 2,
        "evidence": "Fabrication evidence",
        "note": "The waterjet-cut and welded steel mount."
      },
      {
        "id": "integration",
        "label": "Validation",
        "title": "Payload test and steering limits",
        "paragraphs": [
          "The robot carried 300 lb in testing, exceeding its 200 lb target; roughly 1 m/s² acceleration remains a design target. Shaft-mounted LPD3806 encoders were intended to provide speed and displacement feedback, but at full wheel speed the Raspberry Pi missed encoder pulses, so measured distance and speed undercounted.",
          "Steering was open-loop: with no steering encoder, only the stepper’s commanded step count, a skip or an off-center wheel could not be detected or corrected. Slower steering persisted after the chain-skipping improvements, so the team identified DC steering motors with absolute encoders as a future architecture to evaluate."
        ],
        "detailParagraphs": [
          "The robot carried 300 lb in testing, exceeding the initial 200 lb target. LPD3806 encoders on the 3/8-inch front shafts provide speed and displacement feedback; the roughly 1 m/s² acceleration figure remains a design target.",
          "The carrying result did not remove the steering-speed tradeoff. The team identified DC steering motors with absolute encoders as a future redesign, using the chain-skipping and response behavior to define the next decision."
        ],
        "image": 5,
        "evidence": "Encoder integration",
        "note": "Shaft-mounted feedback within the finished wheel package."
      }
    ],
    "next": "carbonSeat"
  },
  carbonSeat: {
    "number": "09",
    "title": "Carbon fiber seat.",
    "label": "Formula SAE / Composites & serviceability",
    deck: "A carbon fiber seat shell with shoulder and hip support for Mk.8.",
    description: "Mk.7 build lessons informed a Mk.8 shell with local reinforcement, practical layup geometry, and planned access for repairs.",
    engineering: {
      "goal": "Add shoulder and hip support above the seat pan while preserving cockpit access and practical composite fabrication.",
      "constraints": [
        "Harness routing, chassis tubes, surrounding bodywork, and access for removal and repair.",
        "Cloth placement, mold access, trimming, and the labor and mass of the layup."
      ],
      "checks": [
        [
          "Manufacturable shell geometry",
          "Male mold, cloth placement, cure, demolding, and trimming",
          "A physical trimmed shell was produced for the Mk.8 cockpit.",
          "Complete"
        ],
        [
          "Specified reinforcement",
          "Confirmed material and layup record",
          "EL2 resin; 20 main plies of 3K 200 g/m² twill; 5–10 local patch plies.",
          "Build record"
        ],
        [
          "Support and service access",
          "Geometry developed around Mk.7 support and access lessons",
          "Shoulder/hip support and race-weekend removal are design objectives.",
          "Design intent"
        ]
      ],
      "iteration": "Mk.7 fabrication experience drove the Mk.8 support and service requirements. The completed shell establishes manufacturability and is ready to implement on Mk.8; support, driver fit, and removal are stated as design intent."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/carbonSeat-wide-1800.webp?v=9947d45e1ef7",
      "alt": "Carbon-fiber seat layup at the beginning of the fabrication sequence.",
      "caption": "The carbon-fiber shoulder and hip-support shell.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/carbonSeat-wide-480.webp?v=79b769fb52aa 480w, assets/editorial/neutral-20260915/carbonSeat-wide-960.webp?v=0326964b222e 960w, assets/editorial/neutral-20260915/carbonSeat-wide-1800.webp?v=9947d45e1ef7 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Individual project — support geometry, layup planning, fabrication, trimming, and service access."
      ],
      [
        "Result",
        "Cured, demolded, and trimmed Mk.8 shell: EL2 resin, 20 main plies of 3K twill, plus 5–10 local patch plies."
      ],
      [
        "Status",
        "Ready to implement on Mk.8."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Torso support and cockpit access",
        "paragraphs": [
          "The Mk.8 shell adds shoulder and hip support above the seat pan while fitting around harness routing, frame tubes, and bodywork.",
          "Mk.7 build experience made cockpit access and serviceability design requirements alongside lateral support. The geometry had to accommodate both the driver and the work of installing or repairing the shell."
        ],
        "detailParagraphs": [
          "The shell adds shoulder and hip support above the seat pan, where lateral loads act on the driver. It also has to coexist with harness routing, frame tubes, and bodywork.",
          "Mk.7 build experience supplied the starting problems: support, cockpit access, and serviceability. The Mk.8 geometry therefore had to work both around the driver and for the person installing or repairing it."
        ],
        "image": 0,
        "evidence": "Fabricated shell",
        "note": "The demolded carbon support shell."
      },
      {
        "id": "decisions",
        "label": "Tradeoffs",
        "title": "Full-shell plies and local patches",
        "paragraphs": [
          "Full-shell carbon plies provide the main support, with small patches adding material only in selected regions. This avoids increasing thickness across the entire shell.",
          "The stiffness-to-weight benefit comes with mold preparation, layup, and trimming work. Practical cloth access constrained which surfaces and edges could be manufactured."
        ],
        "detailParagraphs": [
          "Carbon fiber offered stiffness-to-weight benefits for the upper support shell, at the cost of mold preparation, layup labor, and trimming. Practical cloth access constrained the surfaces and edges that could be manufactured.",
          "The layup combines full-shell plies with small local patches. Those patches concentrate additional material in selected regions instead of increasing thickness across the entire shell."
        ],
        "image": 1,
        "evidence": "Layup tooling",
        "note": "The male mold used to form the seat support."
      },
      {
        "id": "build",
        "label": "Build",
        "title": "Carbon layup and fabrication",
        "paragraphs": [
          "The fabricated shell uses EL2 resin and 3K, 200 g/m² twill: 20 main plies plus 5–10 local reinforcing plies.",
          "Layup, cure, demolding, and trimming produced the cockpit component shown in the photographs. The tour’s 20 layers stand for the 20 main plies; the patches between them are schematic in number, size, and place."
        ],
        "detailParagraphs": [
          "I used Easy Composites EL2 resin and 3K, 200 g/m² twill cloth. The main layup has 20 plies, plus another 5–10 plies of small patches for local reinforcement.",
          "The shell was laid over the mold, cured, demolded, and trimmed for the cockpit package. The photographs trace that manufacturing sequence; the interactive layup animation illustrates the process rather than counting the physical plies."
        ],
        "image": 2,
        "evidence": "Composite fabrication",
        "note": "Original cloth-layup detail, preserved from the build record."
      },
      {
        "id": "service",
        "label": "Review",
        "title": "Completed shell and functional evidence",
        "paragraphs": [
          "The completed, trimmed shell demonstrates that the geometry and layup could be manufactured. Race-weekend removal, repair, and reassembly informed its surrounding interfaces.",
          "The shell is cured, demolded, and trimmed. It is ready to implement on Mk.8; its cockpit requirements stand as design intent rather than test evidence."
        ],
        "detailParagraphs": [
          "The completed, trimmed shell establishes that the geometry and layup could be manufactured. Removal, repair, and reassembly within a race weekend informed the surrounding interfaces.",
          "Driver fit, support under load, and access during removal are not reported as test results. Keeping those checks distinct from successful fabrication preserves the connection between the original cockpit needs and the evidence required to verify them."
        ],
        "image": 3,
        "evidence": "Finished fabrication",
        "note": "The trimmed support shell after curing."
      }
    ],
    "recordNote": "The tour illustrates how the shell was made; its layers are schematic. The build uses 20 main plies plus 5–10 plies of local reinforcement patches. The record documents fabrication and design intent, without laminate coupon-test results.",
    "next": "seat"
  },
  seat: {
    "number": "10",
    "title": "Mk.7 driver seat.",
    "label": "Formula SAE / Mk.7 seat design & fabrication",
    deck: "An aluminum driver seat for the team's Formula SAE car, designed and made by me.",
    description: "A design-and-fabrication project connecting the Mk.7 seat’s folded-panel geometry to the surrounding vehicle package.",
    engineering: {
      "goal": "Design and produce the Mk.7 driver seat for the vehicle build.",
      "constraints": [
        "5052-H32 aluminum; perforated pan and back with folded side panels.",
        "The surrounding chassis and cockpit hardware define the installation space.",
        "Easy removal: the Mk.7 cockpit binder listed it as a seat goal, tied to accumulator installation.",
        "The cockpit was specified to fit drivers from the 5th-percentile female to the 95th-percentile male; removable foam padding lets drivers of different heights adjust their position in the seat quickly."
      ],
      "checks": [
        [
          "Seat design and fabrication",
          "Confirmed personal responsibility for the Mk.7 seat",
          "The seat was designed and fabricated for Mk.7.",
          "Design + fabrication scope"
        ],
        [
          "Geometry and interfaces",
          "Seat CAD viewed with cockpit and vehicle photographs",
          "Pan, back, folded sides, and surrounding chassis are available for inspection.",
          "Project evidence"
        ],
        [
          "Straight-line acceleration",
          "Finite element analysis of the seat sheet, fixed at its pan bolt holes, its top edge and its two ears",
          "Simulated at about 1 g of straight-line acceleration, 778 N on the back: the back moves by up to 14.3 mm.",
          "Simulated"
        ]
      ],
      "iteration": "This case covers both designing the seat and making it: cut out with a plasma cutter, then bent on a sheet metal bender. The useful review compares the finished geometry and cockpit interfaces with the design intent; inspection and any rework are attributed only when confirmed."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/seat-wide-1800.webp?v=ad9330bcc20e",
      "alt": "Folded and perforated 5052-H32 aluminum Mk.7 driver seat.",
      "caption": "The Mk.7 driver seat in 5052-H32 aluminum.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/seat-wide-480.webp?v=d59c63530faf 480w, assets/editorial/neutral-20260915/seat-wide-960.webp?v=808ba2b7e914 960w, assets/editorial/neutral-20260915/seat-wide-1800.webp?v=ad9330bcc20e 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Designed and fabricated the Mk.7 driver seat."
      ],
      [
        "Result",
        "Perforated 5052-H32 aluminum pan and back with folded side panels, made as the Mk.7 car’s seat."
      ],
      [
        "Status",
        "Built for Mk.7. In use for two years without a failure."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Mk.7 seat design and fabrication",
        "paragraphs": [
          "I designed and made the Mk.7 driver seat for the Formula SAE car in 5052-H32 aluminum: a perforated pan and back with folded side panels. The Mk.7 cockpit binder listed easy removal as a seat goal, tied to accumulator installation, alongside supporting the driver and fitting drivers of all sizes.",
          "Seat geometry drew on a team mock-cockpit study: 20 team members of different heights and builds sat in an adjustable cockpit rig, giving data on preferred seat angle, visibility, steering-wheel height, and knee and elbow room. The study confirmed that the car should keep a relaxed driving position and set the location of the sub-belt bar. It was a pre-design ergonomics study, not a fit trial of the finished seat."
        ],
        "detailParagraphs": [
          "My responsibility was designing and making the 5052-H32 aluminum driver seat for the Mk.7 Formula SAE car. The seat geometry includes a perforated pan and back with folded side panels.",
          "That defines a design-and-fabrication task: develop the seat form and carry it into a physical component for the cockpit. Numerical validation of the seat is separate from the scope presented here."
        ],
        "image": 0,
        "evidence": "Seat CAD",
        "note": "The complete seat geometry, shown without cropping its edges."
      },
      {
        "id": "fit",
        "label": "Fabrication",
        "title": "The seat in the cockpit",
        "paragraphs": [
          "The Mk.7 seat design became a physical cockpit component, retaining the folded sides and perforated surfaces visible in the design record.",
          "Mk.6 drivers reported sliding around in the seat, so the Mk.7 design review proposed angling the seat’s side walls inward; the seat also carries flanges along the hip area for stiffer side support. The cockpit photograph places the finished seat beside the surrounding frame and controls."
        ],
        "detailParagraphs": [
          "The work translated the Mk.7 seat geometry into the physical cockpit component. The folded sides and perforated surfaces are the principal features visible in the design record.",
          "The cockpit photograph shows the surrounding frame and controls, giving the fabrication a vehicle context rather than presenting it as an isolated part."
        ],
        "image": 2,
        "evidence": "Mk.7 cockpit",
        "note": "The Mk.7 cockpit surrounding the seat."
      },
      {
        "id": "interfaces",
        "label": "Interfaces",
        "title": "Seat and vehicle interfaces",
        "paragraphs": [
          "The seat bolts to the chassis at multiple points through weld nuts, an approach carried over from Mk.6 to reduce the tools and handling needed to remove and reinstall it; the multiple bolted points also restrain bending of the sheet and make the seat stronger. On Mk.6 the seat had no opening for the anti-submarine belts, so they wrapped around the side of the seat; the Mk.7 seat pan has an opening for them, and their mounting points moved to a dedicated chassis bar under the driver.",
          "The seat works with a purchased six-point FIA racing harness whose anti-submarine straps pass through that opening to the chassis bar. Removable foam seat pads adjust each driver’s head position and line of sight, so drivers of different heights can use the same seat."
        ],
        "detailParagraphs": [
          "The seat occupies space shared with chassis tubes, steering hardware, and other cockpit components. Those neighboring parts explain why the seat shape and its installation context belong in the same review.",
          "The vehicle photographs retain that relationship for inspection. They support discussion of geometry and access without assigning driver-fit trials or dimensions from a different car."
        ],
        "image": 3,
        "evidence": "Mk.7 vehicle",
        "note": "The car in its broader build context."
      },
      {
        "id": "validation",
        "label": "Review",
        "title": "Design, fabrication, and supporting evidence",
        "paragraphs": [
          "The documented contribution is the Mk.7 seat’s design and fabrication, supported by CAD, cockpit context, and vehicle photographs. The original seat-support analysis image records related engineering work.",
          "The build record establishes design and manufacturing responsibility. The simulation gives a displacement, not a strength margin; a detailed rework history still requires its own evidence."
        ],
        "detailParagraphs": [
          "The delivered contribution is Mk.7 seat design and fabrication. The gallery combines the CAD, cockpit context, vehicle photographs, and the original seat-support analysis image.",
          "The analysis image helps explain the surrounding engineering work, while the build record establishes my manufacturing responsibility. Numerical structural results and a detailed rework history require their own confirmed evidence."
        ],
        "image": 1,
        "evidence": "Support FEA",
        "note": "Original saved study: 890 N on the back, 15.67 mm at most. The re-run at 778 N, about 1 g, gives 14.3 mm."
      }
    ],
    "next": "lineFollower"
  },
  materialTest: {
    "number": "07",
    "title": "Material measurements.",
    "label": "Olin Vine Robotics Lab / Instron testing",
    deck: "Tensile and bending tests that give the vine model measured stiffness.",
    description: "Membrane tension and rod bending tests connect specimen preparation, fixture limits, data fitting, and uncertainty to the vine model.",
    engineering: {
      "goal": "Measure the membrane and rod stiffness used by the cross-section model instead of assuming literature values.",
      "constraints": [
        "Available grips require an adapted 100 mm gauge length for membrane tests.",
        "Fabric directionality, sample scatter, fitting-window curvature, and irregular bamboo geometry."
      ],
      "checks": [
        [
          "Membrane directional response",
          "30 tensile specimens: MD, TD, 45° fabric, and LDPE",
          "Fabric moduli: 76.30, 69.89, and 41.78 MPa; LDPE: 100.96 MPa.",
          "Measured + fitted"
        ],
        [
          "Repeatability and fit quality",
          "Group scatter and least-squares fit review",
          "Coefficients of variation 4.0% (MD), 3.5% (TD), 2.4% (45°) and 5.0% (LDPE); on-axis fabric R² 0.992 (MD) and 0.993 (TD), with lower 45° and LDPE fits.",
          "Statistical check"
        ],
        [
          "Rod bending input",
          "11 rods in three-point bending over a 73.37 mm span",
          "81.7 ± 7.7 N/mm stiffness; EI = 0.672 ± 0.063 N·m²; all rod fits R² > 0.999.",
          "Measured + derived"
        ],
        [
          "Rod geometry interpretation",
          "Confirmed 5.79–6.33 mm diameter range",
          "Historical E conversion requires rechecking; measured stiffness and EI remain usable independently of that convention.",
          "Review finding"
        ]
      ],
      "iteration": "Pilot tests supported treating LDPE as direction-independent, while fabric required three directions. The diameter review keeps the rod result at the measured stiffness / derived EI level until the historical E conversion is corrected."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/materialTest-wide-1800.webp?v=068925b08a8d",
      "alt": "Single-column tensile testing machine with a clear film held between its two grips.",
      "caption": "The tensile-testing apparatus used to illustrate specimen loading.",
      "kind": "Display reconstruction",
      "srcset": "assets/editorial/neutral-20260915/materialTest-wide-480.webp?v=4f1b6bd5723c 480w, assets/editorial/neutral-20260915/materialTest-wide-960.webp?v=19302d4e4b56 960w, assets/editorial/neutral-20260915/materialTest-wide-1800.webp?v=068925b08a8d 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Specimen preparation, Instron testing, stiffness fitting, and material inputs for the cross-section model."
      ],
      [
        "Result",
        "30 membrane specimens and 11 bamboo rods: directional fabric stiffness and rod EI = 0.672 ± 0.063 N·m²."
      ],
      [
        "Status",
        "Stiffness inputs measured; the historical rod modulus awaits a diameter-convention recheck."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Material inputs for deformation modeling",
        "paragraphs": [
          "Separate tensile and bending tests supplied the membrane and bamboo stiffness inputs used directly by the vine cross-section model, reducing reliance on generic material assumptions.",
          "TPU-coated woven fabric required MD, TD, and 45° specimens. Pilot tests supported treating LDPE film as direction-independent; bamboo reinforcement needed a separate bending measurement."
        ],
        "detailParagraphs": [
          "The vine cross-section model takes membrane stiffness and bamboo bending stiffness directly. Using generic material values would carry those assumptions into every predicted deformation.",
          "The test plan therefore separated TPU-coated fabric by direction, LDPE film, and bamboo reinforcement. Pilot tests supported treating LDPE as direction-independent; the woven fabric required MD, TD, and 45° specimens."
        ],
        "image": 0,
        "evidence": "Measured tensile curves",
        "note": "Individual specimens and group means over the first 25 mm of extension."
      },
      {
        "id": "method",
        "label": "Method",
        "title": "Tensile procedure and modulus fitting",
        "paragraphs": [
          "Thirty specimens compared fabric direction and LDPE: seven MD, seven TD, eight 45°, and eight film samples. The ASTM D882-based procedure adapted the nominal 250 mm gauge length to 100 mm for the available grips.",
          "Before each tensile test, the initial jaw-to-jaw separation was measured with a digital caliper and recorded as that specimen’s gauge length (99.79–100.26 mm). Width and thickness were measured on every specimen and multiplied to give its cross-sectional area (2.39–5.47 mm²). Strain-rate-based speeds and controlled conditions supported comparison, and least-squares modulus fits used explicit strain windows."
        ],
        "detailParagraphs": [
          "The 30 tensile specimens included seven MD, seven TD, eight 45° fabric, and eight LDPE samples. The ASTM D882-based procedure used a 100 mm gauge length adapted from the nominal 250 mm to fit the available grips, with speeds following the strain-rate rule.",
          "Measured dimensions and controlled conditions supported comparison between groups. Least-squares fits used the documented strain windows; this made the fitting choice explicit rather than treating modulus as a direct machine readout."
        ],
        "image": 1,
        "evidence": "Test apparatus",
        "note": "The Instron 3345 frame and tensile grips."
      },
      {
        "id": "direction",
        "label": "Validation",
        "title": "Directional stiffness and fit limits",
        "paragraphs": [
          "Fabric stiffness measured 76.30 MPa in MD, 69.89 MPa in TD, and 41.78 MPa at 45°, supporting an orthotropic description. Solving the plane-stress orthotropic relation through the three measured mean moduli gives the uniaxial modulus at any in-plane angle, with its minimum near 46°.",
          "Coefficients of variation were 4.0% (MD), 3.5% (TD), 2.4% (45°) and 5.0% (LDPE). On-axis fits reached R² 0.992 (MD) and 0.993 (TD), while curvature reduced R² to 0.967 for 45° fabric and 0.950 for LDPE, limiting confidence in a single fitted modulus."
        ],
        "detailParagraphs": [
          "The fabric measured 76.30 MPa in MD, 69.89 MPa in TD, and 41.78 MPa at 45°. The much softer off-axis response supports an orthotropic description; the fitted directional curve has a minimum near 46°.",
          "Group scatter was about 5% of the mean or less. The 45° and LDPE fits had lower R² values, 0.967 and 0.950, due to curvature in the fit windows. Those differences limit the confidence appropriate for a single fitted modulus."
        ],
        "image": 11,
        "evidence": "Measured inputs and fitted model",
        "note": "Directional modulus inferred from the three measured fabric directions."
      },
      {
        "id": "bending",
        "label": "Result & review",
        "title": "Bamboo bending stiffness",
        "paragraphs": [
          "Eleven rods tested over a 73.37 mm span gave 81.7 ± 7.7 N/mm stiffness and EI = 0.672 ± 0.063 N·m², and every linear fit had R² above 0.999. Bending stiffness varied more from rod to rod than the membrane groups did: 9.4% across the eleven bamboo rods.",
          "The measured 5.79–6.33 mm dimensions are diameters. The historical modulus conversion needs that convention rechecked, so bending stiffness EI remains the primary model input."
        ],
        "detailParagraphs": [
          "Eleven rods selected for straightness were tested over a 73.37 mm span. Linear force–deflection fits gave 81.7 ± 7.7 N/mm stiffness, with R² above 0.999 for every rod; the central-load beam relation gives EI = 0.672 ± 0.063 N·m².",
          "The measured 5.79–6.33 mm dimensions are diameters. The historical material-modulus conversion needs that convention rechecked, so EI remains the primary model input. This preserves the useful bending result while keeping the geometry-dependent calculation open."
        ],
        "image": 12,
        "evidence": "Measured bending curves",
        "note": "Force–deflection data for all eleven tested bamboo rods."
      }
    ],
    "recordNote": "The tensile gauge length was adapted to the available grips; the rod tests use a documented repeatable fixture and fitting procedure. The animated deformation is illustrative. The original per-rod EI / E plot is retained as a historical calculation: with 5.79–6.33 mm confirmed as diameter, its E conversion requires review. No corrected modulus is reported; force–deflection stiffness and EI remain the direct bending-test results.",
    "next": "aura"
  },
  ansysCfd: {
    "title": "Agent-based CFD.",
    "label": "Ansys Fluent / PyFluent automation",
    deck: "Make an automated CFD run inspectable and repeatable.",
    description: "An agent workflow built around solver readback, mesh recovery, and explicit limits on what the aerodynamic results can support.",
    engineering: {
      "goal": "Enable an AI coding agent to run a headless CFD process whose settings, artifacts, and limitations can be independently inspected.",
      "constraints": [
        "Fluent 2024 R1 API behavior, geometry fidelity, unattended execution, and license/process cleanup.",
        "Mesh quality, boundary-layer resolution, reference dimensions, and convergence limit the strength of aerodynamic conclusions."
      ],
      "checks": [
        [
          "Correct solver setup",
          "Read back Mach number and flow direction; stop on mismatch",
          "Silent setting failures become detectable failures rather than plausible-looking outputs.",
          "Workflow verification"
        ],
        [
          "Recoverable automation",
          "Record observed faults and verified recovery procedures",
          "11 failures documented, including import crashes, report loops, and orphaned MPI processes.",
          "Observed failures"
        ],
        [
          "Traceable visual output",
          "Separate 400-iteration reconstruction linked to saved solution data",
          "Surface pressure and streamlines come from the reconstructed solver output.",
          "Solver-derived"
        ],
        [
          "Aerodynamic credibility",
          "Review mesh, numerics, and reference assumptions",
          "Display reconstruction is qualitative: no prism layers or mesh-independence study, and very poor minimum cell quality.",
          "Limited validation"
        ]
      ],
      "iteration": "The mesh failure changed the automation path; silent setting failures changed the verification gates. Aerodynamic design use would require improved mesh quality, boundary-layer resolution, and a convergence / validation study beyond the completed process demonstration."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/ansysCfd-wide-1800.webp?v=4939c9fb3c04",
      "alt": "Javelin pressure field and numerical flow paths at the beginning of the flow sequence.",
      "caption": "Qualitative pressure and flow visualization around the Javelin airframe.",
      "kind": "Numerical field visualization",
      "srcset": "assets/editorial/neutral-20260915/ansysCfd-wide-480.webp?v=f4355c0a3fd6 480w, assets/editorial/neutral-20260915/ansysCfd-wide-960.webp?v=d8e7f9aab982 960w, assets/editorial/neutral-20260915/ansysCfd-wide-1800.webp?v=4939c9fb3c04 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Individual project — PyFluent workflow, reference scripts, solver checks, failure recovery, and credibility reporting."
      ],
      [
        "Result",
        "Reusable teaching package covering 11 observed failures and a conforming-mesh fix for lost surface fidelity."
      ],
      [
        "Status",
        "Process demonstration complete; results are process-validation level, not design-grade aerodynamics."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Inspectable solver automation",
        "paragraphs": [
          "The workflow makes headless Fluent operation inspectable through saved geometry, settings, outputs, and failure context. An AI coding agent uses PyFluent for solver launch, file handling, monitoring, post-processing, and reporting.",
          "The teaching case prescribes Javelin at 300 km/h and Mach 0.245. These are simulation conditions, without a corresponding flight-performance claim."
        ],
        "detailParagraphs": [
          "The question was whether an AI coding agent could operate Fluent through PyFluent without the desktop GUI and still produce an inspectable engineering record. Successful execution alone was insufficient: the workflow had to preserve geometry, settings, outputs, and failure context.",
          "The original teaching case prescribes Javelin at 300 km/h, Mach 0.245. That is a simulation condition, not a flight result. The package covers launching the solver, file handling, monitoring, post-processing, and reporting."
        ],
        "image": 4,
        "evidence": "Workflow execution record",
        "note": "Background tasks coordinating a headless Fluent solve."
      },
      {
        "id": "mesh",
        "label": "Iteration",
        "title": "Conforming mesh after wrap failure",
        "paragraphs": [
          "A conforming multi-region mesh replaced the first wrap mesh after it lost CAD surface fidelity and resisted reliable headless refinement.",
          "One pressure-far-field boundary preserved smoother surface representation and avoided brittle region extraction. This revision addressed geometry and automation failures; successful execution still leaves mesh accuracy to be checked separately."
        ],
        "detailParagraphs": [
          "The first wrap mesh ran, but lost CAD surface fidelity and resisted reliable headless refinement. That failure made a superficially successful solve an unsuitable basis for continuing the workflow.",
          "A conforming multi-region mesh with one pressure-far-field boundary preserved a smoother surface representation and avoided brittle region extraction. The change addressed the automation and geometry problem; mesh accuracy still requires its own checks."
        ],
        "image": 0,
        "evidence": "Simulation output",
        "note": "The original conforming Cp result."
      },
      {
        "id": "setup",
        "label": "Verification",
        "title": "Physics readback and failure recovery",
        "paragraphs": [
          "Mach number and flow direction are read back from Fluent, with mismatches stopping the run. The recorded setup uses compressible ideal-gas physics, k–ω SST, Mach 0.245, and a defined angle-of-attack vector.",
          "A recovery catalog converts 11 observed failures into reusable checks, covering import crashes, report loops, premature convergence, and orphaned MPI processes."
        ],
        "detailParagraphs": [
          "The recorded setup uses compressible ideal-gas physics, k–ω SST, Mach 0.245, and a defined angle-of-attack flow vector. Critical Mach and direction settings are read back from Fluent, with mismatches stopping the run.",
          "The recovery catalog covers 11 real failures, including import crashes, interactive report loops, premature convergence, and orphaned MPI processes. Turning those failures into checks made the instructions reusable beyond one successful session."
        ],
        "image": 2,
        "evidence": "Simulation output",
        "note": "The original Mach-plane plot; it accompanies the solver-setting audit."
      },
      {
        "id": "credibility",
        "label": "Results & limits",
        "title": "Qualitative flow and evidence limits",
        "paragraphs": [
          "The deliverable is a reusable solver workflow with instructions, scripts, recovery checks, and quality gates. Estimated reference dimensions keep derived coefficients at process-validation level.",
          "The interactive flow display is a separate 400-iteration reconstruction. Poor minimum cell quality, missing prism layers, first-order numerics, and no mesh-independence study limit it to qualitative interpretation. It neither recovers the missing original solution nor validates aircraft performance."
        ],
        "detailParagraphs": [
          "The deliverable combines a system prompt, SOP, PyFluent playbook, recovery catalog, quality gates, templates, and reference scripts. Estimated reference dimensions keep derived coefficients at process-validation level.",
          "The interactive pressure and streamline display uses a separate 400-iteration reconstruction. Its minimum cell quality, missing prism layers, first-order numerics, and lack of mesh-independence testing limit it to qualitative interpretation; it is not a recovered copy of the missing original solution or evidence of validated aircraft performance."
        ],
        "image": 3,
        "evidence": "Process-validation CFD",
        "note": "Wall shear stress, with credibility limits retained in the technical record."
      }
    ],
    "recordNote": "The animated pressure display is a later qualitative reconstruction, separate from the original gallery and teaching package. Its 400-iteration solve has minimum orthogonal quality around 3.187e-9, no prism boundary layer or grid-independence study, and first-order transport. It does not establish design-grade aerodynamic performance.",
    "next": "steering",
    "downloads": [
      {
        "href": "assets/claude_ansys_cfd.zip",
        "label": "Download CFD package"
      }
    ]
  },
  pool: {
    "number": "12",
    "title": "Pool Sniper.",
    "label": "Assistive mechanism / Powertrain",
    deck: "A compact pool cue launcher with laser aiming and adjustable shot strength.",
    description: "A compact cue launcher whose working mechanism required changes to plate fabrication, cue machining, and crowded interfaces.",
    engineering: {
      "goal": "Reduce the need for a traditional pool stance and striking motion while keeping aim and shot strength under user control.",
      "constraints": [
        "Compact packaging, adequate pullback force, cue alignment, and accessible physical controls.",
        "Plate tolerances, long-part machining, wire routing, and component access.",
        "At concept review the team named its biggest risks: the rubber tubing breaking or deforming after use, too little motor torque, the motor overheating, a housing that might not be strong enough, and the need to keep the launcher small and portable."
      ],
      "checks": [
        [
          "Adjustable cue launch",
          "Surgical tubing, rack pullback, and sliding release",
          "Mechanism brought to working condition through shop iteration.",
          "Working build"
        ],
        [
          "Mechanical fit",
          "Review early plasma-cut plates during assembly",
          "The aluminum side plate changed to waterjet cutting after tolerance problems.",
          "Process revision"
        ],
        [
          "Cue and base geometry",
          "Long cue machining, manual finishing, and conversational milling",
          "Fabricated cue/base integrated with the loading mechanism.",
          "Fabricated"
        ],
        [
          "Accessible shots",
          "Beginners and people with hand disabilities played pool with it",
          "They played noticeably better than with a standard cue and enjoyed it more.",
          "Observed in play"
        ]
      ],
      "iteration": "Poor plate fit led to a manufacturing-process change. Once the launcher worked, we played pool with it: beginners and people with hand disabilities did noticeably better than with a standard cue. Shot repeatability is the next thing to measure."
    },
    "cover": {
      "src": "assets/editorial/home-models-20261229/pool-wide-1800.webp?v=25d816836476",
      "alt": "Pool Sniper: a motorized pool-cue launcher with a clear side, blue printed trigger and battery box, bent steel top and laser mount.",
      "caption": "The Pool Sniper cue launcher and pullback mechanism.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/home-models-20261229/pool-wide-480.webp?v=0408cc1c72f4 480w, assets/editorial/home-models-20261229/pool-wide-960.webp?v=ca52dc03ae01 960w, assets/editorial/home-models-20261229/pool-wide-1200.webp?v=f446e901030a 1200w, assets/editorial/home-models-20261229/pool-wide-1800.webp?v=25d816836476 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Pool cue and cue-base fabrication within the team launcher project."
      ],
      [
        "Result",
        "Working launcher with laser aiming and adjustable shot strength. Beginners and people with hand disabilities played noticeably better with it than with a standard cue."
      ],
      [
        "Status",
        "Working prototype, played in the pool room. Shot repeatability has not been measured."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Adjustable cue power and aiming",
        "paragraphs": [
          "The launcher started from a local need: pool is one of the most popular games at Olin, but it is not beginner-friendly, especially for people with disabilities or eye conditions. The team set out to build a shooter that could make the shot without any pool experience, with laser alignment and a physical release setting to choose shot direction and strength.",
          "The compact team mechanism aims to provide break-shot power. My documented contribution was the cue and cue base."
        ],
        "detailParagraphs": [
          "The launcher is intended for beginners and users who find traditional cue stance, sighting, or striking difficult. It aims to provide break-shot power and adjustable strength within a compact package.",
          "Laser alignment and a physical release setting let the user choose where and how hard to shoot. My documented contribution was the cue and cue base within the team’s complete mechanism."
        ],
        "image": 0,
        "evidence": "Mechanism CAD",
        "note": "The complete launcher and its aiming and pullback layout."
      },
      {
        "id": "mechanism",
        "label": "Decisions",
        "title": "Tubing storage and trigger position",
        "paragraphs": [
          "Surgical tubing stores energy as a chain-driven rack and pinion pull back the cue. The trigger latch holds the cue and can be released at any point along the loading track, so the release position sets the shot.",
          "The motor drives the pinion through a chain drive whose ratio was chosen to give enough torque to load the cue; an adjustable tensioner reduces chain skipping. The bottom slider supports the rack against tubing tension, and laser aiming and switch actuation connect the mechanism to the player’s controls."
        ],
        "detailParagraphs": [
          "Surgical tubing stores energy during cue pullback. A rack and pinion load the cue through a chain-and-sprocket drive, while a sliding trigger selects the release position.",
          "The bottom slider supports the rack against tubing tension. This arrangement puts power adjustment at the mechanism, while the laser and switch provide an aiming and actuation interface."
        ],
        "image": 1,
        "evidence": "Assembly CAD",
        "note": "The exploded layout separates drive, cue, and release components."
      },
      {
        "id": "build",
        "label": "Iteration",
        "title": "Waterjet fit and cue machining",
        "paragraphs": [
          "At concept review the team planned a process for each part: CNC milling for the sprocket mounts, 3D printing for the rack and pinion, waterjet cutting and CNC for the trigger parts, and the lathe for the latch pins. Plasma-cut parts, however, could not hold the hole and joint tolerances the crowded mechanism needed, even after hours of sanding and angle grinding, so the team switched those parts to the waterjet, which cuts far more accurately.",
          "To keep the long cue’s diameter consistent, I learned long-part lathe techniques for holding tight tolerances from the shop assistants, while a conversational mill handled the intricate cue base. Wire lengths and routing also had to clear the moving assembly."
        ],
        "detailParagraphs": [
          "Early plasma-cut plates had poorly controlled tolerances. The final build used waterjet parts to improve fit, changing the manufacturing route in response to assembly problems.",
          "Long cue machining required manual finishing to maintain diameter, and the cue base used a conversational mill for its intricate geometry. Wire lengths and routing also had to fit around the compact moving assembly."
        ],
        "image": 2,
        "evidence": "Fabrication evidence",
        "note": "An early plasma-cut plate; the source notes describe the later process change."
      },
      {
        "id": "iteration",
        "label": "Review",
        "title": "Working prototype and user tests",
        "paragraphs": [
          "Shop iteration produced a working cue-loading and release prototype with laser aiming and adjustable shot strength; the launcher was working 48 hours before the project deadline.",
          "We played pool with it in the pool room. Beginners and people with hand disabilities played noticeably better with the Pool Sniper than with a standard cue, and they enjoyed the game more. This is what we saw in play; shot repeatability has not been measured."
        ],
        "detailParagraphs": [
          "Shop iteration brought the launcher to working condition. That result establishes the cue-loading and release mechanism as a physical prototype, with laser aiming and adjustable shot strength built into the interaction.",
          "The next check is repeatable shot behavior. That would evaluate the original aiming objectives beyond the fabrication and integration evidence shown here."
        ],
        "image": 3,
        "evidence": "The working launcher.",
        "note": "",
        "pair": [4, 5],
        "pairCaption": "Before the shot, and just after."
      }
    ],
    "recordNote": "The animation follows the launcher’s CAD and illustrates pullback and release. It does not establish exact tooth contact or measured launch force.",
    "next": "telecaster"
  },
  lineFollower: {
    "number": "11",
    "title": "LineFollower robot.",
    "label": "Olin PIE / Embedded hardware",
    deck: "A small robot car that follows a track, built twice in two weeks.",
    description: "Two robot generations in two weeks: wider sensor spacing, a second car 33.6% lighter before its tail ballast, and an 18-second lap against an under-15-second target.",
    engineering: {
      "goal": "Complete a Spa-Francorchamps-inspired line course in under 15 seconds.",
      "constraints": [
        "Two-week build, compact packaging, sharp turns, and accessible wiring for repeated tuning.",
        "Sensor coverage, mass, available battery power, and the balance between forward speed and steering correction."
      ],
      "checks": [
        [
          "Lap-time target",
          "Recorded run on the course",
          "18 s best recorded lap; under-15-second target not reached.",
          "Measured"
        ],
        [
          "Sharp-turn detection",
          "Compare 4 mm and 8 mm sensor pitch at 6 mm mounting height",
          "Selected 8 mm spacing for wider line-detection coverage.",
          "Test-driven revision"
        ],
        [
          "Lower moving mass",
          "Battery and chassis redesign",
          "428 g → 284 g whole-robot mass before the tail ballast, a 33.6% reduction.",
          "Measured comparison"
        ],
        [
          "Usable feedback control",
          "Separate base/steering speeds with serial Kp adjustment",
          "Successful run used off-center feedback and dedicated outer-sensor turn detection.",
          "Tested configuration"
        ]
      ],
      "iteration": "Track problems drove wider sensing, lighter hardware, and a tunable controller. The 18 s result gives a clear remaining gap: improve speed through the course while retaining reliable sharp-turn detection."
    },
    "cover": {
      "src": "assets/editorial/home-models-20261227/lineFollower-wide-1800.webp?v=149205fcc6d6",
      "alt": "The second line-following car: black printed chassis, orange wheels, teal controller board and its solid ballast wing.",
      "caption": "The finished second car, with its controller, front sensing, and tail ballast.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/home-models-20261227/lineFollower-wide-480.webp?v=baf60bbde061 480w, assets/editorial/home-models-20261227/lineFollower-wide-960.webp?v=248210a7da8c 960w, assets/editorial/home-models-20261227/lineFollower-wide-1200.webp?v=271c100c12f7 1200w, assets/editorial/home-models-20261227/lineFollower-wide-1800.webp?v=149205fcc6d6 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Two-person team project — I selected the sensors and designed the circuit; the team’s work covered compact packaging, motor integration, and controller tuning."
      ],
      [
        "Result",
        "33.6% lighter before the tail wing, from 428 g to 284 g, with sensor pitch widened from 4 to 8 mm. Best recorded lap: 18 s, after both changes.",
        "33.6%"
      ],
      [
        "Status",
        "Built and run on the course; the original under-15-second target was not reached."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Lap target and corner detection",
        "paragraphs": [
          "The two-week project targeted a lap below 15 seconds on a Spa-Francorchamps-inspired course. Sharp-turn detection had to support that whole-course goal alongside straight-line speed.",
          "An Arduino Mega, motor drivers, battery, and two-wheel drivetrain fit within a small chassis, with access retained for sensor and controller tuning."
        ],
        "detailParagraphs": [
          "The two-week build targeted a lap below 15 seconds on a Spa-Francorchamps-inspired course. An Arduino Mega, motor drivers, battery, and two-wheel drive had to fit within a small chassis and remain accessible for tuning.",
          "Straight-line speed alone could not satisfy the goal. The sensor layout and controller had to detect sharp turns soon enough for the drivetrain to follow them."
        ],
        "image": 2,
        "evidence": "Prototype hardware",
        "note": "The source gallery identifies this prototype as 428 g."
      },
      {
        "id": "packaging",
        "label": "Iteration",
        "title": "Battery mass and service access",
        "paragraphs": [
          "We built two generations in two weeks, and the second is much lighter. Battery and chassis changes reduced total mass from 428 g to 284 g before the tail wing, a documented 33.6% reduction. The battery alone changed from 157 g to 37.85 g. The smaller LiHV pack traded battery capacity for lower mass on a short course.",
          "The second car was so light that its rear wheels lost grip, so we added a tail wing of about 35 g, printed solid in PETG. The wing is ballast only and has no aerodynamic effect. Short wires and accessible connectors retained sensor and drivetrain service access."
        ],
        "detailParagraphs": [
          "The battery changed from a 157 g, 12 V / 3000 mAh Li-ion unit to a 37.85 g, 11.4 V / 450 mAh LiHV unit. With the chassis redesign, total mass fell from 428 g to 284 g, a documented 33.6% reduction.",
          "That choice traded battery capacity for lower mass in a short-course task. Short wires and accessible connectors preserved the ability to swap sensors and drive hardware after assembly."
        ],
        "image": 1,
        "evidence": "Wiring and packaging",
        "note": "Arduino Mega and wiring in the build captioned 284 g."
      },
      {
        "id": "tuning",
        "label": "Sensing & control",
        "title": "Sensor coverage and feedback tuning",
        "paragraphs": [
          "8 mm sensor spacing replaced 4 mm for wider sharp-turn coverage. Fourteen channels form two arrays mounted 6 mm above the floor. White tape read 80 to 270 on the 0 to 1023 scale; the grey and black floor read about 700 to 900.",
          "Off-center feedback separates base and steering speeds: an outermost sensor detects a sharp turn, while the inner 12 follow ordinary curves. With the tape in the gap between the arrays, no sensor sees it and both wheels run at base speed; the further it moves to one side, the more the wheel speeds differ. At a sharp turn the car turns in three fixed steps: until the outer sensor loses the tape, until it sees it again, then until an inner sensor finds it. Serial Kp adjustment shortened controller tuning."
        ],
        "detailParagraphs": [
          "I compared 4 mm and 8 mm sensor spacing, choosing 8 mm to expand line-detection coverage in sharp turns. Fourteen channels form two seven-sensor arrays, mounted 6 mm above the floor.",
          "The successful controller used off-center feedback with separate base and steering speeds. The two outermost sensors identify sharp turns, while the inner 12 handle ordinary line following; serial Kp adjustment shortened the tuning loop."
        ],
        "image": 1,
        "evidence": "Integrated electronics",
        "note": "The wiring photograph documents the interfaces used during tuning."
      },
      {
        "id": "result",
        "label": "Validation",
        "title": "18-second lap and remaining gap",
        "paragraphs": [
          "The best recorded lap was 18 seconds, demonstrating an integrated robot while missing the under-15-second goal.",
          "The next iteration needs more course speed while retaining reliable corner detection. Separately, 100 N chassis FEA predicts 1.29 mm deformation; that structural result does not establish track performance."
        ],
        "detailParagraphs": [
          "The best recorded lap was 18 seconds. This demonstrated a working integrated robot and a successful controller configuration, but it did not meet the original under-15-second goal.",
          "The result connects the next iteration to an observable gap: retain reliable corner detection while increasing course speed. The separate 100 N chassis FEA, predicting 1.29 mm deformation, evaluates a structural case rather than proving track performance."
        ],
        "image": 0,
        "evidence": "Built-system evidence",
        "note": "The complete robot package preserved in the original gallery."
      }
    ],
    "next": "pool"
  },
  formlabs: {
    "title": "Smelly.",
    "label": "Formlabs hackathon / Mechanical hardware",
    deck: "Build the dispensing motion, then test its duty cycle.",
    description: "Gantry and actuator development for a 2.5-day perfume-machine sprint, where sustained operation exposed a thermal constraint.",
    engineering: {
      "goal": "Move a pipette between six fragrance bases and actuate dispensing from a digital scent profile.",
      "constraints": [
        "2.5-day hackathon, available printers/components, motion-critical fits, and integration time.",
        "Actuator force, stroke, packaging, driver current, and sustained runtime."
      ],
      "checks": [
        [
          "Mechanical integration",
          "Printed gantry and actuator assembly",
          "Custom mechanisms built for the six-fragrance prototype.",
          "Fabricated prototype"
        ],
        [
          "Actuation architecture",
          "Lead-screw and rack-and-pinion concepts",
          "Compared under the sprint’s fabrication and packaging constraints.",
          "Design comparison"
        ],
        [
          "Continuous-duty behavior",
          "Sustained operation of the stepper lead-screw actuator",
          "Overheating exposed a thermal limit; the team also debugged DRV8824 current control.",
          "Observed failure"
        ]
      ],
      "iteration": "The prototype shifted actuator selection from force/stroke/fit to include duty cycle and driver current. A revised actuator or current/cooling strategy needs a repeat run before continuous dispensing can be claimed."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/formlabs-wide-1800.webp?v=8ee38bc86fde",
      "alt": "Smelly perfume mixer with its white structure and steel guide rods.",
      "caption": "The Smelly gantry and dispensing hardware.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/formlabs-wide-480.webp?v=1e2e276204d5 480w, assets/editorial/neutral-20260915/formlabs-wide-960.webp?v=e0b45afb0739 960w, assets/editorial/neutral-20260915/formlabs-wide-1800.webp?v=8ee38bc86fde 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Mechanical gantry and linear-actuator design/fabrication for Team Scent-A-Tubbies."
      ],
      [
        "Result",
        "Gantry and actuators built in 2.5 days; continuous operation overheated the stepper lead-screw actuator."
      ],
      [
        "Status",
        "Hackathon prototype; continuous dispensing is not claimed without a revised actuator and a repeat run."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Six-base fragrance dispensing",
        "paragraphs": [
          "Smelly combines a gantry and pipette to dispense mixtures from intensity settings for six fragrance bases. The 2.5-day hackathon required time for printing, assembly, and complete-machine testing.",
          "Smelly was built by a four-person team at the Formlabs IAP Hackathon 2026: two members with mechanical-engineering backgrounds and two with electrical and computer engineering. I owned the gantry and linear actuators; teammates integrated software and dispensing."
        ],
        "detailParagraphs": [
          "Smelly accepts intensity settings for six fragrance bases, then uses a gantry and pipette to carry out the requested mixture. The mechanical task was to position the dispensing hardware and actuate it within a 2.5-day hackathon.",
          "I owned the gantry and linear actuators; teammates integrated software and dispensing. Printing and assembly had to leave enough time to test the complete machine."
        ],
        "image": 0,
        "evidence": "Integrated prototype",
        "note": "The gantry and fragrance bottles in the built machine."
      },
      {
        "id": "decisions",
        "label": "Tradeoffs",
        "title": "Actuator choice and print schedule",
        "paragraphs": [
          "Motion-critical fits took priority when comparing stepper lead-screw and rack-and-pinion concepts. The actuator had to meet motion and packaging needs within the sprint’s printing, assembly, and debugging time.",
          "Formlabs Form 4 resin printing supported detailed parts, and Bambu Lab P1S FDM printing enabled quick iterations before integration; I brought my own Bambu Lab printer to the event."
        ],
        "detailParagraphs": [
          "The mechanical concepts included a stepper lead screw and a rack-and-pinion actuator. Selection had to consider required motion and packaging alongside what could be printed, assembled, and debugged during the sprint.",
          "Formlabs Form 4 resin printing supported detailed parts, while Bambu Lab P1S FDM printing enabled quick iteration. Motion-critical fits received priority because they determined whether integration could proceed."
        ],
        "image": 1,
        "evidence": "Actuator integration",
        "note": "Original actuator wiring and hardware documentation."
      },
      {
        "id": "build",
        "label": "Integration",
        "title": "Pipette positioning and motor current",
        "paragraphs": [
          "The printed gantry indexed the pipette between fragrance bases. A Raspberry Pi and touch screen provided the interface, with USB serial linking the Pi and Arduino.",
          "Debugging DRV8824 current control and tuning its limit connected the electrical settings to the actuator’s actual force and heat during operation."
        ],
        "detailParagraphs": [
          "The printed gantry indexed the pipette between fragrance bases. A Raspberry Pi and touch screen formed the interface, with USB serial connecting the Pi and Arduino.",
          "The team debugged the DRV8824 current control and tuned its current limit. This linked the electrical drive setting to the real actuator, where force and heat could be observed together."
        ],
        "image": 2,
        "evidence": "Dispensing test setup",
        "note": "The gantry and bottles arranged for testing."
      },
      {
        "id": "learning",
        "label": "Test & revision",
        "title": "Actuator overheating and duty cycle",
        "paragraphs": [
          "Sustained operation overheated the stepper lead-screw actuator, exposing a duty-cycle limit after the mechanism met its immediate motion and packaging needs.",
          "Runtime, current setting, and heat removal must therefore join force and stroke in the next selection; continuous dispensing needs repeat testing of a revised configuration before overheating is resolved. The team’s final presentation lists two fabrication issues besides the actuator: press-fit tolerances, worked around on site with a drill and force, and an incorrect print setup."
        ],
        "detailParagraphs": [
          "Sustained operation overheated the stepper lead-screw actuator. A mechanism that met the immediate motion and packaging needs therefore still had a duty-cycle limitation.",
          "The result changes the next selection criteria: runtime, current setting, and heat removal belong alongside force and stroke. Continuous dispensing needs a repeat test of the revised configuration before that issue can be considered closed."
        ],
        "image": 3,
        "evidence": "Final prototype presentation",
        "note": "The integrated machine at the end of the sprint."
      }
    ],
    "next": "steering"
  },
  telecaster: {
    "number": "13",
    "title": "Telecaster guitar.",
    "label": "CNC / Woodworking & electronics",
    deck: "A playable electric guitar with a body I built from raw walnut.",
    description: "Material cost, CNC setup, drilling templates, and finish sequencing connected the body geometry to working guitar hardware.",
    engineering: {
      "goal": "Make a playable electric guitar by fabricating the body and integrating the purchased hardware and electronics.",
      "constraints": [
        "Material cost, glued-blank preparation, CNC hold-downs, and alignment of pockets and drilled holes.",
        "Wiring access before finishing and drying time between successive finish coats."
      ],
      "checks": [
        [
          "Usable raw body stock",
          "Walnut glue-up with Titebond III and overnight clamping",
          "Smaller pieces formed the blank used for machining.",
          "Fabricated"
        ],
        [
          "Hardware and wiring fit",
          "Pocket checks and laser-cut drilling templates",
          "Routing and drilling completed before sanding and finishing.",
          "In-process checks"
        ],
        [
          "Playable assembly",
          "Stringing and operation of pickups, controls, and output",
          "Completed guitar is playable with Fender Deluxe Drive pickups.",
          "Functional result"
        ]
      ],
      "iteration": "Pocket and drilling checks occurred before the finish made rework more costly. Repeated preparation, drying, and coats extended finishing beyond a week, showing how process sequence shaped the final build."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/telecaster-wide-1800.webp?v=878b56f5406b",
      "alt": "Finished white Telecaster-style guitar with a red pickguard, seen from the front.",
      "caption": "The finished Telecaster-style guitar and its body hardware.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/telecaster-wide-480.webp?v=f3f6071661ee 480w, assets/editorial/neutral-20260915/telecaster-wide-960.webp?v=9b8c76bead9c 960w, assets/editorial/neutral-20260915/telecaster-wide-1800.webp?v=878b56f5406b 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Individual project — solo build covering walnut-body preparation, ShopBot machining, drilling fixtures, finishing, and electronics installation."
      ],
      [
        "Result",
        "Raw walnut to instrument: glued blank, ShopBot-routed pockets, and template-checked drilling after CNC."
      ],
      [
        "Status",
        "Complete: strung and playable, with working Fender Deluxe Drive pickups, controls, and output jack."
      ]
    ],
    chapters: [
      {
        "id": "material",
        "label": "Requirements",
        "title": "Walnut glue-up and stock cost",
        "paragraphs": [
          "Smaller walnut pieces made the guitar body more economical than a single large blank. Titebond III and overnight clamping prepared the glue-up for machining.",
          "That material route traded lower stock cost for preparation and waiting time, while keeping the objective of a playable instrument built from raw materials."
        ],
        "detailParagraphs": [
          "The objective was a playable guitar with a body made from raw materials. Smaller walnut pieces provided a cost-effective alternative to sourcing a single large blank.",
          "Titebond III and overnight clamping prepared the glue-up for machining. This reduced the stock cost while adding preparation and waiting time before the CNC stage."
        ],
        "image": 4,
        "evidence": "Material preparation",
        "note": "Body pieces clamped during glue-up."
      },
      {
        "id": "machining",
        "label": "Manufacturing",
        "title": "Body routing and wiring access",
        "paragraphs": [
          "ShopBot toolpaths cut the body outline, electronics pocket, and wiring channels. Hold-down planning kept the blank controlled while preserving access for those cuts.",
          "The inner wire holes were drilled in the strips before the glue-up, because a drill could not reach them in the finished board. The slot in the front face was cut directly on the ShopBot, and the output-jack hole in the side was drilled later, located with the template. All of it came before sanding and finishing, while the body remained accessible."
        ],
        "detailParagraphs": [
          "ShopBot toolpaths routed the body outline, electronics pocket, and wiring channels. Hold-down planning had to preserve access for machining while controlling the blank.",
          "Pre-drilled wiring paths and pocket checks preceded sanding and finishing. Verifying those interfaces early kept the later electronics installation connected to the original body geometry."
        ],
        "image": 5,
        "evidence": "CNC fabrication",
        "note": "The walnut body being routed on the ShopBot."
      },
      {
        "id": "fixtures",
        "label": "Verification",
        "title": "Templates for drilling and fit",
        "paragraphs": [
          "Templates I laser-cut myself transferred planned hole locations into hand-drilling operations and checked pocket geometry after CNC machining.",
          "Templates reduced dependence on hand measurements. Checking interfaces before the finish kept fit problems accessible during fabrication and connected assembly features to the body geometry."
        ],
        "detailParagraphs": [
          "Laser-cut templates checked drilling locations and pocket geometry after CNC. They carried the planned hole positions into operations that otherwise depended on individual hand measurements.",
          "Those checks occurred before the surface finish. The sequence made fit problems easier to address while the body was still in its fabrication stage."
        ],
        "image": 6,
        "evidence": "Drilling fixture",
        "note": "The body holes being drilled with a locating jig."
      },
      {
        "id": "finish",
        "label": "Result",
        "title": "A finished, playable guitar",
        "paragraphs": [
          "The completed guitar is strung and playable, with Fender Deluxe Drive pickups, working controls, and an output jack. I built its walnut body from seventeen raw strips.",
          "A brown sealer went on the bare walnut first, then primer, sanding, and repeated white coats from spray cans. Surface preparation, drying, and the coats took more than a week in a temporary paint setup. Electronics installation followed finishing, completing the sequence from walnut glue-up to a functioning instrument."
        ],
        "detailParagraphs": [
          "Sanding, drying, and repeated white coats took more than a week in a temporary paint setup. The time was driven by surface preparation and successive coats, not just the machining stage.",
          "I installed Fender Deluxe Drive pickups and the controls after finishing. The final guitar is strung and playable, with working pickups, controls, and output jack: the functional result of the full manufacturing sequence."
        ],
        "image": 0,
        "evidence": "Finished instrument",
        "note": "The completed Telecaster-style guitar in its case."
      }
    ],
    "next": "education"
  },
  education: {
    "number": "14",
    "title": "Guitar education kit.",
    "label": "STEAM hardware / User testing",
    deck: "An electric guitar kit that students assemble, with a target price of $100.",
    description: "A guitar kit with a $100 target price, revised through age-specific build trials and feedback on wiring, instructions, and classroom use.",
    engineering: {
      "goal": "Offer a hands-on guitar kit at a target price of $100 that students can assemble into a working instrument while learning engineering concepts.",
      "constraints": [
        "Class-session feasibility, first-time builders, sound and playability, durability, and affordable preparation.",
        "Age-dependent confidence, unfamiliar wiring, and the work intentionally completed before students receive the kit."
      ],
      "checks": [
        [
          "Price and preparation",
          "Target price and documented preparation",
          "$100 target price; 3–5 hours to prepare a functional kit.",
          "Target + prototype estimate"
        ],
        [
          "Student assembly time",
          "Two children, ages 8 and 9, then one ninth grader and two eighth graders at a high school",
          "The first build took about 10 minutes with the neck fitted beforehand. The second took about 45 minutes with students fitting the neck. Guided stringing took about 30 more minutes.",
          "Small user trials"
        ],
        [
          "Clarity and challenge",
          "Younger users plus parent/teacher/community feedback",
          "The first build was too short. Parents were concerned about wiring. The second group enjoyed the extra steps but struggled with setup.",
          "Observed feedback"
        ],
        [
          "Early interest",
          "Exploratory parent and child interviews",
          "10 of 14 parents and 7 of 8 children expressed interest in the offering.",
          "Exploratory research"
        ]
      ],
      "iteration": "Feedback favored the STEAM experience and a clearer age fit. Wiring guidance, instructions, and challenge level became design inputs; preparation and guided stringing must remain visible when evaluating classroom time and cost."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/education-wide-1800.webp?v=b73dd2720c2e",
      "alt": "Separated guitar education kit before assembly.",
      "caption": "The guitar education kit in its separated starting layout.",
      "kind": "Project CAD render",
      "srcset": "assets/editorial/neutral-20260915/education-wide-480.webp?v=da4195e24743 480w, assets/editorial/neutral-20260915/education-wide-960.webp?v=750b95301d9b 960w, assets/editorial/neutral-20260915/education-wide-1800.webp?v=b73dd2720c2e 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Team project — designed and fabricated the education kit."
      ],
      [
        "Result",
        "$100 target price; one ninth grader and two eighth graders assembled the second kit in about 45 minutes."
      ],
      [
        "Status",
        "Prototype tested in small user trials; broader classroom trials are needed for repeatable timing."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Kit target price and preparation time",
        "paragraphs": [
          "The kit's target price is $100. Preparing a functional kit took 3–5 hours, making preparation labor part of the delivery model.",
          "The second version was designed for junior high students. Sound, durability, engineering learning, and classroom feasibility shape the assembly experience."
        ],
        "detailParagraphs": [
          "The kit targets middle and high school students assembling working hardware while learning engineering concepts. A $100 target price was intended to broaden access, with sound, durability, and class-session feasibility shaping the product.",
          "The documented prototype took 3–5 hours to prepare. That result supports an early affordability check while making preparation labor an explicit part of the delivery model."
        ],
        "image": 1,
        "evidence": "Product CAD",
        "note": "The guitar concept developed alongside the assembly and teaching experience."
      },
      {
        "id": "assembly",
        "label": "Tradeoffs",
        "title": "Coded assembly and preadjustment",
        "paragraphs": [
          "Letter-coded screws, color-coded solderless wiring, and preassembled shielding reduce unfamiliar operations. Preadjusted neck, bridge, and pickups support playability after assembly.",
          "Those choices make the first build more approachable but move work into preparation. The remaining design question is which student tasks provide useful learning and which mainly add frustration or setup risk."
        ],
        "detailParagraphs": [
          "Letter-coded screws match the instructions. Color-coded solderless wiring and preassembled copper shielding reduce unfamiliar operations, while the neck, bridge, and pickups are pre-adjusted for playability.",
          "Preassembly makes the first build more approachable but transfers work to kit preparation. The design question is which tasks teach something useful and which mainly create frustration or setup risk for beginners."
        ],
        "image": 2,
        "evidence": "Assembly CAD",
        "note": "The exploded view clarifies component relationships; it is not a user-test photograph."
      },
      {
        "id": "testing",
        "label": "Testing",
        "title": "Age-group trials and classroom timing",
        "paragraphs": [
          "Two children, ages 8 and 9, finished the first kit in about 10 minutes. All of the tests took place with the parents' consent. The neck was already fitted, and the children were bored. We added assembly steps, labeled bags and written instructions.",
          "At a high school, one ninth grader and two eighth graders fitted the neck themselves and finished the second build in about 45 minutes. Guided stringing took about 30 more minutes. Difficulty adjusting the neck and string height led us to preadjust the hardware."
        ],
        "detailParagraphs": [
          "Two children, ages 8 and 9, finished the first kit in about 10 minutes with the neck already fitted. One ninth grader and two eighth graders at a high school found the challenge appropriate and assembled the second kit, including the neck, in about 45 minutes.",
          "Guided stringing took about 30 more minutes. Separating body assembly from final setup gives a more useful classroom-time estimate than treating the first 45 minutes as the complete experience."
        ],
        "image": 0,
        "evidence": "Kit documentation",
        "note": "The component layout supplied to the learner."
      },
      {
        "id": "iteration",
        "label": "Iteration",
        "title": "Feedback and next classroom trials",
        "paragraphs": [
          "Feedback favored a STEAM building experience, prioritizing clearer instructions, less intimidating wiring, appropriate challenge, and durability.",
          "Interest interviews were positive for 10 of 14 parents and 7 of 8 children. These small exploratory groups guide the next design questions; broader classroom trials are needed to assess repeatable timing and usability."
        ],
        "detailParagraphs": [
          "The feedback favored a STEAM building experience over a cheap-instrument proposition. Clearer instructions, reduced wiring concerns, and an appropriate challenge level became the priorities; teachers and community educators also emphasized durability.",
          "Interest interviews were encouraging: 10 of 14 parents and 7 of 8 children responded positively. These small exploratory groups help choose the next product questions; broader classroom trials would assess repeatable timing and usability."
        ],
        "image": 1,
        "evidence": "Product CAD",
        "note": "The guitar concept developed alongside the assembly and teaching experience."
      }
    ],
    "recordNote": "The price is a target and the assembly time describes two older testers, not a general classroom benchmark. The animation includes documented display-fit adjustments of about 2.319 mm at the neck and pickup front plate, plus a floor lift; these are illustration clearances, not manufacturing tolerances.",
    "next": "ftc"
  },
  ftc: {
    "number": "15",
    "title": "FTC robot.",
    "label": "Pioneer Robotics / Team 12589",
    deck: "A competition robot that collects, lifts and places cones.",
    description: "Competition robotics connecting intake, transfer, lift, deposit, and autonomous feedback through a championship-winning team season.",
    engineering: {
      "goal": "Collect, transfer, lift, and deposit cones reliably through repeated driver-controlled and autonomous scoring cycles.",
      "constraints": [
        "Mechanism handoffs, field maneuverability, quick repairs, and practice time during a competition season.",
        "Subsystem reach must work with drivetrain motion and autonomous position feedback."
      ],
      "checks": [
        [
          "Complete scoring sequence",
          "Counted releases in one autonomous run",
          "Six cones in about 25 seconds.",
          "Observed in play"
        ],
        [
          "Autonomous positioning",
          "Odometry and encoders with belt-driven mecanum drive",
          "Position feedback supported motion beyond dead reckoning alone.",
          "System architecture"
        ],
        [
          "Competition outcome",
          "2022–2023 season result",
          "Massachusetts Championship Tournament Winning Alliance; Motivate and Gracious Professionalism awards.",
          "Team result"
        ]
      ],
      "iteration": "The six deposits in one autonomous run show the timing of the complete cycle, not the speed of any one mechanism. Reliability was not measured."
    },
    "cover": {
      "src": "assets/editorial/neutral-20260915/ftc-wide-1800.webp?v=131cc1ffd5e2",
      "alt": "Assembled FTC robot with an aluminum lift, red panels and mecanum wheels.",
      "caption": "The FTC robot's drivetrain and cone-handling mechanism.",
      "kind": "Display reconstruction",
      "srcset": "assets/editorial/neutral-20260915/ftc-wide-480.webp?v=b9fae292b6aa 480w, assets/editorial/neutral-20260915/ftc-wide-960.webp?v=e864f3f2bbd7 960w, assets/editorial/neutral-20260915/ftc-wide-1800.webp?v=131cc1ffd5e2 1800w",
      "width": 1800,
      "height": 1200
    },
    summary: [
      [
        "My role",
        "Senior Mechanical Engineer, Pioneer Robotics FTC Team 12589 (2022–2023); contributed to intake, extension, lift, deposit, and drive."
      ],
      [
        "Result",
        "Team result: Massachusetts Championship Tournament Winning Alliance, plus Motivate and Gracious Professionalism awards."
      ],
      [
        "Status",
        "Built and competed through the 2022–2023 season; held the mechanical engineering role from May 2022 to May 2023."
      ]
    ],
    chapters: [
      {
        "id": "constraint",
        "label": "Requirements",
        "title": "Cone handoffs and subsystem scope",
        "paragraphs": [
          "Intake, transfer, lift, and deposit had to hand cones between mechanisms repeatedly while remaining serviceable during the 2022–2023 season.",
          "As Senior Mechanical Engineer on Pioneer Robotics FTC Team 12589, I contributed to the linkage extension, claw and arm intake, string-driven slide, rotational deposit, and mecanum drivetrain. I also instructed and onboarded new team members in mechanical design, CAD, prototyping and shop safety."
        ],
        "detailParagraphs": [
          "The 2022–2023 game required intake, transfer, lift, and deposit to work repeatedly. A successful subsystem had to deliver the cone in a position the next mechanism could use, while remaining serviceable during competition.",
          "As Senior Mechanical Engineer on Pioneer Robotics FTC Team 12589, I contributed across the linkage extension, claw and arm intake, string-driven slide, rotational deposit, and mecanum drivetrain."
        ],
        "image": 0,
        "evidence": "Competition evidence",
        "note": "The robot operating among the cone-scoring elements."
      },
      {
        "id": "mechanisms",
        "label": "Decisions",
        "title": "Linkage reach and scoring sequence",
        "paragraphs": [
          "Linkage extension reduced unnecessary autonomous chassis travel. The claw and arm collect and transfer the cone, a string-driven slide provides height, and rotational deposit completes placement.",
          "Moving positioning work into these mechanisms makes handoff geometry and timing part of the complete scoring sequence, alongside drivetrain motion."
        ],
        "detailParagraphs": [
          "Linkage extension reduced unnecessary autonomous chassis movement. The claw and arm handled collection and transfer, and a string-driven slide supplied the vertical reach for scoring.",
          "Rotational deposit completed the placement sequence. This architecture puts some positioning work into the mechanisms, making their handoffs and timing part of the drivetrain’s task as well."
        ],
        "image": 1,
        "evidence": "Mechanism prototype",
        "note": "The slide mechanism documented during development."
      },
      {
        "id": "integration",
        "label": "Integration",
        "title": "Mecanum drive and position feedback",
        "paragraphs": [
          "Belt-driven mecanum wheels provide field maneuverability, while odometry and encoders add autonomous position feedback beyond dead reckoning.",
          "Driver practice and repeated competition cycles shaped the assembly alongside access for quick repairs. Integration had to support robot movement and maintenance of the mechanisms used throughout the scoring sequence."
        ],
        "detailParagraphs": [
          "Belt-driven mecanum wheels provided field maneuverability, while odometry and encoders supplied autonomous position feedback beyond dead reckoning alone.",
          "Driver practice, repeated competition cycles, and access for quick repairs shaped the assembly. The integration problem included both moving the robot and maintaining the mechanisms that completed a scoring sequence."
        ],
        "image": 5,
        "evidence": "Robot render",
        "note": "The FTC robot's drivetrain and cone-handling mechanism."
      },
      {
        "id": "result",
        "label": "Season",
        "title": "Team season results",
        "paragraphs": [
          "The team earned Massachusetts Championship Tournament Winning Alliance, plus Motivate and Gracious Professionalism awards. The scoreboard records a 269-point alliance score shared by two teams in Qualification 5 at the Massachusetts State Championship. Like the awards, it reflects the combined robot, controls, drivers and team effort rather than any single mechanism.",
          "The season developed mechanism iteration and integration skills later used in Formula SAE. The team scored six cones in about 25 seconds in one autonomous run. That count comes from the recording, not the championship result. Reliability was not measured."
        ],
        "detailParagraphs": [
          "The team earned Massachusetts Championship Tournament Winning Alliance, along with Motivate and Gracious Professionalism awards. Those are the documented season outcomes of the combined robot, controls, drivers, and team effort.",
          "The experience developed mechanism iteration and subsystem integration skills used later in Formula SAE. A mechanism-specific reliability or cycle-time claim would require measurements separate from the championship result."
        ],
        "image": 2,
        "evidence": "Competition scoreboard",
        "note": "269-point alliance score, Qualification 5, Massachusetts State Championship."
      }
    ],
    "next": "steering"
  }
};
