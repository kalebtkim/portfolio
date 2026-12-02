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
      image: "img/proj-uav-frame.jpg",
      body: `
Rebuilt an old UAV airframe in CAD to repurpose its parts, sized against a 250 x 178 x 65 mm envelope in ABS, with the centre plate, arms, motor mounts and landing gear reworked for a cleaner print finish and a theoretical mould.

Held the four landing feet and pushed 30 N straight down through the centre. Highest stress came out at 4.44 MPa against ABS breaking around 40, with all four arm joints loading about equally and the arm tips and feet close to negligible - nearly nine times the margin the frame needs, with wall thickness set by what the mould can produce.

Inventor constrained the study: a single static load on one mesh, material properties from its own library rather than measured, and no motor thrust or airflow in the model.
`
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.jpg",
      body: `
A CAD model of a UAV based on DroneBlock's DEXI 5 platform, built in SolidWorks for AVR competition use.

Converted the assembly to URDF with the sw_urdf exporter, which is how ROS describes a robot's geometry and movement. The link and joint tree treats the frame as the base link, branches the motors off it and links the propellers off the motors; the props are revolute joints with their axes along the path of revolution, and each link carries its own origin, mesh and inertial properties. The model loads and runs in Gazebo Harmonic with RViz visualization.

The simulation stack runs on WSL2: ROS 2 Iron, Gazebo Harmonic, PX4 SITL and the ROS/Gazebo bridging. I owned the design workflow and simulation architecture and how the pieces fit together; teammates handled the MAVROS/MAVLink bridge and control-side integration.

Next for competition use: image-based object detection through Python nodes, a SvelteKit telemetry and video dashboard, and Python middleware bridging ROS 2 to the front end.
`
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.jpg",
      body: `
A mount plate sized for a 1,500 lbf axial load, run through Ansys to check stress, deflection and whether the mesh holds the load.

A 4 x 4 in plate, 3/8 in thick in 6061-T6 aluminium, with four 1/4-20 clearance holes inset 0.6 in. Modelled in Inventor, exported as STEP. The load case puts 1,500 lbf across the top face with cylindrical supports on the four bores, static linear, run at three mesh densities.

Peak von Mises came out at 58.8 MPa at the bolt holes - a safety factor of 4.7 against 276 MPa yield - with maximum deflection of 0.0218 mm at the centre. Stress peaks at the holes and deflection at the centre: the bolt holes carry most of the load path, the centre carries the bending.

The peak figure is not quite honest, since the holes have perfectly sharp edges in CAD and sharp corners produce infinite stress in the analysis; filleting them, as a drilled hole actually is, would give a truer maximum. Not covered: static linear only, no bolt preload, no bolt-to-bore contact, no fatigue, and the load applied as uniform pressure rather than through a real bolted joint.
`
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
An F´ component reading a 9-DoF IMU over I2C, publishing calibrated angular rate and acceleration as telemetry at 10 Hz.

Bus error paths are handled explicitly. Device timeout, short reads, and readings of all zeros are each reported as distinct events rather than retried in place.
`
    },

    {
      name: "Attitude estimator",
      tag: "Planned",
      title: "Quaternion attitude estimation",
      blurb: "Sensor fusion",
      stack: "C++, F´, quaternion math",
      body: `
A passive F´ component fusing gyroscope, accelerometer and magnetometer data into a quaternion attitude estimate.

A complementary filter integrates angular rate at high frequency and corrects against the gravity and magnetic north reference at low frequency, bounding gyro drift without tracking sensor noise. Filter gain is exposed as a parameter tunable from the ground.
`
    },

    {
      name: "Control loop",
      tag: "Planned",
      title: "Quaternion PD control with a reaction wheel",
      blurb: "Attitude control",
      stack: "C++, F´, PWM, control theory",
      body: `
PD control on quaternion error, driving a reaction wheel to a commanded attitude.

The implementation is split across two components: a passive component holding the control law, and an active component owning the PWM output. The separation allows unit testing of the control law on the host with no hardware attached.

A single reaction wheel provides control about one axis.
`
    },

    {
      name: "Fault protection",
      tag: "Planned",
      title: "Fault detection for the control loop",
      blurb: "Safe mode and limit monitoring",
      stack: "C++, F´, state machines",
      body: `
A state machine monitoring system health and placing the control loop in safe mode on fault detection.

Monitored conditions include sensor timeout, reaction wheel momentum saturation, and attitude divergence. Each condition requires a configurable number of consecutive failures before triggering, preventing a false trip from a single outlying sample.

Safe mode persists until cleared by ground command. Each transition emits an event carrying the triggering condition and the breaching value.
`
    },

    {
      name: "HITL rig",
      tag: "Planned",
      title: "Closing the loop against simulated dynamics",
      blurb: "Hardware in the loop testing",
      stack: "C++, F´, Python, rigid body dynamics",
      body: `
A simulator running on the host, closing the control loop around an unmodified flight binary.

Rigid body dynamics are integrated on the host, synthesized IMU samples are returned to the flight software over a serial link, and wheel commands are fed back into the simulation.

Substitution occurs at the driver boundary, so the flight build contains no code specific to the simulation. Available test cases include a 30 deg/s tumble at separation, injected gyro bias, wheel saturation during a slew, and batched randomized initial conditions.
`
    }

  ],

};
