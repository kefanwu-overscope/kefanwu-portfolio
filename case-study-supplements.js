/* Additional component and test records; source references are kept in the local review package. */
window.caseStudySupplements = {
  "lineFollower": {
    "gallery": [
      {
        "src": "assets/editorial/line-follower-sensor-8mm.png",
        "alt": "Front and back of the wider-pitch QTRX reflectance sensor array pictured in the project's sensor comparison",
        "caption": "8 mm sensor pitch"
      }
    ],
    "media": {
      "assets/editorial/line-follower-sensor-8mm.png": {
        "kind": "photo",
        "width": 600,
        "height": 480
      }
    },
    "chapterImages": {
      "tuning": {
        "src": "assets/editorial/line-follower-sensor-8mm.png",
        "evidence": "8 mm sensor pitch",
        "note": "The wider-pitch reflectance array shown in the project's sensor comparison. Front and back views."
      }
    },
    "sections": [
      {
        "id": "lineFollower-documented-run",
        "title": "Recorded track performance",
        "items": [
          {
            "id": "lineFollower-best-recorded-lap",
            "label": "Best recorded lap",
            "value": "18 s on the Spa-Francorchamps-inspired track; the original under-15-second target was not reached."
          }
        ]
      },
      {
        "id": "lineFollower-sensor-development",
        "title": "Sensor development",
        "items": [
          {
            "id": "lineFollower-sensing-arrangement",
            "label": "Sensing arrangement",
            "value": "14 reflectance channels, arranged as two seven-sensor arrays."
          },
          {
            "id": "lineFollower-mounting-height",
            "label": "Mounting height",
            "value": "Sensors set 6 mm above the floor during development."
          },
          {
            "id": "lineFollower-pitch-comparison",
            "label": "Pitch comparison",
            "value": "4 mm sensor spacing was tested first; 8 mm spacing was then selected to increase the usable line-detection range in sharp turns."
          }
        ]
      },
      {
        "id": "lineFollower-power-revision",
        "title": "Power and mass revision",
        "items": [
          {
            "id": "lineFollower-motor-drivers",
            "label": "Motor drivers",
            "value": "Two TB9051FTG DC PWM motor drivers."
          },
          {
            "id": "lineFollower-battery-change",
            "label": "Battery change",
            "value": "Replaced a 12 V, 3000 mAh Li-ion battery (157 g) with an 11.4 V, 450 mAh LiHV battery (37.85 g)."
          },
          {
            "id": "lineFollower-whole-robot-mass",
            "label": "Whole-robot mass",
            "value": "428 g → 284 g, a documented 33.6% reduction after the battery and chassis redesign, before the tail ballast."
          },
          {
            "id": "lineFollower-rear-grip",
            "label": "Rear-wheel grip",
            "value": "The second car was so light that its rear wheels lost grip. The tail ballast gave it back."
          },
          {
            "id": "lineFollower-tail-ballast",
            "label": "Tail ballast",
            "value": "A tail wing of about 35 g, printed in PETG at 100% infill. It is ballast for the rear wheels and has no aerodynamic effect."
          }
        ]
      },
      {
        "id": "lineFollower-fabrication-record",
        "title": "Fabrication and analysis",
        "items": [
          {
            "id": "lineFollower-printed-materials",
            "label": "Printed materials",
            "value": "We 3D printed the chassis in PETG-HF, the wheels in TPU-85A and the tail wing in solid PETG."
          },
          {
            "id": "lineFollower-chassis-fea",
            "label": "Chassis FEA",
            "value": "The report gives 1.29 mm deformation under a 100 N load on one side of the chassis. This is a simulation result, not a physical crash qualification."
          }
        ]
      },
      {
        "id": "lineFollower-controller-revision",
        "title": "Controller and logging",
        "items": [
          {
            "id": "lineFollower-successful-control-strategy",
            "label": "Successful control strategy",
            "value": "The successful run used an off-center feedback controller with separate base and steering speed settings. A serial command adjusted Kp without uploading the program again."
          },
          {
            "id": "lineFollower-sharp-turn-detection",
            "label": "Sharp-turn detection",
            "value": "An outermost sensor detects a sharp turn; the inner 12 support normal line following and help reject false triggers."
          },
          {
            "id": "lineFollower-logged-run",
            "label": "Logged test run",
            "value": "On a slow test run the controller logged which of the 14 sensors saw the tape and the command to each wheel."
          }
        ]
      },
      {
        "id": "lineFollower-circuit",
        "title": "Circuit design",
        "items": [
          {
            "id": "lineFollower-circuit-role",
            "label": "Sensors and circuit",
            "value": "I selected the sensors and designed the circuit."
          },
          {
            "id": "lineFollower-circuit-power",
            "label": "Power",
            "value": "One 11.4 V battery powers the car. A toggle switch at the front cuts the 11.4 V supply to the motor drivers and Arduino Mega; its 5 V output feeds the sensors and driver logic."
          },
          {
            "id": "lineFollower-circuit-signals",
            "label": "Signal path",
            "value": "Fourteen sensor channels feed analog inputs A0 to A13; pins 9 to 12 send each motor driver a pair of PWM commands, and each driver powers one motor."
          }
        ]
      },
      {"id":"linefollower-design-review-notes","title":"Design review notes","items":[{"id":"linefollower-review-note-1","label":"Working constraints","value":"Sensor coverage, mass, available battery power, and the balance between forward speed and steering correction."},{"id":"linefollower-review-note-2","label":"Lap target and corner detection","value":"The two-week project targeted a lap below 15 seconds on a Spa-Francorchamps-inspired course. Sharp-turn detection had to support that whole-course goal alongside straight-line speed. An Arduino Mega, motor drivers, battery, and two-wheel drivetrain fit within a small chassis, with access retained for sensor and controller tuning."},{"id":"linefollower-review-note-3","label":"Battery mass and service access","value":"We built two generations in two weeks, and the second is much lighter. Battery and chassis changes reduced total mass from 428 g to 284 g before the tail wing, a documented 33.6% reduction. The battery alone changed from 157 g to 37.85 g. The smaller LiHV pack traded battery capacity for lower mass on a short course. The second car was so light that its rear wheels lost grip, so we added a tail wing of about 35 g, printed solid in PETG. The wing is ballast only and has no aerodynamic effect. Short wires and accessible connectors retained sensor and drivetrain service access."},{"id":"linefollower-review-note-4","label":"Sensor coverage and feedback tuning","value":"8 mm sensor spacing replaced 4 mm for wider sharp-turn coverage. Fourteen channels form two arrays mounted 6 mm above the floor. White tape read 80 to 270 on the 0 to 1023 scale; the grey and black floor read about 700 to 900. Off-center feedback separates base and steering speeds: an outermost sensor detects a sharp turn, while the inner 12 follow ordinary curves. With the tape in the gap between the arrays, no sensor sees it and both wheels run at base speed; the further it moves to one side, the more the wheel speeds differ. At a sharp turn the car turns in three fixed steps: until the outer sensor loses the tape, until it sees it again, then until an inner sensor finds it. Serial Kp adjustment shortened controller tuning."},{"id":"linefollower-review-note-5","label":"18-second lap and remaining gap","value":"The best recorded lap was 18 seconds, demonstrating an integrated robot while missing the under-15-second goal. The next iteration needs more course speed while retaining reliable corner detection. Separately, 100 N chassis FEA predicts 1.29 mm deformation; that structural result does not establish track performance."},{"id":"linefollower-review-note-6","label":"Review and next steps","value":"The 18 s result gives a clear remaining gap: improve speed through the course while retaining reliable sharp-turn detection."}]}
    ]
  },
  "scanner": {
    "sections": [
      {
        "id": "scanner-hardware",
        "title": "Hardware specifications",
        "items": [
          {
            "id": "SC-01",
            "label": "Gantry transmission",
            "value": "Two NEMA 17 motors, commanded to the same position by the firmware, drive Y through the dual 235 mm M8 lead screws, guided by two M8 steel rods; a NEMA 17 24B motor and 2GT belt drive X."
          },
          {
            "id": "SC-02",
            "label": "Retained pan / tilt",
            "value": "Two MG996R servos retained for wide-range, lower-precision scanning."
          },
          {
            "id": "SC-03",
            "label": "Power and cooling",
            "value": "LRS-150-12 supply and two TL-9015 PWM cooling fans; the fans cool both the drivers and the power supply. A 12 V to 5 V converter feeds the TFmini-S a steady 5.1 V, and each DRV8825’s motor current was set with its on-board potentiometer."
          },
          {
            "id": "SC-04",
            "label": "Driver protection",
            "value": "Three DRV8825 drivers, each with a 100 µF VMOT capacitor; one 15 A fuse before the E-stop and three 2 A branch fuses."
          },
          {
            "id": "SC-11",
            "label": "Circuit",
            "value": "Three DRV8825 drivers, each on its own mini breadboard, take STEP and DIR from the controller; the emergency stop cuts their 12 V while the controller stays live."
          },
          {
            "id": "SC-07",
            "label": "Power-up sequence",
            "value": "Because of how the E-stop and the 12 V-to-5 V converter are wired, the scanner has a fixed start-up order: E-stop engaged, supply on, controller on, E-stop released, then the start button. The order is needed to get correct sensor data."
          },
          {
            "id": "SC-10",
            "label": "Frame",
            "value": "The side plates and the top frame are acrylic."
          },
          {
            "id": "SC-12",
            "label": "X-axis drag",
            "value": "The guide rods, about 0.8 mm further apart at the right end, only add drag; the axis runs normally and use is not affected. Right is as seen from the front. The animation marks the difference as +0.8 mm and exaggerates it."
          },
          {
            "id": "SC-13",
            "label": "Guide-rod target",
            "value": "An improvement for the next version: the two horizontal rods parallel within 0.1 mm over their length."
          }
        ]
      },
      {
        "id": "scanner-acquisition",
        "title": "Acquisition and reconstruction",
        "items": [
          {
            "id": "SC-05",
            "label": "Data timing",
            "value": "115,200-baud sensor UART; coordinate packets sent at 100 ms intervals. The firmware waits for the TFmini-S two-byte 0x59 frame header and checks each frame’s checksum before accepting a distance. The Arduino Nano ESP32 was used because its dedicated serial pins could read the sensor’s 115,200-baud stream."
          },
          {
            "id": "SC-06",
            "label": "Surface reconstruction",
            "value": "Cubic interpolation onto a 300 × 300 grid, followed by a Gaussian filter with σ = 2.0 grid samples in the archived Python script. The archived PySerial script starts recording X, Y, Z lines when the firmware reports that homing is done, stops at a scan-complete message, and saves the points to CSV."
          },
          {
            "id": "SC-08",
            "label": "Motion sequence",
            "value": "AccelStepper’s non-blocking control lets the axes move in coordination. At start-up, Y homes to its limit switch first, then X, which sets the scan origin. Testing put the Y travel at 16,700 motor steps; that travel is divided by the number of scan lines to set the Y increment, and X sweeps back and forth on each line."
          },
          {
            "id": "SC-09",
            "label": "Calibration law",
            "value": "The measured-versus-true relationship was approximately linear, so a linear fit in MATLAB Curve Fitter gave the correction D_actual = 0.9938 × D_measured + 4.576 (distances in cm)."
          }
        ]
      },
      {"id":"scanner-design-review-notes","title":"Design review notes","items":[{"id":"scanner-review-note-1","label":"Working constraints","value":"Sensor instability below about 30 cm, motor noise, and mechanical coordinate repeatability."},{"id":"scanner-review-note-2","label":"Cartesian scan coordinates","value":"The two-week build replaced a servo pan/tilt concept with a Cartesian gantry, giving each distance reading a controlled raster coordinate. On the first test day the servo pan/tilt proved less accurate than expected, with angular error above 10°. Angular sweeping also made measured distances inconsistent, which would have needed software compensation, and it was poorly suited to capturing detail at object edges, so the team moved to a gantry that translates the sensor in X and Y for more precise positioning. The gantry traded structural complexity for repeatability; pan/tilt remained an option for wider coverage at lower precision."},{"id":"scanner-review-note-3","label":"Distance calibration and working range","value":"A linear correction fitted to 14 ruler-measured distances was validated by a second round of measurements. Calibration reduced percentage error across the measured range, most of all below 30 cm, and after calibration the error was below 3% beyond 30 cm. The TFmini-S datasheet indicates accurate distances without external calibration, but bench tests with a cardboard target showed noticeable errors. Readings were inconsistent between 10 and 30 cm, where the calibration plot changes slope, and consistent and accurate beyond 100 cm, so the test object was placed about 30 cm from the scanner, at the near edge of the range treated as stable. The check covers the sensor, not the full reconstruction."},{"id":"scanner-review-note-4","label":"Gantry drive and electrical noise","value":"Two NEMA 17 motors, commanded to the same position by the firmware, drive Y through the dual 235 mm M8 lead screws, guided by two M8 steel rods; a belt drives X, with DRV8825 drivers on the steppers. Motor-rail capacitors, a copper-foil wrap around the electronics box, and shielded sensor wiring reduced noise; the LiDAR wiring is also wrapped in aluminum shielding because the cables pass close to the power supply as the gantry moves. The emergency stop cuts motor voltage while retaining controller logic and test state."},{"id":"scanner-review-note-5","label":"Measured samples and reconstruction","value":"The scanner captured 2,206 readings across 140 × 165 mm, pairing each distance with carriage position and demonstrating the complete motion, acquisition, calibration, and reconstruction chain. The test object, about 2.25 in (57 mm) in radius, combines sharp corners with a circular outer boundary, so a single scan exercised both small edge features and curvature. Contour plots with light and strong Gaussian filtering were compared on the interpolated 300 × 300 grid; filtering smoothed surface irregularities, which is a presentation choice and adds no measured samples."},{"id":"scanner-review-note-6","label":"Usable reconstruction","value":"The scan reconstructs the test object’s outline; the interpolated 300 × 300 grid does not increase the number of measurements."},{"id":"scanner-review-note-7","label":"Review and next steps","value":"The project changed both the motion architecture and the operating range in response to observed errors. The X axis has more drag near both ends of travel, which does not affect use: the team traced it to the two horizontal M8 guide rods being slightly out of parallel, about 0.8 mm further apart at the right end than at the left, because of 3D-printing tolerances, which raised resistance at the ends, and planned CNC-machined parts or a design with more tolerance. Unmanaged wiring made first-day faults hard to trace; the whole system was rewired over about three hours before debugging, and testing then went smoothly. Building the software in separate blocks, first a script that only read the LiDAR, then one that only moved a single stepper, then combining them step by step, made debugging much easier. A next version would replace the breadboards with a PCB; independent geometry checks would quantify full point-cloud accuracy."}]}
    ]
  },
  "javelin": {
    "bom": {
      "dateLabel": "Project procurement record · April 2026",
      "description": "35 procurement line items covering the airframe, electronics, consumables and ground equipment. The three propeller types serve low-speed testing, everyday operation and top-speed attempts. Quantities reproduce the original BOM; pack sizes and fitted quantities are not recorded.",
      "caption": "33 entries marked ordered; two have no order status. Propellers for different operating conditions and ground equipment are included.",
      "rows": [
        {
          "id": "javelin-bom-02",
          "component": "Skyzone Cobra SD",
          "note": "FPV Goggles · Ground equipment",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-03",
          "component": "5.2x6.0E B4",
          "note": "Propellers · Propulsion",
          "quantity": "3",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-04",
          "component": "B5x5E B4",
          "note": "Propellers · Propulsion",
          "quantity": "3",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-05",
          "component": "RadioMaster Boxer ELRS",
          "note": "Controller · Ground equipment",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-06",
          "component": "Rush Tank Max Solo 1.6w",
          "note": "Video Transmitter · Onboard video and antennas",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-07",
          "component": "T-Motor F90 KV1300",
          "note": "Motors · Propulsion",
          "quantity": "4",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-08",
          "component": "Mateksys M10Q-5883",
          "note": "GPS Module · Flight control and navigation",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-09",
          "component": "Holybro Remote ID",
          "note": "Compliance · Flight control and navigation",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-10",
          "component": "Foxeer Reaper 80A F4 128k",
          "note": "ESC · Propulsion",
          "quantity": "4",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-11",
          "component": "Mateksys ASPD-4525",
          "note": "Airspeed Sensor · Flight control and navigation",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-12",
          "component": "CADDX Ant",
          "note": "Camera · Onboard video and antennas",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-13",
          "component": "Mateksys H743-WING V3",
          "note": "Flight Controller · Flight control and navigation",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-14",
          "component": "RadioMaster RP3",
          "note": "Receiver · Flight control and navigation",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-15",
          "component": "CNHL 4S 14.8v LiPO 130c",
          "note": "Battery · Power and wiring",
          "quantity": "2",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-16",
          "component": "3*1.5*240mm CF Tube",
          "note": "Structure · Structure, hardware and consumables",
          "quantity": "8",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-17",
          "component": "1000uF 50V Rubycon Low ESR",
          "note": "Capacitor · Power and wiring",
          "quantity": "6",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-18",
          "component": "XT90S Connector",
          "note": "Connector · Power and wiring",
          "quantity": "5",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-19",
          "component": "Ruthex M3x5.7 Heat Insert",
          "note": "Heat insert · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-20",
          "component": "Grade 12.9 M3 Bolts",
          "note": "M3 Bolt · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-21",
          "component": "10 AWG Gauge Silicone Wire",
          "note": "HV Wire · Power and wiring",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-22",
          "component": "Loctite Epoxy Instant Mix",
          "note": "Epoxy · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-23",
          "component": "M3 Vibration Damper",
          "note": "Damper · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-24",
          "component": "M3 Nylon Lock nut",
          "note": "Nut · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-25",
          "component": "Permatex 82180 Ultra Black Maximum",
          "note": "Camera Sealant · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-26",
          "component": "ISDT 608PD Lipo Battery Charger",
          "note": "Charger · Ground equipment",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-27",
          "component": "M5 Motor Propeller Cup Nut",
          "note": "Motor cup nut · Propulsion",
          "quantity": "4",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-28",
          "component": "5.25*8e B4",
          "note": "Propellers · Propulsion",
          "quantity": "2",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-29",
          "component": "FOXEER Lollipop 4",
          "note": "Antenna · Onboard video and antennas",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-30",
          "component": "FOXEER Echo 2",
          "note": "Antenna · Onboard video and antennas",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-31",
          "component": "Heat Tape",
          "note": "Heat Tape · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-32",
          "component": "4inch MMCX to SMA",
          "note": "MMCX to SMA · Onboard video and antennas",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-33",
          "component": "22 Gauge Shielded Wire",
          "note": "Shield Wire · Power and wiring",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-34",
          "component": "Bambulab PC-FR",
          "note": "PC-FR · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Ordered"
        },
        {
          "id": "javelin-bom-35",
          "component": "JB Weld 50139",
          "note": "Nylon Bonder · Structure, hardware and consumables",
          "quantity": "1",
          "status": "Not recorded"
        },
        {
          "id": "javelin-bom-36",
          "component": "18650 7.2v 2600mah",
          "note": "Controller battery · Ground equipment",
          "quantity": "1",
          "status": "Not recorded"
        }
      ]
    },
    "sections": [
      {
        "id": "javelin-packaging-requirements",
        "title": "Packaging record · April 2026",
        "items": [
          {
            "id": "javelin-pitot-extension",
            "label": "Pitot clearance",
            "value": "The requirement matrix marks a 30 mm pitot extension beyond the airframe as met."
          },
          {
            "id": "javelin-thermal-separation",
            "label": "Thermal packaging",
            "value": "Motor thermal barriers and separate ESC / VTX placement are marked as met in the matrix."
          },
          {
            "id": "javelin-receiver-layout",
            "label": "Receiver arrangement",
            "value": "A perpendicular receiver arrangement is marked as met in the matrix."
          }
        ]
      },
      {
        "id": "javelin-requirement-status",
        "title": "Requirements review · April 2026",
        "items": [
          {
            "id": "javelin-requirement-count",
            "label": "Matrix coverage",
            "value": "26 populated requirements: 23 marked met and three left unmet in the April 2026 record. Each row carries only a met / not-met checkbox, with no test method or measured value, so a checked row is the record’s own status rather than recorded test evidence."
          },
          {
            "id": "javelin-unmet-requirements",
            "label": "Open items in that record",
            "value": "NACA ducts for ESC / VTX cooling, ArduPlane ecosystem control, and a stressed-skin composite wing remain unchecked."
          }
        ]
      },
      {
        "id": "javelin-propeller-study",
        "title": "Propellers by operating condition",
        "items": [
          {
            "id": "javelin-prop-use-cases",
            "label": "Three operating conditions",
            "value": "Low-speed testing, everyday operation and top-speed attempts use different propellers."
          },
          {
            "id": "javelin-prop-matlab",
            "label": "MATLAB selection study",
            "value": "Prop_Analysis.mlx screens 10 candidate propellers using estimated motor RPM, geometric pitch speed with 10% assumed slip, RPM limits and helical tip Mach."
          },
          {
            "id": "javelin-prop-study-assumptions",
            "label": "Study configuration",
            "value": "The script assumes 1300 KV, 8S voltage (29.6 V nominal / 33.6 V full) and a 0.85 loaded-RPM factor. It is a preliminary selection study, distinct from the parallel-4S configuration in the build record; its estimates are not measured flight performance."
          }
        ]
      },
      {
        "id": "javelin-bench-test",
        "title": "Bench test",
        "items": [
          {
            "id": "javelin-bench-motor-test",
            "label": "Motors",
            "value": "The motors have been spun on a white bench stand."
          }
        ]
      },
      {"id":"javelin-design-review-notes","title":"Design review notes","items":[{"id":"javelin-review-note-1","label":"Differential-thrust flight control","value":"Four-motor differential thrust replaces flaps, ailerons, rudders, and servos in Javelin’s intended vertical-takeoff and forward-flight sequence. Fewer mechanical control surfaces make motor mixing responsible for attitude control. A 26-item requirements matrix guided packaging and system decisions, pairing each listed requirement with the design decision that answers it: stall prevention with an airspeed sensor, anti-spark connection with standardized XT90-S connectors, battery removal with a quick-release body, and regulatory compliance with an integrated Remote ID module. The 300 km/h speed remains a design target, separate from demonstrated flight performance."},{"id":"javelin-review-note-2","label":"Airframe geometry and materials","value":"The airframe combines a Von Karman ogive nose, swept wing, NACA-0008 stabilizers, and motor fairings to pursue low drag. Its center-of-gravity and center-of-pressure relationship supports the intended stability strategy. PPA-CF serves stiff, heat-exposed structure; ASA permits RF transmission; PC-FR serves flame-retardant parts. Carbon tubes reinforce the wing and tail, with a dedicated cutting jig."},{"id":"javelin-review-note-3","label":"Powertrain and electronics integration","value":"The BOM lists four T-Motor F90 KV1300 motors, four Foxeer Reaper 80A F4 128k ESCs and two CNHL 4S 130C LiPo packs; the matrix answers its ‘reaching high speed’ requirement by connecting the two 4S packs in parallel, which keeps the powertrain at 14.8 V. XT90-S connectors manage inrush, and the BOM designates 10 AWG silicone wire as the high-voltage wire, in line with the matrix decision to run high- and low-voltage cables separately to minimize EMI. Three propeller types support testing, routine use, and speed attempts. MATLAB screened 10 candidates using an 8S / 10% slip assumption, a separate configuration from the built power system."},{"id":"javelin-review-note-4","label":"Airframe and planned flight tests","value":"The airframe and CAD are complete, with electronics integrated. The April 2026 matrix marks 23 of 26 requirements met; cooling ducts, ArduPlane ecosystem control, and a stressed-skin composite wing remained unchecked. Fail-safe behavior, thrust-mixing tuning, and flight testing following regulatory review remain next work. The animation illustrates the intended flight sequence; measured speed is still a separate milestone."},{"id":"javelin-review-note-5","label":"Propeller suitability","value":"Three propeller types serve low-speed tests, routine operation, and top-speed attempts; screening assumes 8S and 10% slip."},{"id":"javelin-review-note-6","label":"Review and next steps","value":"The next design gate is controlled flight and fail-safe evidence. Propeller analysis must use the tested battery configuration before calculated pitch speeds can inform a flight-performance claim."}]},
      {
        "id": "javelin-first-prototype",
        "title": "First prototype and the rear stabilizers",
        "items": [
          {
            "id": "javelin-first-prototype-shape",
            "label": "First prototype",
            "value": "Printed in PLA, without rear stabilizers."
          },
          {
            "id": "javelin-sunroof-test",
            "label": "Sunroof test",
            "value": "The prototype was held out of a car’s sunroof. On a stick through its center of mass, at highway speed, it was very unstable."
          },
          {
            "id": "javelin-stabilizers-added",
            "label": "Four rear stabilizers",
            "value": "The four stabilizers at the tail were added after that test."
          },
          {
            "id": "javelin-balance",
            "label": "Balance",
            "value": "The center of gravity sits at the center of thrust, level with the propellers."
          }
        ]
      }
    ]
  },
  "steering": {
    "sections": [
      {
        "id": "steering-documented-components",
        "title": "Components specified in the Mk.8 draft BOM",
        "items": [
          {
            "id": "steering-quick-release",
            "label": "Quick release",
            "value": "Strange Q1000, as listed in the Mk.8 draft BOM."
          },
          {
            "id": "steering-u-joint-interface",
            "label": "Universal-joint interface",
            "value": "Two universal joints, each with 3/4-inch–20 spline connections at both ends, specified in the draft BOM."
          },
          {
            "id": "steering-bearing-model",
            "label": "Column bearing specification",
            "value": "Shielded R12 ball bearings for a 3/4-inch shaft are listed in the draft BOM."
          }
        ]
      },
      {
        "id": "steering-column-dimensions-and-model",
        "title": "Documented column dimensions and model assumptions",
        "items": [
          {
            "id": "steering-shaft-dimensions",
            "label": "Shaft geometry",
            "value": "The Mk.8 design presentation retains a 0.53-inch bore and 0.75-inch outside diameter, with shaft lengths of 5.5 and 6.75 inches."
          },
          {
            "id": "steering-misalignment-study",
            "label": "Misalignment sensitivity",
            "value": "With 3° of misalignment and 3° of yoke phasing assumed, the presentation reports a maximum speed ratio of 1.032 and elastic torsion of 0.065°."
          }
        ]
      },
      {
        "id": "steering-bearing-support-trade-study",
        "title": "Bearing support trade study",
        "items": [
          {
            "id": "steering-cage-upper-only",
            "label": "Upper cage alone",
            "value": "An upper cage alone was lighter, lower, and easier to make and assemble, but it was vulnerable to imperfection, made the steering sensor hard to mount, and could add slop."
          },
          {
            "id": "steering-cage-two-cages",
            "label": "Two cages",
            "value": "Two cages tolerated imperfection and took the sensor easily, but they were heavier, sat higher, and were harder to build."
          },
          {
            "id": "steering-cage-v2",
            "label": "V2 layout",
            "value": "V2 pairs the upper cage with a lower cage that holds a single bearing. That keeps the tolerance to imperfection and unexpected load and the sensor mounting, with lower mass and center of mass than V1."
          }
        ]
      },
      {
        "id": "steering-confirmed-build",
        "title": "Final steering hardware",
        "items": [
          {
            "id": "steering-final-fastener",
            "label": "Final fastener size",
            "value": "M4."
          },
          {
            "id": "steering-rack-length",
            "label": "NARRco eye-to-eye distance",
            "value": "17.4 in, measured between the heim-joint attachment bolts."
          },
          {
            "id": "steering-rack-speed",
            "label": "NARRco rack speed",
            "value": "4.0 in of rack travel per pinion revolution (4.0 in/rev)."
          },
          {
            "id": "steering-assembly-plan",
            "label": "Assembly plan",
            "value": "I planned a 19-step assembly sequence covering the bearing fits, the welds to the chassis and the joint connections, ending with every critical fastener torqued or lock-wired."
          }
        ]
      },
      {
        "id": "steering-fabrication-sequence",
        "title": "Fabrication",
        "items": [
          {
            "id": "steering-made-shaft-turned",
            "label": "Lower steering shaft, turned",
            "value": "Turned to 22 mm and 19.05 mm, the rack-end bore diameter to ±0.003 in."
          },
          {
            "id": "steering-made-shaft-milled",
            "label": "Lower steering shaft, milled",
            "value": "Four flats and two 4.05 mm cross holes, machined on the mill."
          },
          {
            "id": "steering-made-cage-turned",
            "label": "Upper bearing cage, turned",
            "value": "Turned from 3 in rod, with both bearing seats bored to 1.625 in."
          },
          {
            "id": "steering-made-cage-jig",
            "label": "Upper cage, welded in its jig",
            "value": "Held on two chassis tubes while its two support tubes are welded."
          },
          {
            "id": "steering-made-cage-printed",
            "label": "Lower bearing cage, printed",
            "value": "Printed in PPA-CF and bolted to a square tube on the chassis."
          },
          {
            "id": "steering-made-insert-welds",
            "label": "Splined inserts, TIG-welded",
            "value": "Welded into both ends of the shaft between the U-joints."
          },
          {
            "id": "steering-made-rack-mounts",
            "label": "Rack mounts, TIG-welded",
            "value": "Cut from 3/16 in plate, then TIG-welded."
          }
        ]
      },
      {
        "id": "steering-fatigue-estimate",
        "title": "Fatigue estimate",
        "items": [
          {
            "id": "steering-fatigue-load-case",
            "label": "Load case",
            "value": "±100 N·m, fully reversed once per corner: 279 cycles per 22 km endurance event on the Michigan 2024 course (1,260 m lap, 16 corners)."
          },
          {
            "id": "steering-fatigue-life",
            "label": "Estimated life",
            "value": "About 5 endurance events if every corner reaches 100 N·m. That is for the two M4 class 12.9 cross screws, from fastener fatigue data; infinite life predicted in the plain shaft section."
          },
          {
            "id": "steering-fatigue-numbers",
            "label": "Numbers",
            "value": "Screws: on the order of 10³ cycles. Plain shaft section: 127.6 MPa alternating (von Mises)."
          },
          {
            "id": "steering-fatigue-screw-fit",
            "label": "Cross screws",
            "value": "Each passes through the shaft, with a nylon lock nut on the far side."
          },
          {
            "id": "steering-fatigue-basis",
            "label": "Basis",
            "value": "An estimate, not a test. It assumes the screws bear snugly in their holes; the tightening torque is not known and was assumed; the 100 N·m case is twice the 50 N·m design load."
          }
        ]
      },
      {"id":"steering-design-review-notes","title":"Design review notes","items":[{"id":"steering-review-note-1","label":"Goal","value":"Improve steering reach and reduce column mass while keeping a precise, serviceable path from wheel to rack."},{"id":"steering-review-note-2","label":"Working constraints","value":"Cockpit template, dashboard space, driver ingress, and chassis clearance; the design goals also called for minimal slop and backlash, a new bearing-cage mount, a column package under 50 mm wide, and better driver ergonomics. Joint angles, shaft torsion, bearing stiffness, and available shop processes."},{"id":"steering-review-note-3","label":"Driver reach and cockpit clearance","value":"The Mk.8 revision moved the wheel 3.5 inches closer to the driver, 20.5 in against 24 in, and reduced bearing-cage mass by 0.9 kg relative to Mk.7. As steering lead in the Cockpit subteam, I wrote the system’s requirements document. It required the column to turn steering-wheel motion into wheel motion, to achieve Ackermann geometry together with the front-knuckle steering arms, to minimize steering force, to mount through brackets welded to the chassis, and to stay clear of the suspension and the driver’s legs. Cockpit-template clearance, dashboard space, ingress, and hardware access then set the shaft path before sizing."},{"id":"steering-review-note-4","label":"U-joint angles and phasing","value":"In the ideal model of two U-joints in series, speed ripple cancels only when both bend angles are equal (θ₁ = θ₂) and yoke phasing is minimized. Mk.7 used 30° per joint: 60° between the input and output axes, against 55° on Mk.8. The sensitivity case predicts a 1.032 maximum speed ratio with 3° misalignment and 3° phase error, so clearance alone could not determine the layout. The shaft section stayed at Mk.7’s 0.75 in outside diameter and 0.53 in bore, because the bore is set by the NARRco rack and spline-joint interfaces."},{"id":"steering-review-note-5","label":"Fabricated column and rack interfaces","value":"I fabricated every steering part, waterjet-cutting rack mounts, lathe-turning shafts, and TIG-welding the chassis integration. V2 uses an upper cage and a single-bearing lower cage. It retains the sensor mount and tolerance for misalignment and unexpected loads, while reducing mass and lowering the center of mass relative to V1. Because the upper bearing cage is welded to the chassis, the welding plan called for steel-shielded bearings, skip and short stitch welds, and pauses between welds to limit warping. The built assembly uses M4 fasteners and a NARRco rack: 17.4 inches between heim-joint attachment bolts and 4.0 inches of travel per pinion revolution."},{"id":"steering-review-note-6","label":"Shaft sizing and operation","value":"The installed steering system has run without reported issues. Before fabrication, a calculated 50 N·m worst-case torque from tire friction and Ackermann geometry guided hand torsion sizing and FEA. Operation supports the installation result; joint ripple and shaft-load predictions remain model outputs, without instrumented verification."},{"id":"steering-review-note-7","label":"Smooth torque transmission","value":"Matched 27.5° bends cancel ideal speed variation; the 3° misalignment / 3° phasing case reaches a 1.032 maximum speed ratio."},{"id":"steering-review-note-8","label":"Review and next steps","value":"Mk.7 packaging informed the closer wheel and lighter cages. The column was then refined through successive design reviews, from November 2025 to the 9 February 2026 Delta review: the bearing support began as a weld-on steel cage with two bearings and became the V2 layout, an upper cage plus a lower cage with a single bearing, and the rack joint changed from a press fit with a grade 12.9 M3 bolt to a friction joint checked against the required bolt preload. The model also exposes the remaining sensitivity: joint alignment and phasing matter as much as nominal shaft strength. Next step: measure steering input and output motion with encoders and run a torque–twist test, so the predicted ripple and shaft twist can be checked against measurements."},{"id":"steering-review-note-9","label":"Wheel angle and U-joint angle","value":"These are two different angles. The wheel itself sits 15° more vertical than on Mk.7, 78° against 63°, because the steering rack is mounted at a larger angle. The 55° is the operating angle of the two U-joints together, 27.5° each; on Mk.7 it was 60°, 30° each."}]},
      {"id":"steering-tolerances","title":"Tolerances and fits","items":[{"id":"steering-tolerance-rack-bore","label":"Lower-shaft bore for the steering rack","value":"Diameter ±0.003 in. Measured with a caliper."},{"id":"steering-tolerance-seats","label":"Bearing seats in the cages","value":"1.625 in, +0.003 in. Slip fit with green Loctite. Measured with a caliper."},{"id":"steering-tolerance-shaft","label":"Shaft where the bearings sit","value":"19.05 mm (0.750 in), −0.003 in. Slip fit with green Loctite. Measured with a micrometer."},{"id":"steering-tolerance-why","label":"Why these fits","value":"Slip fits with green Loctite: seats +0.003 in, shaft −0.003 in. The tolerances point away from each other, so the parts always slide together, and the Loctite takes up the clearance."},{"id":"steering-support-tubes","label":"Upper cage's support tubes","value":"Two tubes, 5/8 in outer diameter and 0.049 in wall, join the cage to the chassis."}]}
    ]
  },
  "vineRobot": {
    "sections": [
      {
        "id": "vineRobot-experiment-levels",
        "title": "Deformation experiment settings",
        "items": [
          {
            "id": "vineRobot-pressure-levels",
            "label": "Pressure levels",
            "value": "3.4, 6.9 and 10.3 kPa (0.5, 1.0 and 1.5 psi) define the three experimental pressure settings; 1.5 psi is the maximum working pressure."
          },
          {
            "id": "vineRobot-load-levels",
            "label": "Load levels",
            "value": "The loaded conditions target scale readings corresponding to 98.1 and 196.2 N (10 and 20 kg)."
          },
          {
            "id": "vineRobot-load-control",
            "label": "Load-setting tolerance",
            "value": "The procedure adjusts the applied weight until the scale reading is within ±0.05 kg of the target."
          }
        ]
      },
      {
        "id": "vineRobot-contact-and-regulation",
        "title": "Contact fixtures and pressure regulation",
        "items": [
          {
            "id": "vineRobot-contact-fixtures",
            "label": "Contact geometry",
            "value": "Flat contact uses an 86.4 × 86.4 × 325 mm pine block; curved contact uses a PVC pipe with 114.3 mm outside diameter."
          },
          {
            "id": "vineRobot-second-regulator",
            "label": "Fine pressure regulation",
            "value": "The second stage is a NITRA precision regulator with a documented 0–207 kPa range."
          }
        ]
      },
      {
        "id": "vineRobot-body-fabrication",
        "title": "Body fabrication",
        "items": [
          {
            "id": "vineRobot-made-three-chamber",
            "label": "Three-chamber body",
            "value": "One outer loop with two inner partitions, heat-sealed from single-side TPU-coated fabric."
          },
          {
            "id": "vineRobot-made-stick",
            "label": "Stick-reinforced body",
            "value": "Long, narrow fabric strips on either side of the bamboo, heat-sealed to the tube, hold the rods in place."
          }
        ]
      },
      {"id":"vinerobot-design-review-notes","title":"Design review notes","items":[{"id":"vinerobot-review-note-1","label":"Goal","value":"Evert interchangeable vine bodies and measure how cross-section, pressure, and contact load change their shape."},{"id":"vinerobot-review-note-2","label":"Working constraints","value":"34 kPa (5 psi) design pressure, about 3.3× the 1.5 psi (10.3 kPa) maximum working pressure; bodies up to 571 mm circumference; more than 15 daily swaps targeted. Limited sheet-metal tooling and budget, visible eversion, and sealing against printed surfaces."},{"id":"vinerobot-review-note-3","label":"Interchangeable vine bodies","value":"The platform supplied validation data for the team’s CAD and simulation tool, which predicts how a proposed vine cross-section deforms under internal pressure and external load. Uses such as eldercare, where a vine grows beneath a patient to support them, often call for non-circular cross-sections. The platform accepted bodies up to 571 mm circumference, with frequent swaps between three cross-sections. A transparent 19 L polypropylene pail provided visible eversion and flat mounting faces within the available tooling and budget. The vessel is designed for 34 kPa (5 psi), about 3.3× the 1.5 psi maximum working pressure; choosing the pail also introduced a stiffness problem exposed by the first pressure test."},{"id":"vinerobot-review-note-4","label":"Lid, seals, and drive supports","value":"A flange-gripping bolted mount replaced the stock lid’s inadequate support, carrying the calculated blow-off load in tension. Because hot glue had failed on the earlier jar prototype, the pail build used bolted joints with TPU gaskets instead of hot glue; the TPU 85A gaskets conform to the printed surfaces. A fixed outlet stiffens the cut wall while interchangeable converters change body geometry. Separate spool bearings carry weight and vine tension; a flexible coupling accommodates motor alignment."},{"id":"vinerobot-review-note-5","label":"Pressure failures and reinforcement","value":"The pail held 1.2 psi, about 1.7 times the 0.71 psi at which a thin-wall hand calculation predicted wall yield, yet that was only about a quarter of the 5 psi design pressure. It also deformed substantially, the coupling released, the spool connection failed, and leaks appeared. I added four 6.35 mm 6061-T6 plates, an aluminum lid, and three C-shaped A36 brackets while retaining viewing cutouts. FEA at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; it does not establish physical 5 psi containment."},{"id":"vinerobot-review-note-6","label":"Force measurement and 45-run study","value":"The experiment completed 36 loaded conditions and nine unloaded baselines. A scale beneath the vine set transmitted force within ±0.05 kg of target, accounting for friction that made applied weight unreliable. Before the main matrix, loaded tests at a constant 7.2 lbf on the square block, at 0.23 to 0.4 psi, showed no mechanical failure or obvious leaks. The scanner struggled where the body meets the floor, so a fabric-wrapped round tube resting on the floor was scanned in the rig as a qualitative check; it gave a reliable result, though not a calibrated accuracy figure. Scans then captured deformation for the prediction model."},{"id":"vinerobot-review-note-7","label":"Pressure containment","value":"Reinforcement at 500 lbf per face predicts 1.475 mm displacement and 119.5 MPa peak stress; this FEA, not a pressure test, backs the 5 psi design pressure."},{"id":"vinerobot-review-note-8","label":"Review and next steps","value":"Observed wall deformation, coupling release, spool-joint failure, and leaks determined the reinforcement work. The reinforced vessel is designed for 5 psi on the strength of FEA; it has not been pressure-tested at 5 psi, and the research runs stay at or below the 1.5 psi maximum working pressure."}]}
    ]
  },
  "brakeSim": {
    "media": {
      "assets/home-20270107/brake-rotor-1400.webp": {
        "kind": "cad",
        "width": 1400,
        "height": 1050
      },
      "assets/brake-figures-20261005/energy-balance.png": {
        "kind": "diagram",
        "width": 1003,
        "height": 133
      },
      "assets/brake-dr-20261005/slide32-image3.png": {
        "kind": "plot",
        "width": 1600,
        "height": 762
      },
      "assets/brake-v3-maps-20270108/strength-test-day.webp": {
        "kind": "plot",
        "width": 1200,
        "height": 1320
      },
      "assets/brake-v3-maps-20270108/strength-worst-case.webp": {
        "kind": "plot",
        "width": 1200,
        "height": 1320
      },
      "assets/brake-v3-maps-20270108/life-worst-case.webp": {
        "kind": "plot",
        "width": 1200,
        "height": 1320
      },
      "assets/brake-dr-20261005/slide32-image2.png": {
        "kind": "cad",
        "width": 527,
        "height": 506
      },
      "assets/brake-dr-20261005/slide31-image1.png": {
        "kind": "plot",
        "width": 952,
        "height": 671
      }
    },
    "sections": [
      {
        "id": "brakeSim-documented-model-inputs",
        "title": "Thermal-model scope",
        "items": [
          {
            "id": "brakeSim-duty-cycle",
            "label": "Duty cycle",
            "value": "The thermal result covers 22 simulated laps, with the first three laps excluded from the working-temperature assessment. Each of these laps is 1,260 m, so the run is 27.7 km."
          },
          {
            "id": "brakeSim-energy-partition",
            "label": "Heat input and losses",
            "value": "Separate rotor, paired-pad, hub and caliper nodes store heat. Braking power enters the network; speed-dependent convection, radiation evaluated in kelvin and finite conductive links between components remove or redistribute it."
          },
          {
            "id": "brakeSim-model-assumptions",
            "label": "Simplifications",
            "value": "On/off braking with no trail braking, no aerodynamic drag and no regenerative braking. The model sends all kinetic energy removed in braking into the brakes and sets cornering speeds with a point-mass grip model that assumes 2,450 N of downforce at 65 mph; that downforce is a modeling assumption, not a measured value."
          },
          {
            "id": "brakeSim-result-configuration",
            "label": "Published plot inputs",
            "value": "The design review chart identifies 295 kg including driver and aero, no regenerative braking, 72/28 front/rear brake heat, rotor emissivity 0.32, 72 holes of 0.400 in and a 2.99 mm shallow wave. These are the labels of the published result."
          },
          {
            "id": "brakeSim-validation-scope",
            "label": "Cooling comparison",
            "value": "The review cites Luis Alberto Mora, Design of a FSAE Braking System (MIT, June 2018). It compares radiation and conduction against cooling-curve behavior and explicitly excludes convection from that validation."
          },
          {
            "id": "brakeSim-model-version",
            "label": "Track and geometry versions",
            "value": "The design review method slide states 25 track segments; the saved MATLAB implementation contains 26: 10 straights and 16 corners, 1,260 m a lap, simplified from the map of the Michigan 2024 endurance course. The course drawn in the model tour is a new line along that map, 1,218 m, with the segments laid on it by order and turn direction. The published thermal history uses a 4.7498 mm (0.187 in) rotor thickness, the thickness of V3 as drawn here; the design review text specifies 0.2 in. The temperature shown in the model tour is V3 in the same model, with its own metal volume and cooled area from the CAD: 340 to 458°C in the last lap. The design review text omits linear-speed effects; the saved implementation combines vehicle and rotor-edge speed for effective airflow. These version-dependent boundary assumptions are not experimentally calibrated."
          }
        ]
      },
      {
        "id": "brakeSim-rule-requirements",
        "title": "Related Formula SAE rules",
        "items": [
          {
            "id": "brakeSim-rule-circuits-clearance",
            "label": "Hydraulic circuits and clearance",
            "value": "The design review cites Formula SAE rules T 3.1.3 and T 3.1.9: two independent hydraulic circuits, so that a leak or failure still leaves braking on at least two wheels, and no sprung-mounted brake part below the lower surface of the chassis."
          }
        ]
      },
      {
        "id": "brakeSim-hardware-context",
        "title": "Hardware selected in the design review",
        "items": [
          {
            "id": "brakeSim-calipers-pads",
            "label": "Calipers and pads",
            "value": "Wilwood GP200 calipers: two new and two planned for rebuilding. Wilwood BP28 pads."
          },
          {
            "id": "brakeSim-hydraulic-selection",
            "label": "Hydraulic hardware",
            "value": "Tilton 78-625 master cylinder with a ⅝ in bore, Tilton 77-262 bias bar and Autobahn 88 AN3 quick-disconnect coupler."
          },
          {
            "id": "brakeSim-rotor-material",
            "label": "Rotor material",
            "value": "ASTM A48 Class 40 cast iron. The design review specifies a 3.75 in radius and 0.2 in thickness; V3 is 0.187 in (4.75 mm) thick with a 190.5 mm outer diameter."
          },
          {
            "id": "brakeSim-sensing-retention",
            "label": "Sensing and retention",
            "value": "GS1005 wheel-speed sensor with a stated 3 mm minimum gap; RCV FSAE brake-rotor pins and snap rings."
          },
          {
            "id": "brakeSim-wheel-speed-sensor-update",
            "label": "Wheel-speed sensor, February 2026 review",
            "value": "The February 2026 review replaced the earlier wheel-speed sensor, judged not capable enough, with a GS1005; the slide lists the upgrade as going from 0.5 kHz to 15 kHz. Its target holes must be equally spaced, at least 8 mm in size and at least 3 mm apart."
          }
        ]
      },
      {
        "id": "brakeSim-design-results",
        "title": "Design comparison and thermal prediction",
        "items": [
          {
            "id": "brakeSim-design-comparison",
            "label": "Mk.7 → Mk.8",
            "value": "V3: mass 1.39 → 1.09 lb (−22%); rotational inertia 11.55 → 9.13 lb·in² (−21%). The design review version: 1.07 lb (−23%) and 9.35 lb·in² (−19%)."
          },
          {
            "id": "brakeSim-temperature-result",
            "label": "Front-rotor working range",
            "value": "V3, simulated: 94.2% of time at 350–450°C after three warm-up laps, against an 80% target. The design review version: 90.75% in the same model."
          }
        ]
      },
      {
        "id": "brakeSim-analysis-results",
        "title": "Strength and worst-case fatigue life",
        "items": [
          {
            "id": "brakeSim-normal-laps",
            "label": "Calculated lap",
            "value": "Strength is based on test-day results and on the worst case, assuming perfect driving conditions and 2,450 N of downforce at 65 mph, the design target. Each is a settled lap with its braking heat and pad load together."
          },
          {
            "id": "brakeSim-braking-power",
            "label": "Braking power",
            "value": "Test-day results: 2.0 kW is the average logged on the Mk.7 car, and 2.75 kW is what this lap needs at the logged energy per km. Worst case: 4.9 kW from the MATLAB lap model, driven at the grip limit with 2,450 N of downforce at 65 mph and motor power limited to 65 kW, inside the 4 to 6 kW range estimated from Mk.7 data. The 65 kW limit does not change this lap: it needs at most 51 kW at the wheels."
          },
          {
            "id": "brakeSim-strength-method",
            "label": "Strength",
            "value": "Finite element model of the disc on its six pins, with the pad taken round one full turn at the worst heat moment of the lap. The factor of safety is on the 276 MPa tensile strength of ASTM A48 Class 40, reduced for temperature. The hot strength is assumed; no hot test of this iron was found."
          },
          {
            "id": "brakeSim-strength-results",
            "label": "Lowest factor of safety",
            "value": "Based on test-day results: 2.95 at 2.0 kW and 2.07 at 2.75 kW. Based on the worst case: 1.19 at 4.9 kW. This margin is small and depends on how hard the car brakes."
          },
          {
            "id": "brakeSim-fatigue-method",
            "label": "Fatigue life, method",
            "value": "Stress history of the settled worst-case lap: heat stress at the start and end of nine braking zones plus the pad load of each wheel turn, by rainflow count, 22 laps of 1,000 m and one warm-up and cool-down for each endurance event. Half of the mean stress is added to the amplitude, the harshest of three mean stress rules compared. Test data for a 228 MPa grey iron from the University of Waterloo fatigue database, scaled to Class 40 and to temperature. Life is read two standard deviations below the mean line."
          },
          {
            "id": "brakeSim-fatigue-results",
            "label": "Worst-case fatigue life",
            "value": "15 endurance events of 22 km each (22 laps of 1 km), counted to the first crack and rounded down. The first crack is expected at a pocket corner."
          },
          {
            "id": "brakeSim-analysis-limits",
            "label": "Not covered",
            "value": "Pin friction, growth of heat cracks, corrosion, wear and warping."
          },
          {
            "id": "brakeSim-lap-lengths",
            "label": "Two lap lengths",
            "value": "The fatigue life counts one endurance event as 22 laps of 1,000 m: the event’s 22 km divided by its 22 laps, with one warm-up and one cool-down. The temperature model drives 1,260 m a lap, the length of its track segments simplified from the Michigan 2024 map. Its 22 laps are 27.7 km, longer than one event."
          }
        ]
      },
      {
        "id": "brakeSim-design-iterations",
        "title": "Design iterations",
        "items": [
          {
            "id": "brakeSim-iteration-process",
            "label": "Process",
            "value": "Many rotor versions went into the MATLAB simulation, with some FEA and manufacturability analysis, before the final design."
          },
          {
            "id": "brakeSim-iteration-reasons",
            "label": "Why versions were dropped",
            "value": "Versions were dropped because their temperature was wrong or because they were hard to make."
          },
          {
            "id": "brakeSim-iteration-mk7",
            "label": "Mk.7 rotor",
            "value": "Starting point: 54 round holes in three rings. 1.39 lb, 11.55 lb·in².",
            "drawing": {
              "src": "assets/brake-iterations-20261224/mk7.svg",
              "alt": "Line drawing of the Mk.7 rotor: 54 round holes, plain rim."
            }
          },
          {
            "id": "brakeSim-iteration-diamond",
            "label": "Diamond pattern, November 2025",
            "value": "190 openings in a diamond pattern, five rows. 1.09 lb, 9.58 lb·in². Not carried forward: it was hard to make, and the stress concentrations at the openings did not pass in FEA.",
            "drawing": {
              "src": "assets/brake-iterations-20261224/diamond.svg",
              "alt": "Line drawing of a rotor with 190 openings in a diamond pattern."
            }
          },
          {
            "id": "brakeSim-iteration-540-holes",
            "label": "540 small holes, November 2025",
            "value": "540 round holes, 2.3 to 6.1 mm, in twelve rings. 1.03 lb, 8.99 lb·in². It ran coolest, but its holes were too small for the wheel speed sensor, which reads the rotor’s holes as an encoder.",
            "drawing": {
              "src": "assets/brake-iterations-20261224/540-holes.svg",
              "alt": "Line drawing of a rotor with 540 small round holes."
            }
          },
          {
            "id": "brakeSim-iteration-fallback",
            "label": "Fallback, January 2026",
            "value": "60 round holes in two rings, based on the Mk.7 rotor. 1.24 lb, 10.88 lb·in². Later replaced by the lighter design review rotor.",
            "drawing": {
              "src": "assets/brake-iterations-20261224/fallback.svg",
              "alt": "Line drawing of the fallback rotor: 60 round holes in two rings."
            }
          },
          {
            "id": "brakeSim-iteration-review",
            "label": "Design review rotor, October 2026",
            "value": "72 larger round holes in three rings, which the sensor can read and which take less time on the waterjet, and a shallow wave around the rim. 1.07 lb, 9.35 lb·in².",
            "drawing": {
              "src": "assets/brake-iterations-20261224/design-review.svg",
              "alt": "Line drawing of the design review rotor: 72 round holes and a wavy rim."
            }
          },
          {
            "id": "brakeSim-iteration-v3",
            "label": "V3, December 2026",
            "value": "Current design. Lower stress, from wider pocket corners; 60 round holes in three sizes keep it light. The wide side of each tooth leads as the wheel turns forward. 1.09 lb, 9.13 lb·in².",
            "drawing": {
              "src": "assets/brake-iterations-20270107/v3.svg",
              "alt": "Line drawing of the V3 rotor: 60 round holes in three sizes, a wavy rim and teeth wider on one side."
            }
          },
          {
            "id": "brakeSim-iteration-rear",
            "label": "Rear rotors, November 2025",
            "value": "Three rear patterns were modeled separately, from 1.16 lb down to 0.80 lb. The April 2026 simulation covered two of them and found both too cool.",
            "drawings": [
              {
                "src": "assets/brake-iterations-20261224/rear-108-holes.svg",
                "alt": "Line drawing of a rear rotor with 108 round holes."
              },
              {
                "src": "assets/brake-iterations-20261224/rear-ellipses.svg",
                "alt": "Line drawing of a rear rotor with slanted oval openings and a scalloped rim."
              },
              {
                "src": "assets/brake-iterations-20261224/rear-234-holes.svg",
                "alt": "Line drawing of a rear rotor with 234 round holes and a scalloped rim."
              }
            ]
          },
          {
            "id": "brakeSim-iteration-simulation",
            "label": "In the simulation",
            "value": "The 540-hole version ran coolest of the three front rotors compared in November 2025. The thermal model changed before the design review, so earlier temperatures are not compared with its 90.75%."
          },
          {
            "id": "brakeSim-iteration-making",
            "label": "For making",
            "value": "The narrowest metal between openings is 1.3 mm on the 540-hole version and 4.4 mm on the design review rotor, and the length of cut falls from 7.7 to 3.3 m in the CAD. In December 2025 the plan for the 540 holes was to cut the outline on a waterjet and mill the pattern."
          }
        ]
      },
      {
        "id": "brakeSim-fabrication-sequence",
        "title": "Fabrication",
        "items": [
          {
            "id": "brakeSim-made-waterjet",
            "label": "Waterjet",
            "value": "The rotor is cut on a waterjet."
          },
          {
            "id": "brakeSim-made-ground",
            "label": "Grinding",
            "value": "After waterjet cutting, the rotor is surface-ground, specified at 0.187 ±0.002 in thick, faces parallel within 0.001 in."
          },
          {
            "id": "brakeSim-spec-thickness",
            "label": "Specified thickness",
            "value": "0.187 ±0.002 in. Measure with a micrometer at eight points around the pad track."
          },
          {
            "id": "brakeSim-spec-parallel",
            "label": "Specified parallelism",
            "value": "The two faces parallel within 0.001 in, because uneven thickness makes the pedal pulse. This is the largest of the eight micrometer readings minus the smallest."
          },
          {
            "id": "brakeSim-spec-flat",
            "label": "Specified flatness",
            "value": "0.002 in per face. Rest the disc on three supports on a surface plate and sweep a dial indicator over the face."
          }
        ]
      },
      {
        "id": "brakeSim-fabrication-next-steps",
        "title": "Integration next steps",
        "items": [
          {
            "id": "brakeSim-fabrication",
            "label": "Calipers",
            "value": "Rebuild the retained calipers."
          },
          {
            "id": "brakeSim-brake-lines",
            "label": "Brake-line reuse",
            "value": "Inspect Mk.6 components for reuse and consider CAD routing of the brake lines."
          },
          {
            "id": "brakeSim-rear-cooling",
            "label": "Rear thermal behavior",
            "value": "The design review identifies cold rear rotors and asks the aerodynamics team to consider reducing rear airflow. This remains an integration question."
          }
        ]
      },
      {"id":"brake-design-review-notes","title":"Design review notes","items":[{"id":"brake-review-note-1","label":"Working constraints","value":"Two independent hydraulic circuits, simultaneous wheel lock, chassis clearance and reuse of serviceable Mk.6 hardware. Simple rotor geometry, ASTM A48 Class 40 cast iron, Wilwood GP200 calipers and BP28 pads. Repeated braking across the endurance cycle, limited convection validation, and a rear rotor that remains colder than desired."},{"id":"brake-review-note-2","label":"Rotor thermal requirements","value":"Rotor mass and inertia could fall only while meeting a thermal target: 350–450°C for at least 80% of endurance after warm-up. That band supports the BP28 pad’s target friction coefficient of 0.47–0.48. Calipers, pads, the master cylinder, brake lines and fittings are commercial parts selected for the car; the design work concentrates on the rotor geometry and the brake temperature model behind it. Manufacturable geometry, two independent hydraulic circuits, simultaneous wheel lock, chassis clearance, and reuse of serviceable Mk.6 parts constrain the redesign."},{"id":"brake-review-note-3","label":"Thermal model and validation limits","value":"The 22-lap simulation tracks braking heat through lumped rotor, pad, hub, and caliper nodes. Michigan 2024 track segments set heat input; convection, radiation, and conduction provide cooling. On/off braking excludes trail braking, aerodynamic drag, and regeneration. In spring 2026 the team’s car had no brake-temperature sensor, so the model could not be calibrated against track data; the February 2026 review presented it as unvalidated. The later design review compared only its radiation and conduction behavior with a published MIT FSAE brake study; convection remains outside that validation, and endurance performance is not measured."},{"id":"brake-review-note-4","label":"Rotor mass and predicted temperature","value":"V3 has 22% less mass and 21% less inertia than Mk.7. The endurance model predicts 94.2% front-rotor time at 350–450°C after three warm-up laps, above the 80% target. The colder rear rotor leaves airflow integration open. V3 is 0.187 in (4.75 mm) thick, and its mass, inertia and thermal prediction are calculated from the CAD outline shown here."},{"id":"brake-review-note-5","label":"Strength and worst-case fatigue life","value":"Strength over one lap is calculated twice: first based on test-day results, then on the worst case, assuming perfect driving conditions and 2,450 N of downforce. That is the design target at 65 mph. Both take the braking heat and the pad load of a settled lap. Caliper rebuilding, line inspection, rear-cooling work, and vehicle-temperature comparison remain next steps."},{"id":"brake-review-note-6","label":"Cooling-model plausibility","value":"Reproduce the component and cooling-curve conditions of the cited MIT study."},{"id":"brake-review-note-7","label":"Strength over one lap","value":"FEA of braking heat and pad load on a settled lap, based on test-day results and on the worst case. Based on the worst case: 1.19 (perfect driving, 2,450 N of downforce at 65 mph, the design target)."},{"id":"brake-review-note-8","label":"Review and next steps","value":"At the February 2026 review the Mk.8 rotor was still a fallback design: a “sure thing” derived from the Mk.7 rotor (30 holes per revolution) and intended to brake much like Mk.7 while the thermal model remained unvalidated. Further iteration with the thermal model led to the lighter 72-hole rotor in the later design review. V3 followed from strength and fatigue over one lap: wider pocket corners lower the peak stress, and 60 holes in three sizes keep it light. Caliper rebuilding and brake-line inspection are still ahead. The cold rear rotor keeps airflow integration open; measured vehicle temperatures would complete the model-to-hardware comparison."},{"id":"brake-review-note-9","label":"Notes on the record","value":"Methods and limits are recorded below."}]}
    ]
  },
  "jacket": {
    "sections": [
      {
        "id": "jacket-module",
        "title": "Cooling module",
        "items": [
          {
            "id": "jacket-heat-path",
            "label": "Heat path",
            "value": "From the air through the cold fins, the four Peltier modules and the waterblock into the water, then through the radiator to the room."
          },
          {
            "id": "jacket-peltier",
            "label": "How a Peltier module works",
            "value": "Two ceramic plates hold small n- and p-type blocks, joined in pairs by copper strips. The current runs through all of them in turn."
          },
          {
            "id": "jacket-water-loop",
            "label": "Water loop",
            "value": "From the radiator to the pump, through the waterblock and back to the radiator."
          },
          {
            "id": "jacket-cold-air",
            "label": "Air path",
            "value": "A fan under the cold heatsink blows up into a printed duct, which leads the air along the fins to the round outlet."
          },
          {
            "id": "jacket-size",
            "label": "Size",
            "value": "310 mm wide in the CAD, down from 371 mm, after the cold-side fan moved below the fins."
          },
          {
            "id": "jacket-fan-tradeoff",
            "label": "Fan trade-off",
            "value": "The cold-side fan first blew straight at the fins. Laid flat below them, it gives up some air speed for a smaller module that fits the backpack better."
          }
        ]
      },
      {
        "id": "jacket-model",
        "title": "The thermal model",
        "items": [
          {
            "id": "jacket-model-what",
            "label": "What it is",
            "value": "Two energy balances: one for the heat source, one for the coolant and radiator."
          },
          {
            "id": "jacket-model-check",
            "label": "Validated on a PC cooler",
            "value": "One Core Ultra 9 285K at four power settings, drawing 76 to about 265 W. The model was tuned to these runs. In the last two it was given 250 and 300 W; the logs show about 242 and 265 W."
          },
          {
            "id": "jacket-model-tuned",
            "label": "Before and after the correction",
            "value": "One fixed correction per run: 2, 9, 28 and 27°C, subtracted from the model’s curve, chosen by hand. It was then within 3.2°C of the measured maximum; uncorrected, it was 1.5 to 27°C too hot."
          },
          {
            "id": "jacket-model-floors",
            "label": "Minimum flows",
            "value": "Estimated before the build, for an assumed 103 W of heat: at least 0.74 L/min of water and at least 37.3 CFM of radiator air."
          },
          {
            "id": "jacket-model-loop",
            "label": "Estimates for the jacket",
            "value": "With thermal resistances I assumed: 32.3°C water and 34.4°C at the modules’ hot face, with 100 W leaving it in a 30°C room, and at least 83.4 CFM of radiator air. The validation on the PC cooler does not cover these figures, and no measurement was compared with them."
          },
          {
            "id": "jacket-model-limits",
            "label": "Where it stops",
            "value": "The model describes only how the hot side sheds heat. It says nothing about the Peltier modules or the cold side."
          }
        ]
      },
      {
        "id": "jacket-fabrication",
        "title": "Fabrication and test",
        "items": [
          {
            "id": "jacket-cover",
            "label": "Waterblock cover",
            "value": "Cut on the waterjet, with two threaded ports for the hoses."
          },
          {
            "id": "jacket-base",
            "label": "Waterblock base",
            "value": "Milled on the CNC mill in about two hours: 16 channels, 6 mm deep, and an O-ring groove, its depth and width held to ±0.005 in."
          },
          {
            "id": "jacket-seal",
            "label": "Seal",
            "value": "An O-ring lies in the groove, and 12 screws close the cover on it."
          },
          {
            "id": "jacket-assembly",
            "label": "Assembly",
            "value": "Filled with water and cleared of air, with no leak on the first assembly."
          },
          {
            "id": "jacket-test-temperature",
            "label": "Reading the temperature",
            "value": "An infrared thermometer, aimed through the outlet at the cold heatsink, read its surface every 30 seconds."
          },
          {
            "id": "jacket-test-power",
            "label": "Measuring the power",
            "value": "A programmable power supply measured 96 W with the Peltier modules, pump and fans running."
          }
        ]
      },
      {
        "id": "jacket-system",
        "title": "The complete system",
        "items": [
          {
            "id": "jacket-electrical",
            "label": "Electrical and control",
            "value": "I led the design: battery, fuses, emergency stop, thermal cutoffs, knobs and indicator lights."
          },
          {
            "id": "jacket-lights",
            "label": "Indicator lights",
            "value": "A strip on the jacket turns blue for cooling and red for heating, with a manual button as a backup."
          },
          {
            "id": "jacket-heating",
            "label": "Heating",
            "value": "A resistive heater, the work of teammates."
          },
          {
            "id": "jacket-weight",
            "label": "Weight and cost",
            "value": "9.59 lb, as the team reported it, against a limit of 20 lb; $223.89 of bought parts against a budget of $225."
          }
        ]
      },
      {"id":"jacket-design-review-notes","title":"Design review notes","items":[{"id":"jacket-review-note-1","label":"A backpack to cool a jacket’s air","value":"jA/Cket is a backpack and a jacket: the backpack is built to blow cooled or heated air into the jacket. The cooling module had to take air from 30 to 20°C within 20 minutes and remove at least 100 W of heat. The limits were 120 W of electrical power, no leakage and a 350 × 350 × 200 mm envelope."},{"id":"jacket-review-note-2","label":"The hot side sets the design","value":"Current through pairs of n- and p-type semiconductors takes up heat on one face and gives it off on the other. The modules add their own electrical power as heat, so the cooling is limited by how well the hot side sheds all of it. Water runs through 16 channels in the waterblock, then to a radiator with two 120 mm fans. A third fan blows air along the cold fins to the outlet for the jacket."},{"id":"jacket-review-note-3","label":"A thermal model validated on a PC cooler","value":"I had built a thermal model of a PC liquid cooler and validated it on real hardware: one Core Ultra 9 285K at four power settings, drawing 76 to about 265 W. It has two energy balances, one for the heat source and one for the coolant and radiator, solved in MATLAB. I tuned the model to match: I adjusted its thermal resistance, and for each run I subtracted one fixed correction from its curve, chosen by hand (2, 9, 28 and 27°C). Corrected, it ended within 3.2°C of the measured maximum; uncorrected, it came out 1.5 to 27°C too hot. It was then used beside energy balances to size the jacket’s water loop. There I assumed a different thermal resistance, so its figures for the jacket are estimates that the validation does not cover. The model describes only how the hot side sheds heat, not the Peltier modules."},{"id":"jacket-review-note-4","label":"Machined, sealed and tested","value":"I machined the waterblock on the waterjet and the CNC mill, assembled the module, filled the loop with water and ran the tests. An infrared thermometer aimed at the cold heatsink read 23°C at the start and below 7°C from minute four until the test ended at 6.5 minutes. The module drew 96 W, measured with a programmable power supply, and no leak was seen in any orientation tried. What is left to measure is the temperature and the flow of the air."},{"id":"jacket-review-note-5","label":"Cold heatsink temperature","value":"Infrared thermometer aimed at the heatsink through the outlet, full loop, one reading every 30 seconds."},{"id":"jacket-review-note-6","label":"Electrical power, at most 120 W","value":"Programmable power supply, with the Peltier modules, pump and three fans running."},{"id":"jacket-review-note-7","label":"Review and next steps","value":"The first test ran before the water loop was connected, and the hot side reached about 125°C. The module could not keep running that way; the second test ran with the loop connected."}]},
      {"id":"jacket-tolerances","title":"Tolerances","items":[{"id":"jacket-tolerance-groove","label":"O-ring groove, depth and width","value":"±0.005 in. The seal depends on both."},{"id":"jacket-tolerance-face","label":"Face against the Peltier modules","value":"No tight flatness needed: thermal grease fills the gap."},{"id":"jacket-tolerance-why","label":"Why","value":"The tolerance is spent where the seal needs it."}]}
    ]
  },
  "seat": {
    "sections": [
      {
        "id": "seat-confirmed-build",
        "title": "Confirmed design and fabrication scope",
        "items": [
          {
            "id": "seat-vehicle",
            "label": "Vehicle",
            "value": "Mk.7 Formula SAE car."
          },
          {
            "id": "seat-responsibility",
            "label": "My responsibility",
            "value": "Design and fabrication of the driver seat."
          },
          {
            "id": "seat-material",
            "label": "Material",
            "value": "5052-H32 aluminum."
          }
        ]
      },
      {
        "id": "seat-fabrication-sequence",
        "title": "Fabrication",
        "items": [
          {
            "id": "seat-made-cut",
            "label": "Cutting",
            "value": "Cut out of 5052-H32 aluminum sheet with a plasma cutter."
          },
          {
            "id": "seat-made-bent",
            "label": "Bending",
            "value": "Then bent on a sheet metal bender."
          }
        ]
      },
      {"id":"seat-design-review-notes","title":"Design review notes","items":[{"id":"seat-review-note-1","label":"Goal","value":"Design and produce the Mk.7 driver seat for the vehicle build."},{"id":"seat-review-note-2","label":"Working constraints","value":"5052-H32 aluminum; perforated pan and back with folded side panels. Easy removal: the Mk.7 cockpit binder listed it as a seat goal, tied to accumulator installation. The cockpit was specified to fit drivers from the 5th-percentile female to the 95th-percentile male; removable foam padding lets drivers of different heights adjust their position in the seat quickly."},{"id":"seat-review-note-3","label":"Mk.7 seat design and fabrication","value":"I designed and made the Mk.7 driver seat for the Formula SAE car in 5052-H32 aluminum: a perforated pan and back with folded side panels. The Mk.7 cockpit binder listed easy removal as a seat goal, tied to accumulator installation, alongside supporting the driver and fitting drivers of all sizes. Seat geometry drew on a team mock-cockpit study: 20 team members of different heights and builds sat in an adjustable cockpit rig, giving data on preferred seat angle, visibility, steering-wheel height, and knee and elbow room. The study confirmed that the car should keep a relaxed driving position and set the location of the sub-belt bar. It was a pre-design ergonomics study, not a fit trial of the finished seat."},{"id":"seat-review-note-4","label":"The seat in the cockpit","value":"The Mk.7 seat design became a physical cockpit component, retaining the folded sides and perforated surfaces visible in the design record. Mk.6 drivers reported sliding around in the seat, so the Mk.7 design review proposed angling the seat’s side walls inward; the seat also carries flanges along the hip area for stiffer side support. The cockpit photograph places the finished seat beside the surrounding frame and controls."},{"id":"seat-review-note-5","label":"Seat and vehicle interfaces","value":"The seat bolts to the chassis at multiple points through weld nuts, an approach carried over from Mk.6 to reduce the tools and handling needed to remove and reinstall it; the multiple bolted points also restrain bending of the sheet and make the seat stronger. On Mk.6 the seat had no opening for the anti-submarine belts, so they wrapped around the side of the seat; the Mk.7 seat pan has an opening for them, and their mounting points moved to a dedicated chassis bar under the driver. The seat works with a purchased six-point FIA racing harness whose anti-submarine straps pass through that opening to the chassis bar. Removable foam seat pads adjust each driver’s head position and line of sight, so drivers of different heights can use the same seat."},{"id":"seat-review-note-6","label":"Design, fabrication, and supporting evidence","value":"The documented contribution is the Mk.7 seat’s design and fabrication, supported by CAD, cockpit context, and vehicle photographs. The original seat-support analysis image records related engineering work. The build record establishes design and manufacturing responsibility. The simulations give displacements, not a strength margin; a detailed rework history still requires its own evidence."},{"id":"seat-review-note-7","label":"Seat design and fabrication","value":"Confirmed personal responsibility for the Mk.7 seat. The seat was designed and fabricated for Mk.7."},{"id":"seat-review-note-8","label":"Geometry and interfaces","value":"Seat CAD viewed with cockpit and vehicle photographs. Pan, back, folded sides, and surrounding chassis are available for inspection."},{"id":"seat-review-note-9","label":"Review and next steps","value":"This case covers both designing the seat and making it: cut out with a plasma cutter, then bent on a sheet metal bender. The useful review compares the finished geometry and cockpit interfaces with the design intent; inspection and any rework are attributed only when confirmed."}]},
      {
        "id": "seat-side-load",
        "title": "Side-load simulation",
        "items": [
          {
            "id": "seat-side-load-what",
            "label": "Load",
            "value": "Simulated, not tested: 934 N sideways, cornering at 1.2 g, the highest measured on the car."
          },
          {
            "id": "seat-side-load-model",
            "label": "Model",
            "value": "The hip joints are modelled as welded, as on the real seat. The whole side load is put on one side wing. The 1 g study leaves them open: 14.3 mm there, 12.3 mm with the welds."
          },
          {
            "id": "seat-side-load-result",
            "label": "Result",
            "value": "The seat moves by up to 9.0 mm, at the front of the hip panel on the loaded side."
          },
          {
            "id": "seat-side-load-shared",
            "label": "Hip panel and wing together",
            "value": "With the same 934 N spread evenly over the hip panel and the wing, the hip panel moves by up to 68 mm and the sheet goes past its yield strength; the model has no frame, pads or belts to share the load."
          }
        ]
      }
    ]
  },
  "materialTest": {
    "sections": [
      {
        "id": "materialTest-instrument-and-fitting",
        "title": "Load measurement and fitting windows",
        "items": [
          {
            "id": "materialTest-load-transducer",
            "label": "Load transducer",
            "value": "The Instron 3345 setup used an Instron 2519-107 force transducer (5 kN)."
          },
          {
            "id": "materialTest-fabric-fit-window",
            "label": "Fabric fit window",
            "value": "Fabric modulus was fitted over the documented 0–20% engineering-strain interval."
          },
          {
            "id": "materialTest-ldpe-fit-window",
            "label": "LDPE fit window",
            "value": "LDPE modulus was fitted over the documented 0–7% engineering-strain interval."
          }
        ]
      },
      {
        "id": "materialTest-confirmed-build",
        "title": "Bamboo specimen geometry",
        "items": [
          {
            "id": "materialTest-bamboo-diameter",
            "label": "Measured bamboo diameter",
            "value": "5.79–6.33 mm diameter."
          }
        ]
      },
      {
        "id": "materialTest-test-record",
        "title": "Test record",
        "items": [
          {
            "id": "materialTest-test-dates",
            "label": "Test dates",
            "value": "The fabric specimens were tested on 24 June 2026 and the LDPE and bamboo specimens on 25 June 2026; the tensile moduli were presented in the lab’s weekly retrospective for 22–26 June."
          }
        ]
      },
      {
        "id": "materialTest-end-of-travel",
        "title": "Specimens to the end of the tests",
        "items": [
          {
            "id": "materialTest-strip-cutting",
            "label": "Strip cutting",
            "value": "The fabric strips were cut on a large rolling paper trimmer, each along its own direction."
          },
          {
            "id": "materialTest-fabric-travel",
            "label": "Fabric at the end of travel",
            "value": "All 22 fabric specimens were still carrying load when the test stopped at 20 mm."
          },
          {
            "id": "materialTest-ldpe-travel",
            "label": "Neck and stretch",
            "value": "The LDPE film necked and stayed clear. Seven of the eight LDPE specimens stretched 200 mm, to three times their starting length; one lost its load at 78 mm."
          },
          {
            "id": "materialTest-rod-failure",
            "label": "Rods past failure",
            "value": "All eleven rods were loaded past failure, with peak loads of 167–254 N."
          }
        ]
      },
      {"id":"materialtest-design-review-notes","title":"Design review notes","items":[{"id":"materialtest-review-note-1","label":"Working constraints","value":"Fabric directionality, sample scatter, fitting-window curvature, and irregular bamboo geometry."},{"id":"materialtest-review-note-2","label":"Material inputs for deformation modeling","value":"Separate tensile and bending tests supplied the membrane and bamboo stiffness inputs used directly by the vine cross-section model, reducing reliance on generic material assumptions. TPU-coated woven fabric required MD, TD, and 45° specimens. Pilot tests supported treating LDPE film as direction-independent; bamboo reinforcement needed a separate bending measurement."},{"id":"materialtest-review-note-3","label":"Tensile procedure and modulus fitting","value":"Thirty specimens compared fabric direction and LDPE: seven MD, seven TD, eight 45°, and eight film samples. The ASTM D882-based procedure adapted the nominal 250 mm gauge length to 100 mm for the available grips. Before each tensile test, the initial jaw-to-jaw separation was measured with a digital caliper and recorded as that specimen’s gauge length (99.79–100.26 mm). Width and thickness were measured on every specimen and multiplied to give its cross-sectional area (2.39–5.47 mm²). Strain-rate-based speeds and controlled conditions supported comparison, and least-squares modulus fits used explicit strain windows."},{"id":"materialtest-review-note-4","label":"Directional stiffness and fit limits","value":"Fabric stiffness measured 76.30 MPa in MD, 69.89 MPa in TD, and 41.78 MPa at 45°, supporting an orthotropic description. Solving the plane-stress orthotropic relation through the three measured mean moduli gives the uniaxial modulus at any in-plane angle, with its minimum near 46°. Coefficients of variation were 4.0% (MD), 3.5% (TD), 2.4% (45°) and 5.0% (LDPE). On-axis fits reached R² 0.992 (MD) and 0.993 (TD), while curvature reduced R² to 0.967 for 45° fabric and 0.950 for LDPE, limiting confidence in a single fitted modulus."},{"id":"materialtest-review-note-5","label":"Bamboo bending stiffness","value":"Eleven rods tested over a 73.37 mm span gave 81.7 ± 7.7 N/mm stiffness and EI = 0.672 ± 0.063 N·m², and every linear fit had R² above 0.999. Bending stiffness varied more from rod to rod than the membrane groups did: 9.4% across the eleven bamboo rods. The historical modulus conversion needs that convention rechecked, so bending stiffness EI remains the primary model input."},{"id":"materialtest-review-note-6","label":"Repeatability and fit quality","value":"Coefficients of variation 4.0% (MD), 3.5% (TD), 2.4% (45°) and 5.0% (LDPE); on-axis fabric R² 0.992 (MD) and 0.993 (TD), with lower 45° and LDPE fits."},{"id":"materialtest-review-note-7","label":"Rod geometry interpretation","value":"Historical E conversion requires rechecking; measured stiffness and EI remain usable independently of that convention."},{"id":"materialtest-review-note-8","label":"Review and next steps","value":"Pilot tests supported treating LDPE as direction-independent, while fabric required three directions. The diameter review keeps the rod result at the measured stiffness / derived EI level until the historical E conversion is corrected."},{"id":"materialtest-review-note-9","label":"Notes on the record","value":"The tensile gauge length was adapted to the available grips; the rod tests use a documented repeatable fixture and fitting procedure. The original per-rod EI / E plot is retained as a historical calculation: with 5.79–6.33 mm confirmed as diameter, its E conversion requires review. No corrected modulus is reported; force–deflection stiffness and EI remain the direct bending-test results."}]}
    ]
  },
  "ansysCfd": {
    "sections": [
      {
        "id": "ansysCfd-original-teaching-case",
        "title": "Original teaching-case configuration",
        "items": [
          {
            "id": "ansysCfd-flow-configuration",
            "label": "Flow configuration",
            "value": "The original teaching script sets α = 3°, zero sideslip, a freestream temperature of 288.16 K and an operating pressure of 101,325 Pa."
          },
          {
            "id": "ansysCfd-geometry-scope",
            "label": "Geometry scope",
            "value": "The source case represents an eight-body aero-core subset of the 54-body model and excludes the propeller."
          },
          {
            "id": "ansysCfd-solver-execution",
            "label": "Solver execution",
            "value": "The reference launcher uses double precision and a four-processor configuration, with the GUI disabled."
          }
        ]
      }
    ]
  },
  "aura": {
    "sections": [
      {
        "id": "aura-power-hardware",
        "title": "Documented power hardware",
        "items": [
          {
            "id": "aura-motor-driver",
            "label": "Motor driver",
            "value": "The project report identifies the drive controller as PN00218-CYT14, rated there at 30 A continuous and 80 A peak."
          },
          {
            "id": "aura-battery-capacity",
            "label": "Battery capacity",
            "value": "24 V, 25 Ah LiFePO4 battery."
          }
        ]
      },
      {
        "id": "aura-steering-tradeoff",
        "title": "Steering tradeoff",
        "items": [
          {
            "id": "aura-stepper-torque",
            "label": "Stepper torque",
            "value": "NEMA 23 steering steppers specified at 2.4 N·m."
          },
          {
            "id": "aura-documented-limitation",
            "label": "Documented limitation",
            "value": "Increasing the step setting from 200 to 1600 reduced chain skipping but slowed steering. The team identified DC steering motors with absolute encoders as a future redesign."
          },
          {
            "id": "aura-steering-debugging",
            "label": "Steering debugging",
            "value": "Steering was the team’s hardest integration problem: the wheels kept jumping and losing precision. Integrating everything at once had made it hard to debug, so the team isolated components and removed the chain. That showed the stepper was not turning consistently and its mount was rubbing the steering pinion. Mechanical adjustments were combined with a software smoothing algorithm, tested with the gear ratio in mind, and software steering limits with a zero position referenced to the straight rear wheels."
          },
          {
            "id": "aura-stepper-threading",
            "label": "Step timing in software",
            "value": "The higher step count also exposed a control problem in the team’s software: each stepper is pulsed one step at a time, so the long step loops occupied the main thread. The two front wheels steered one after the other, and the drive moved only after steering finished. The team moved each steering and drive motor to its own thread so commands went out nearly at once."
          }
        ]
      },
      {
        "id": "aura-team-system-context",
        "title": "Team system context",
        "items": [
          {
            "id": "aura-compute-and-vision",
            "label": "Compute and vision",
            "value": "Raspberry Pi 4B (8 GB) running ROS 2 and OpenCV, with an Intel RealSense depth camera. The exact camera model is not specified."
          },
          {
            "id": "aura-manual-input",
            "label": "Manual input",
            "value": "Logitech F310 controller with bumper-held command interlocks."
          },
          {
            "id": "aura-tracking-pivot",
            "label": "Tracking pivot",
            "value": "The first person-tracking design, three UWB anchors on the robot and a tag on the user, gave inconsistent positions, partly because the steel motor and steering mounts reflected the signal. The team switched to the depth camera tracking a reflective belt in infrared."
          },
          {
            "id": "aura-collision-stop",
            "label": "Collision stop",
            "value": "In autonomous mode, a horizontal slice of the depth image acts as a forward stop zone: any object within 0.6 m directly ahead disables forward motion, leaving only reverse."
          }
        ]
      },
      {
        "id": "aura-confirmed-build",
        "title": "Target and tested build",
        "items": [
          {
            "id": "aura-initial-payload",
            "label": "Initial payload target",
            "value": "200 lb."
          },
          {
            "id": "aura-tested-payload",
            "label": "Tested payload",
            "value": "A race car and its driver, about 400 lb together, exceeding the initial target."
          },
          {
            "id": "aura-drive-model",
            "label": "Drive motor",
            "value": "MY1016Z geared DC motor, purchased as a 24 V, 250 W unit."
          }
        ]
      },
      {
        "id": "aura-fabrication-sequence",
        "title": "Fabrication",
        "items": [
          {
            "id": "aura-made-cut",
            "label": "Cutting",
            "value": "The wheel housings and motor mounts were cut from 0.25 in A36 plate on a waterjet."
          },
          {
            "id": "aura-made-weld",
            "label": "Welding",
            "value": "Tabs locate the housing plates; short TIG beads join them along the tabs."
          },
          {
            "id": "aura-made-paint",
            "label": "Paint",
            "value": "The welded parts were spray-painted for corrosion protection."
          }
        ]
      },
      {"id":"aura-design-review-notes","title":"Design review notes","items":[{"id":"aura-review-note-1","label":"Working constraints","value":"Loaded steering torque, chain engagement, fabrication access, and controller feedback. An early team requirement bounded the package: the robot had to fit through a 38-inch-wide campus doorway and move at walking pace."},{"id":"aura-review-note-2","label":"Front-wheel swerve packaging","value":"The front-wheel swerve layout combines traction and steering around a 200 lb payload target. My scope covered the motors, chains, sprockets, shafts, bearings, and mounts needed for those two motions. Front-wheel swerve was chosen over front-wheel steering with rear-wheel drive, which would have reduced maneuverability and made traction harder to keep. Steering each front wheel independently also let the wheel angles approach Ackermann behavior, with one wheel steering less than the other to reduce loaded scrub; the cost was a harder packaging and integration problem that later forced several parts to be rethought."},{"id":"aura-review-note-3","label":"Chain reduction and steering response","value":"Chain skipping shaped the steering drive. Space was tight around the MY1016Z drive motors, so the steering steppers were first mounted at the robot’s corners, driving through a 10-tooth sprocket; there they were unstable and left the sprockets too close together to tension the chain, and with the large difference in sprocket sizes and the short center distance the chain skipped. Moving the steppers toward the center, at the cost of a slightly smaller maximum steering angle, and redesigning the mount for an 18-tooth driving sprocket set farther away gave enough sprocket spacing to tension the chain and reduced skipping; the final steering reduction is 18:80. Raising the step setting from 200 to 1600 reduced skipping further but slowed steering."},{"id":"aura-review-note-4","label":"Fabricated mounts and clearance","value":"The drivetrain was kept as compact as possible to minimize steering resistance, which left little room for the wheel, wheel mount and wheel sprocket; the chain interfered with bolts in that space and broke. After testing several sprocket spacers, the thinnest one that cleared was kept, and shorter bolts were used to mount the drivetrain, freeing space for the rotating parts. Before the steel parts were waterjet-cut and welded, the drivetrain was built as a 3D-printed subassembly to test the fit, and the motor mount was slotted so the chain could be tensioned. Quarter-inch A36 steel provided strong, weldable housings and motor mounts suited to the available waterjet, TIG-welding, and painting processes."},{"id":"aura-review-note-5","label":"Payload test and steering limits","value":"The robot carried a race car and its driver, about 400 lb together, in testing, exceeding its 200 lb target; roughly 1 m/s² acceleration remains a design target. Shaft-mounted LPD3806 encoders were intended to provide speed and displacement feedback, but at full wheel speed the Raspberry Pi missed encoder pulses, so measured distance and speed undercounted. Steering was open-loop: with no steering encoder, only the stepper’s commanded step count, a skip or an off-center wheel could not be detected or corrected. Slower steering persisted after the chain-skipping improvements, so the team identified DC steering motors with absolute encoders as a future architecture to evaluate."},{"id":"aura-review-note-6","label":"Drive response","value":"Roughly 1 m/s² remains the drivetrain design target; the encoders were intended to supply speed/displacement feedback, but the Raspberry Pi missed pulses at full wheel speed."},{"id":"aura-review-note-7","label":"Review and next steps","value":"Payload testing met the original carrying objective, but steering speed and chain engagement remained coupled. Below 1600 steps the chain slipped quickly, and the team noted that 1600 steps instead of 200 makes steering eight times slower, on top of the 18:80 reduction. Steering was open-loop, so a skip or an off-center wheel could not be detected or corrected; steering lagged the responsive drive, and in autonomous following, fast or side-to-side movement by the user could make the cart lose the person. This is why DC steering motors with absolute encoders are the identified redesign."}]}
    ]
  },
  "pool": {
    "gallery": [
      {
        "src": "assets/pool-stills-20261231/launcher-1280.webp",
        "small": "assets/pool-stills-20261231/launcher-640.webp",
        "alt": "Blue launcher held over the pool table with the cue pointing left.",
        "caption": "The working launcher."
      },
      {
        "src": "assets/pool-stills-20261231/before-1280.webp",
        "small": "assets/pool-stills-20261231/before-640.webp",
        "alt": "The cue tip lines up with the cue ball on the blue felt.",
        "caption": "Before the shot."
      },
      {
        "src": "assets/pool-stills-20261231/after-1280.webp",
        "small": "assets/pool-stills-20261231/after-640.webp",
        "alt": "The cue extends and the cue ball has moved toward the center of the table.",
        "caption": "Just after the shot."
      }
    ],
    "media": {
      "assets/pool-stills-20261231/launcher-1280.webp": { "kind": "photo", "width": 1280, "height": 448 },
      "assets/pool-stills-20261231/before-1280.webp": { "kind": "photo", "width": 1280, "height": 800 },
      "assets/pool-stills-20261231/after-1280.webp": { "kind": "photo", "width": 1280, "height": 800 }
    },
    "sections": [
      {
        "id": "pool-cue-fabrication",
        "title": "Cue and cue-base fabrication",
        "items": [
          {
            "id": "pool-contribution",
            "label": "Contribution",
            "value": "The final presentation attributes the pool cue and cue-base work to Kefan."
          },
          {
            "id": "pool-machining-process",
            "label": "Machining process",
            "value": "The cue-base used a conversational mill to make its intricate geometry; maintaining a consistent cue diameter was a fabrication challenge. To keep the long cue’s diameter consistent, I learned long-part lathe techniques for holding tight tolerances from the shop assistants."
          },
          {
            "id": "pool-cue-turning",
            "label": "Turning the cue",
            "value": "I turned the cue from solid 6061 aluminum on a lathe. Keeping one diameter from end to end was the challenge."
          },
          {
            "id": "pool-cue-base-milling",
            "label": "Milling the cue base",
            "value": "I machined the aluminum cue base on a conversational mill. I left 0.005 in of clearance in the base for the epoxy."
          },
          {
            "id": "pool-cue-bond",
            "label": "Joining cue and base",
            "value": "Epoxy alone holds the cue in its base."
          },
          {
            "id": "pool-plasma-fit",
            "label": "First plates",
            "value": "Early plasma-cut plates had poorly controlled tolerances. Screw holes needed 0.010 in accuracy; plasma cutting could not even keep them round."
          },
          {
            "id": "pool-plate-waterjet",
            "label": "Side plate",
            "value": "The aluminum side plate was then cut on a waterjet, and its parts fit."
          },
          {
            "id": "pool-cover-acrylic",
            "label": "Cover and clear side",
            "value": "The steel top was bent from sheet; the clear side is laser-cut acrylic."
          }
        ]
      },
      {
        "id": "pool-loading-detail",
        "title": "Loading mechanism detail",
        "items": [
          {
            "id": "pool-rack-support",
            "label": "Rack support",
            "value": "The rack connects to a bottom slider for stability while pulling the cue against surgical-tubing tension."
          },
          {
            "id": "pool-package",
            "label": "Compact package",
            "value": "Drive, rack, trigger and cue share a housing 53 mm wide."
          },
          {
            "id": "pool-drive-ratio",
            "label": "Drive ratio",
            "value": "The 2:1 chain drive halves the motor’s speed and doubles its torque at the pinion. An adjustable tensioner reduces chain skipping."
          },
          {
            "id": "pool-tubing-ends",
            "label": "Tubing",
            "value": "Both ends of the surgical tubing are fixed in the front plate."
          },
          {
            "id": "pool-rack-return",
            "label": "Hook and release",
            "value": "The trigger lifts the hook off the cue bar and the tubing fires the cue. The rack stays back until the motor runs it forward and the hook catches the cue again."
          },
          {
            "id": "pool-laser-line",
            "label": "Laser",
            "value": "A laser line on the cloth shows the shot direction."
          }
        ]
      },
      {"id":"pool-design-review-notes","title":"Design review notes","items":[{"id":"pool-review-note-1","label":"Working constraints","value":"Plate tolerances, long-part machining, wire routing, and component access. At concept review the team named its biggest risks: the rubber tubing breaking or deforming after use, too little motor torque, the motor overheating, a housing that might not be strong enough, and the need to keep the launcher small and portable."},{"id":"pool-review-note-2","label":"Adjustable cue power and aiming","value":"The launcher started from a local need: pool is one of the most popular games at Olin, but it is not beginner-friendly, especially for people with disabilities or eye conditions. The team set out to build a shooter that could make the shot without any pool experience, with laser alignment and a physical release setting to choose shot direction and strength. The compact team mechanism aims to provide break-shot power."},{"id":"pool-review-note-3","label":"Tubing storage and trigger position","value":"Surgical tubing stores energy as a chain-driven rack and pinion pull back the cue. The trigger latch holds the cue and can be released at any point along the loading track, so the release position sets the shot. The motor drives the pinion through a chain drive whose ratio was chosen to give enough torque to load the cue; an adjustable tensioner reduces chain skipping. The bottom slider supports the rack against tubing tension, and laser aiming and switch actuation connect the mechanism to the player’s controls."},{"id":"pool-review-note-4","label":"Waterjet fit and cue machining","value":"At concept review the team planned a process for each part: CNC milling for the sprocket mounts, 3D printing for the rack and pinion, waterjet cutting and CNC for the trigger parts, and the lathe for the latch pins. Plasma-cut parts, however, could not hold the hole and joint tolerances the crowded mechanism needed, even after hours of sanding and angle grinding, so the team switched those parts to the waterjet, which cuts far more accurately. To keep the long cue’s diameter consistent, I learned long-part lathe techniques for holding tight tolerances from the shop assistants, while a conversational mill handled the intricate cue base. Wire lengths and routing also had to clear the moving assembly."},{"id":"pool-review-note-5","label":"Working prototype and user tests","value":"Shop iteration produced a working cue-loading and release prototype with laser aiming and adjustable shot strength; the launcher was working 48 hours before the project deadline. We played pool with it in the pool room. Beginners and people with hand disabilities played noticeably better with the Pool Sniper than with a standard cue, and they enjoyed the game more. This is what we saw in play; shot repeatability has not been measured."},{"id":"pool-review-note-6","label":"Review and next steps","value":"Once the launcher worked, we played pool with it: beginners and people with hand disabilities did noticeably better than with a standard cue. Shot repeatability is the next thing to measure."},{"id":"pool-review-note-7","label":"Notes on the record","value":"The animation follows the launcher’s CAD and illustrates pullback and release. It does not establish exact tooth contact or measured launch force."}]}
    ]
  },
  "formlabs": {
    "sections": [
      {
        "id": "formlabs-scent-interface",
        "title": "Fragrance interface",
        "items": [
          {
            "id": "formlabs-input-levels",
            "label": "Input levels",
            "value": "Six fragrance choices, each presented with an intensity setting from 0 to 5."
          },
          {
            "id": "formlabs-dispensing-architecture",
            "label": "Dispensing architecture",
            "value": "Gantry plus pipette, with a Raspberry Pi and touch screen for the interface."
          }
        ]
      },
      {
        "id": "formlabs-electrical-integration",
        "title": "Electrical integration",
        "items": [
          {
            "id": "formlabs-stepper-driver-tuning",
            "label": "Stepper-driver tuning",
            "value": "The team’s final presentation records current-control debugging on a DRV8824 and tuning its current limit."
          },
          {
            "id": "formlabs-controller-link",
            "label": "Controller link",
            "value": "USB serial connected the Raspberry Pi and Arduino."
          }
        ]
      },
      {
        "id": "formlabs-procurement",
        "title": "Purchased parts",
        "items": [
          {
            "id": "formlabs-order-form",
            "label": "Order form",
            "value": "The organizers ordered 26 purchased items for the team, totalling $475.22 on the hackathon order form."
          }
        ]
      }
    ]
  },
  "education": {
    "sections": [
      {
        "id": "education-kit-hardware",
        "title": "Kit hardware",
        "items": [
          {
            "id": "education-pickup-selection",
            "label": "Pickup selection",
            "value": "Two pickups and a three-way pickup-selector switch."
          }
        ]
      },
      {
        "id": "education-prototype-cost",
        "title": "Target price and preparation",
        "items": [
          {
            "id": "education-reported-build-cost",
            "label": "Target price and preparation time",
            "value": "$100 target price; 3–5 hours to prepare a functional guitar assembly kit."
          }
        ]
      },
      {
        "id": "education-interest-research",
        "title": "Early interest research",
        "items": [
          {
            "id": "education-parent-interviews",
            "label": "Parent interviews",
            "value": "10 of 14 interviewed Olin parents expressed interest in the guitar-building offering."
          },
          {
            "id": "education-children-s-concept-response",
            "label": "Children’s concept response",
            "value": "7 of 8 children shown the CAD model and activity poster expressed interest in building a guitar."
          }
        ]
      },
      {
        "id": "education-assembly-scope",
        "title": "Assembly and setup",
        "items": [
          {
            "id": "education-stringing-time",
            "label": "Stringing time",
            "value": "Guided stringing took about 30 more minutes."
          }
        ]
      },
      {
        "id": "education-build",
        "title": "How the kit works",
        "items": [
          {
            "id": "education-kit",
            "label": "An electric guitar kit",
            "value": "I designed and made this kit as part of a team. Students build a playable guitar."
          },
          {
            "id": "education-bags",
            "label": "A bag for each step",
            "value": "Numbers mark the two pickup assemblies. Letters A through E mark the mounting steps."
          },
          {
            "id": "education-pickups",
            "label": "Spring mounts",
            "value": "Mount the neck pickup to the clear pickguard, then the bridge pickup to the bridge."
          },
          {
            "id": "education-plates",
            "label": "Two assemblies",
            "value": "Seat the pickguard and tuck in the leads. Start every bridge screw before tightening them."
          },
          {
            "id": "education-controls",
            "label": "No soldering",
            "value": "Fit the control panel, secure the jack with its nut and plug in the color-coded leads."
          },
          {
            "id": "education-neck",
            "label": "From body to strings",
            "value": "Secure the printed cover. In the second kit, students fit the neck themselves."
          },
          {
            "id": "education-signal",
            "label": "From string to jack",
            "value": "The switch selects the pickups. An RC low-pass filter softens high frequencies as the tone knob turns."
          },
          {
            "id": "education-trials",
            "label": "Too easy, then the right level",
            "value": "The first kit was too easy for ages 8 and 9. We added assembly steps, and the second was the right level for grades 8 and 9."
          },
          {
            "id": "education-print",
            "label": "A printed body",
            "value": "We 3D printed the PLA body and gray circuit cover. Copper lines the pickup pockets."
          },
          {
            "id": "education-laser",
            "label": "A clear pickguard",
            "value": "We laser cut the acrylic pickguard. It carries the neck pickup, controls and output jack."
          },
          {
            "id": "education-adjust",
            "label": "Ready to play",
            "value": "After students struggled with setup, we adjusted the neck, bridge and pickups before packing."
          }
        ]
      },
      {"id":"education-design-review-notes","title":"Design review notes","items":[{"id":"education-review-note-1","label":"Working constraints","value":"Class-session feasibility, first-time builders, sound and playability, durability, and affordable preparation. Age-dependent confidence, unfamiliar wiring, and the work intentionally completed before students receive the kit."},{"id":"education-review-note-2","label":"Kit target price and preparation time","value":"The kit's target price is $100. Preparing a functional kit took 3–5 hours, making preparation labor part of the delivery model. The second version was designed for junior high students. Sound, durability, engineering learning, and classroom feasibility shape the assembly experience."},{"id":"education-review-note-3","label":"Coded assembly and preadjustment","value":"Letter-coded screws, color-coded solderless wiring, and preassembled shielding reduce unfamiliar operations. Preadjusted neck, bridge, and pickups support playability after assembly. Those choices make the first build more approachable but move work into preparation. The remaining design question is which student tasks provide useful learning and which mainly add frustration or setup risk."},{"id":"education-review-note-4","label":"Age-group trials and classroom timing","value":"All of the tests took place with the parents' consent. The neck was already fitted, and the children were bored. We added assembly steps, labeled bags and written instructions. At a high school, one ninth grader and two eighth graders fitted the neck themselves and finished the second build in about 45 minutes. Difficulty adjusting the neck and string height led us to preadjust the hardware."},{"id":"education-review-note-5","label":"Feedback and next classroom trials","value":"Feedback favored a STEAM building experience, prioritizing clearer instructions, less intimidating wiring, appropriate challenge, and durability. Interest interviews were positive for 10 of 14 parents and 7 of 8 children. These small exploratory groups guide the next design questions; broader classroom trials are needed to assess repeatable timing and usability."},{"id":"education-review-note-6","label":"Student assembly time","value":"The first build took about 10 minutes with the neck fitted beforehand. The second took about 45 minutes with students fitting the neck."},{"id":"education-review-note-7","label":"Review and next steps","value":"Feedback favored the STEAM experience and a clearer age fit. Wiring guidance, instructions, and challenge level became design inputs; preparation and guided stringing must remain visible when evaluating classroom time and cost."},{"id":"education-review-note-8","label":"Notes on the record","value":"The animation includes documented display-fit adjustments of about 2.319 mm at the neck and pickup front plate, plus a floor lift; these are illustration clearances, not manufacturing tolerances."}]}
    ]
  },
  "ftc": {
    "gallery": [
      {
        "src": "assets/editorial/home-models-20270118/ftc-wide-1800.webp?v=008e0890000e",
        "alt": "Assembled FTC robot with an aluminum lift, red panels and mecanum wheels.",
        "caption": "The FTC robot's drivetrain and cone-handling mechanism."
      }
    ],
    "media": {
      "assets/editorial/home-models-20270118/ftc-wide-1800.webp?v=008e0890000e": {
        "kind": "cad",
        "width": 1800,
        "height": 1200
      }
    }
  },
  "carbonSeat": {
    "sections": [
      {
        "id": "carbonSeat-confirmed-build",
        "title": "Materials and layup",
        "items": [
          {
            "id": "carbonSeat-resin",
            "label": "Resin",
            "value": "Easy Composites EL2 epoxy laminating resin."
          },
          {
            "id": "carbonSeat-main-layup",
            "label": "Main layup",
            "value": "20 plies of 3K, 200 g/m² twill carbon cloth."
          },
          {
            "id": "carbonSeat-local-reinforcement",
            "label": "Local reinforcement",
            "value": "Another 5–10 plies of small carbon-cloth patches in local areas, rather than across the entire shell."
          }
        ]
      },
      {
        "id": "carbonSeat-fabrication-sequence",
        "title": "Fabrication",
        "items": [
          {
            "id": "carbonSeat-made-mold",
            "label": "Mold",
            "value": "The male mold was built from 3D-printed blocks joined together, with putty filling the gaps."
          },
          {
            "id": "carbonSeat-made-cloth",
            "label": "Cloth",
            "value": "Twill cloth was draped over the back of the mold in separate pieces, left long past every edge."
          },
          {
            "id": "carbonSeat-made-resin",
            "label": "Resin",
            "value": "Resin was brushed on by hand."
          },
          {
            "id": "carbonSeat-made-patches",
            "label": "Reinforcement",
            "value": "Reinforcement patches cut from offcuts of the cloth were laid where the driver sits, about one every other ply."
          },
          {
            "id": "carbonSeat-made-bag",
            "label": "Vacuum bag",
            "value": "The layup then went under a vacuum bag."
          },
          {
            "id": "carbonSeat-made-demold",
            "label": "Demolding",
            "value": "Demolded with the cloth overhang still attached."
          },
          {
            "id": "carbonSeat-made-trim",
            "label": "Trimming",
            "value": "Cut back to the final outline, with the side openings and edge notches."
          }
        ]
      }
    ]
  },
  "telecaster": {
    "sections": [
      {
        "id": "telecaster-confirmed-build",
        "title": "Body and electronics",
        "items": [
          {
            "id": "telecaster-body-material",
            "label": "Body material",
            "value": "Walnut."
          },
          {
            "id": "telecaster-pickups",
            "label": "Pickups",
            "value": "Fender Deluxe Drive."
          }
        ]
      },
      {
        "id": "telecaster-layout",
        "title": "Layout and wiring",
        "items": [
          {
            "id": "telecaster-fret-spacing",
            "label": "Frets and bridge",
            "value": "Each fret shortens the string by the same ratio, and the 12th halves it. That fixes where the bridge must sit."
          },
          {
            "id": "telecaster-pickup-positions",
            "label": "Two pickup positions",
            "value": "The string swings far over the neck pickup and sounds warm there. Close to the bridge it moves little and sounds bright."
          },
          {
            "id": "telecaster-neck-joint",
            "label": "Neck joint",
            "value": "The neck was bought finished. A close pocket and four screws hold it against the pull of the strings."
          },
          {
            "id": "telecaster-wiring-ways",
            "label": "Ways for the wires",
            "value": "Holes drilled before the glue-up, a slot cut from the front and a hole from the side carry the wires inside the body."
          },
          {
            "id": "telecaster-one-body",
            "label": "One routed body",
            "value": "Neck, bridge, pickups and controls all take their place from one routed body."
          }
        ]
      },
      {
        "id": "telecaster-body-record",
        "title": "Making the body",
        "items": [
          {
            "id": "telecaster-strips",
            "label": "Walnut strips",
            "value": "Seventeen numbered walnut strips cost less than one large blank."
          },
          {
            "id": "telecaster-wire-holes",
            "label": "Wire holes first",
            "value": "The inner wire holes were drilled in the strips first: once they are glued, a drill cannot reach them."
          },
          {
            "id": "telecaster-glue-up",
            "label": "Glue-up",
            "value": "Titebond III and a night in the clamps make them one board."
          },
          {
            "id": "telecaster-routing",
            "label": "Routing",
            "value": "Screws at the four corners hold the board while a ShopBot CNC router cuts the pockets and the outline."
          },
          {
            "id": "telecaster-own-template",
            "label": "Laser-cut template",
            "value": "I laser-cut a template to check the pockets and to place the jack hole drilled from the side."
          },
          {
            "id": "telecaster-sanding",
            "label": "Sanding",
            "value": "Rounded edges and sanding prepare the walnut for its finish."
          },
          {
            "id": "telecaster-coats",
            "label": "Finish coats",
            "value": "A sprayed brown sealer, primer, sanding and white spray-can coats took more than a week."
          },
          {
            "id": "telecaster-fitting",
            "label": "Hardware and electronics",
            "value": "The bought neck, the Fender Deluxe Drive pickups and the controls go on after the finish."
          }
        ]
      }
    ]
  }
};
