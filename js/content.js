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
A rebuild of an old UAV airframe in CAD, so its parts could be reused. The centre plate, arms, motor mounts and landing gear were redrawn to print cleanly and to suit a mould later, inside a 250 x 178 x 65 mm envelope in ABS.

Stress test: feet held, 30 N pushed down through the centre. Peak stress 4.44 MPa, against ABS breaking near 40 - about nine times the margin needed. Load sits evenly across all four arm joints.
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
A CAD model of a UAV for AVR competition use, based on DroneBlock's DEXI 5 platform, set up so it can fly in simulation before anything is built.

The assembly exports to URDF, which is how ROS describes a robot: the frame is the base, the motors hang off it, the propellers spin on the motors. It runs in Gazebo with PX4 flight software, all on WSL2.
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
An FEA exercise: a bolted aluminium plate, loaded until I could see where it bends and where it would break. A 4 x 4 in plate, 3/8 in thick, 6061-T6, with four bolt holes.

Pushed 1,500 lbf down on the face, held at the bolt holes, solved three times at different mesh sizes to check the answer held. Peak stress 58.8 MPa, 4.7 times under yield; it sags 0.0218 mm in the middle. The holes carry the load, the middle takes the bending.

The holes are drawn with sharp edges, which reads as higher stress than a real drilled hole, so that peak is pessimistic.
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
The driver that reads the motion sensor: a 9-DoF IMU on I2C, sending angular rate and acceleration out as telemetry ten times a second.

Bus faults are reported, not swallowed. A timeout, a short read and a reading of all zeros are three different events on the ground.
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
Works out which way the satellite is pointing, from the gyroscope, accelerometer and magnetometer together.

The gyro is fast but drifts; gravity and magnetic north are steady but noisy. A complementary filter leans on the gyro moment to moment and corrects against the steady references slowly, so the drift never builds up. Its gain can be tuned from the ground.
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
Turns the satellite to where it has been told to point, by spinning a reaction wheel against it.

Split in two on purpose: one piece holds the maths, another owns the motor output. That way the control law can be tested on a laptop with no hardware plugged in. One wheel, so one axis.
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
Watches for things going wrong and drops the satellite into safe mode when they do: a sensor gone quiet, a wheel spun up as far as it goes, an attitude drifting away from where it should be.

Each needs to fail several times in a row before it counts, so one bad sample cannot trip it. Safe mode holds until the ground clears it, and every trip reports what caused it and by how much.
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
Flies the satellite on a desk. A simulator on the laptop pretends to be the hardware: it works out how the satellite would move, feeds fake sensor readings back over a serial cable, and takes the wheel commands as its own input.

The swap happens at the driver, so the flight software is the same build either way - nothing in it knows it is being tested. Cases include a tumble at launch separation, a drifting gyro, and a wheel hitting its limit mid-turn.
`,
      role: "Solo. C++ on F´, simulator in Python."
    }

  ],

};
