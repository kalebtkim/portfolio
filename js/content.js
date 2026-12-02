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
Old airframe rebuilt in CAD for a 250 x 178 x 65 mm envelope in ABS. Centre plate, arms, motor mounts and landing gear reworked for a cleaner print finish and a theoretical mould.

Feet held, 30 N down through the centre. Peak 4.44 MPa against ABS at 40 - nearly 9x margin, load even across all four arm joints. Wall thickness set by the mould.

Single static load, one mesh, library material properties, no thrust or airflow.
`
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.webp",
      body: `
DroneBlock DEXI 5 platform modelled in SolidWorks for AVR competition use.

Exported to URDF with sw_urdf: frame as base link, motors branching off it, props as revolute joints on the axis of revolution, inertial properties per link. Runs in Gazebo Harmonic with RViz.

Stack on WSL2 - ROS 2 Iron, Gazebo Harmonic, PX4 SITL. Mine: design workflow and simulation architecture. Teammates: MAVROS/MAVLink bridge and control-side integration.
`
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      body: `
4 x 4 in plate, 3/8 in thick, 6061-T6, four 1/4-20 clearance holes inset 0.6 in. Modelled in Inventor, exported as STEP.

1,500 lbf across the top face, cylindrical supports on the four bores, static linear at three mesh densities.

Peak von Mises 58.8 MPa at the holes - FoS 4.7 against 276 MPa yield. Max deflection 0.0218 mm at the centre: holes carry the load path, the centre carries the bending.

The holes are sharp-edged in CAD, so the peak reads high - filleting them would give a truer figure. No bolt preload, no contact, no fatigue.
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
State machine watching system health, dropping the control loop into safe mode on a fault. Monitors sensor timeout, wheel momentum saturation and attitude divergence.

Each condition needs a configurable run of consecutive failures, so one outlying sample cannot trip it. Safe mode holds until cleared by ground command; every transition emits the condition and the breaching value.
`
    },

    {
      name: "HITL rig",
      tag: "Planned",
      title: "Closing the loop against simulated dynamics",
      blurb: "Hardware in the loop testing",
      stack: "C++, F´, Python, rigid body dynamics",
      body: `
Simulator on the host closing the control loop around an unmodified flight binary: rigid body dynamics integrated host-side, synthesized IMU samples returned over serial, wheel commands fed back in.

Substitution happens at the driver boundary, so the flight build carries no simulation-specific code. Cases: a 30 deg/s tumble at separation, injected gyro bias, wheel saturation mid-slew, batched random initial conditions.
`
    }

  ],

};
