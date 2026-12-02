/* ============================================================================
   CONTENT - the only file you edit. Save and reload, no build step.


   Second paragraph.
   `
       },

   ADD A PROJECT         copy this into the projects list below
       {
         name: "Project name",
         image: "img/shot.webp",
         body: `
   What it is and what you did.
   `
       },

   That is the whole requirement. Blank lines separate paragraphs. Everything
   else is optional and worked out for you: the link, the one-line summary,
   the reading time.

   A PICTURE inside a body - put it on its own line:
       ![Caption goes here](img/file.png)
   Add {light} after it for a chart or screenshot that has a white background
   of its own:
       ![Caption](img/chart.png) {light}

   OPTIONAL EXTRAS
     projects   tag, title, result, stack, blurb, id,
                links: [[label, shown, href, mark]]  mark is optional
   ============================================================================ */

window.SITE = {

  author: "Kaleb Kim",

  /* the PROFILE panel: [label, value, sub] - sub is the dimmer part after | */
  profile: [
    /* A row is [label, value] and may add two more:
         [label, value, "dim trailing text", "img/logo.svg", "alt text"]
       Pass "" for the dim text if you only want the logo. Any colour of
       logo works, it is flattened to white and set to one height. */
    ["Major", "B.S. Computer Engineering", "", "img/tamu.png", "Texas A&M University"],
    ["Focus", "Flight software and embedded systems"],
    ["Role", "System design intern", "", "img/lockheed.png", "Lockheed Martin"]
  ],

  email: "caeroseoul@outlook.com",

  location: "TX, United States",

  links: [
    ["LinkedIn", "@kalebtkim", "https://www.linkedin.com/in/kalebtkim/", "img/linkedin.svg"],
    ["GitHub", "@kalebtkim", "https://github.com/kalebtkim", "img/github.svg"]
  ],

  /* EDUCATION  newest first. `mark` is any square image in img/; `glow` is
     the halo colour behind it, and a near-neutral one is taken as stated
     rather than brightened. */
  education: [
    { school: "Texas A&M University", line: "B.S. Computer Engineering",
      when: "Aug 2026 - May 2030", mark: "img/tamu.png", glow: "#8c1d1d" },
    { school: "Martin High School", line: "STEM Academy",
      when: "Aug 2022 - May 2026", mark: "img/mhs.png", glow: "#000000" },
    { school: "UT Arlington", line: "Dual enrollment",
      when: "Jun 2025 - Aug 2025", mark: "img/uta.png", glow: "#0064b1" },
    { school: "UT Dallas", line: "CS outreach program",
      when: "May 2022 - Jul 2022", mark: "img/utd.png", glow: "#e87500" }
  ],

  /* EXPERIENCE  newest first. A second stint at the same place keeps its
     own title; only the repeated mark is held back, in the rendering. */
  experience: [
    { org: "Lockheed Martin", role: "System Design Intern II",
      when: "Incoming", mark: "img/lockheed.png", glow: "#1b75bb" },
    { org: "Lockheed Martin", role: "System Design Intern I",
      when: "Sep 2025 - Aug 2026", mark: "img/lockheed.png", glow: "#1b75bb" },
    { org: "NCESSE", role: "Researcher",
      when: "Aug 2023 - Nov 2024", mark: "img/ncesse.png", glow: "#565b58" },
    { org: "FRC Team 3676", role: "Engineering Officer",
      when: "2024 - 2025", mark: "img/first.png", glow: "#000000" },
    { org: "AVR Drones", role: "Engineering Officer",
      when: "2024 - 2025", mark: "img/avr.png", glow: "#1c9ad6" }
  ],

  /* NOTES  newest first. Each one is { title, date, body }; body takes
     the same text as a project body, blank line between paragraphs. */
  notes: [],

  projects: [

    /* ---- the one on the home page ----
       Carried over from the Google Slides portfolio: the middle of the
       three on its Projects slide. Figures and wording are that deck's
       own; the image is the Inventor stress plot lifted out of it. */

    {
      name: "UAV frame",
      tag: "Built",
      title: "UAV Frame Build/Simulation",
      stack: "Autodesk Inventor, FEA, CAD, ABS",
      image: "img/proj-uav-frame.webp",
      body: `
I had an old UAV airframe sitting around with good parts on it, so I rebuilt the frame in CAD to reuse them. The centre plate, arms, motor mounts and landing gear were all redrawn to print cleanly and to suit an injection mould later on, and the whole thing had to fit a 250 x 178 x 65 mm envelope in ABS.

To check it would survive a landing, I held the four feet in place and pushed 30 N straight down through the centre. The highest stress anywhere in the frame came out at 4.44 MPa, and ABS starts to break at around 40 MPa, so the frame is roughly nine times stronger than it needs to be. The load spreads evenly across all four arm joints, and the arm tips and feet barely see any of it. Wall thickness is set by what the mould can produce rather than by strength.

Inventor limited what I could ask of the study: one static load on a single mesh, material properties taken from its own library instead of measured, and no motor thrust or airflow in the model.
`,
      role: "Solo. Autodesk Inventor."
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.webp",
      body: `
This was the CAD model for our AVR competition drone, based on DroneBlock's DEXI 5 platform and built in SolidWorks. The reason for modelling it properly was that we could then fly it in simulation long before anyone cut a part.

To get it into simulation I exported the assembly to URDF, which is the format ROS uses to describe a robot's geometry and how its joints move. The frame became the base link, the motors branch off it, and the propellers link off the motors as revolute joints with their axes along the path of revolution. Each link carries its own origin, mesh and inertial properties, and the finished model loads and flies in Gazebo Harmonic with PX4 flight software, all running on WSL2.

I handled the design workflow and the simulation architecture, and how the pieces fit together. Still to come are object detection through Python nodes and a telemetry dashboard in SvelteKit.
`,
      role: "Team project for AVR. I did the design and the simulation setup; teammates did the MAVLink bridge and the control side. SolidWorks, ROS 2 and Gazebo."
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      body: `
I wanted practice setting up an FEA study properly, so I took a simple part and loaded it until I could see where it bends and where it would eventually fail. The part is a bolted mount plate: 4 x 4 inches, 3/8 inch thick, 6061-T6 aluminium, with four 1/4-20 clearance holes inset 0.6 inches from the corners. I modelled it in Inventor and exported it as STEP.

The load case puts 1,500 lbf across the top face with the four bolt bores held, solved as a static linear study and run again at three mesh densities so I could be sure the answer was not an artefact of the mesh. Peak stress came out at 58.8 MPa at the bolt holes, which is 4.7 times under the 276 MPa yield strength, and the plate sags 0.0218 mm at its centre. Stress peaks at the holes while deflection peaks in the middle, which tells me the bolt holes carry the load path and the centre takes the bending.

That peak figure is pessimistic. The holes are drawn with perfectly sharp edges, and a sharp corner reports infinite stress in an analysis like this, so filleting them as a real drilled hole is would give a truer number. The study also leaves out bolt preload, contact between the bolt and the bore, and fatigue, and it applies the load as uniform pressure rather than through an actual bolted joint.
`,
      role: "Solo. Ansys and Inventor."
    },

    /* ---- CubeSat attitude control on F´ ----
       Stubs for now. As each one gets built, fill in `result`, add a
       `links` row to the repo, and drop a screenshot in as `image`. */

    {
      name: "IMU driver",
      tag: "Planned",
      title: "Reading a 9-DoF IMU over I2C",
      blurb: "Sensor driver",
      stack: "C++, F´, FPP, I2C, GoogleTest",
      body: `
This is the driver that reads the spacecraft's motion sensor. It is an F´ component talking to a 9-DoF IMU over I2C, publishing calibrated angular rate and acceleration as telemetry ten times a second.

Bus faults are reported rather than swallowed. A device timeout, a short read and a reading of all zeros each raise a distinct event on the ground instead of being retried quietly in place, because the difference between those three says more about what is wrong than the reading itself would.
`,
      role: "Solo. C++ on F´."
    },

    {
      name: "Attitude estimator",
      tag: "Planned",
      title: "Quaternion attitude estimation",
      blurb: "Sensor fusion",
      stack: "C++, F´, quaternion math",
      body: `
Attitude estimation is how a spacecraft works out which way it is pointing. This component fuses the gyroscope, accelerometer and magnetometer into a single quaternion estimate of its orientation.

Each of those sensors is wrong in its own way: the gyroscope responds quickly but drifts over time, while gravity and magnetic north are steady references but noisy from one sample to the next. A complementary filter integrates angular rate at high frequency and corrects it slowly against those references, which bounds the drift without chasing the noise. The filter gain is exposed as a parameter, so it can be tuned from the ground.
`,
      role: "Solo. C++ on F´."
    },

    {
      name: "Control loop",
      tag: "Planned",
      title: "Quaternion PD control with a reaction wheel",
      blurb: "Attitude control",
      stack: "C++, F´, PWM, control theory",
      body: `
This is the part that actually turns the spacecraft. It takes the error between where the satellite is pointing and where it has been told to point, and drives a reaction wheel to close the gap.

The implementation is deliberately split in two: a passive component holding the control law, and an active component owning the PWM output to the wheel. Keeping them apart means the control law can be unit tested on a laptop with no hardware attached at all. There is one wheel, so the loop controls one axis.
`,
      role: "Solo. C++ on F´."
    },

    {
      name: "Fault protection",
      tag: "Planned",
      title: "Fault detection for the control loop",
      blurb: "Safe mode and limit monitoring",
      stack: "C++, F´, state machines",
      body: `
Anything flying needs a way to notice that it is in trouble and stop. This component watches system health and puts the control loop into safe mode when something goes wrong: a sensor that has gone quiet, a reaction wheel spun up as far as it goes, or an attitude drifting away from where it should be.

Each condition has to fail a configurable number of times in a row before it counts, so a single outlying sample cannot trip the spacecraft into safe mode. Once there it stays until the ground clears it, and every transition emits an event carrying both the condition that caused it and the value that breached the limit.
`,
      role: "Solo. C++ on F´."
    },

    {
      name: "HITL rig",
      tag: "Planned",
      title: "Closing the loop against simulated dynamics",
      blurb: "Hardware in the loop testing",
      stack: "C++, F´, Python, rigid body dynamics",
      body: `
Testing attitude control on real hardware in orbit is not an option, so this rig flies the spacecraft on a desk instead. A simulator on the host integrates the rigid body dynamics, synthesizes the IMU samples the flight software would have seen and returns them over a serial link, then takes the wheel commands back as its own input.

The substitution happens at the driver boundary, which means the flight build is identical either way and nothing in the flight software knows it is being tested. The cases it runs include a 30 deg/s tumble at launch separation, an injected gyro bias, a wheel hitting saturation part way through a slew, and batches of randomized initial conditions.
`,
      role: "Solo. C++ on F´, simulator in Python."
    }

  ],

};
