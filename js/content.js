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

  /* EDUCATION  newest first. `mark` is any image in img/, square or a wide
     wordmark - it is fitted into one 96 x 32 slot and centred; `glow` is
     the halo colour behind it, and a near-neutral one is taken as stated
     rather than brightened. */
  education: [
    { school: "Texas A&M University", line: "B.S. Computer Engineering",
      when: "Aug 2026 - May 2030", mark: "img/tamu.png", glow: "#8c1d1d" },
    { school: "Martin High School", line: "STEM Academy",
      when: "Aug 2022 - May 2026", mark: "img/mhs.png", glow: "#000000" },
    { school: "The University of Texas at Arlington", line: "Dual enrollment",
      when: "Jun 2025 - Aug 2025", mark: "img/uta.png", glow: "#0064b1" },
    { school: "The University of Texas at Dallas", line: "CS outreach program",
      when: "May 2022 - Jul 2022", mark: "img/utd.png", glow: "#e87500" }
  ],

  /* EXPERIENCE  newest first. A second stint at the same place keeps its
     own title; only the repeated mark is held back, in the rendering. */
  experience: [
    { org: "Lockheed Martin", role: "System Design Intern II",
      when: "Incoming May 2027", mark: "img/aff-lockheed.webp", glow: "#1b75bb" },
    { org: "Lockheed Martin", role: "System Design Intern I",
      when: "Sep 2025 - Aug 2026", mark: "img/aff-lockheed.webp", glow: "#1b75bb" },
    { org: "NCESSE", role: "Researcher",
      when: "Aug 2023 - Nov 2024", mark: "img/aff-ncesse.webp", glow: "#565b58" },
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
      blurb: "Airframe rebuilt for a mould",
      stack: "Autodesk Inventor, FEA, CAD, ABS",
      image: "img/proj-uav-frame.webp",
      body: `
An old UAV airframe still had usable motors, electronics and hardware on it. The frame itself was the part worth replacing. This is that frame, rebuilt in CAD around the existing components.

The envelope was fixed at 250 x 178 x 65 mm. Material is ABS. The centre plate, arms, motor mounts and landing gear were each redrawn twice. Once to print cleanly on an FDM machine, and again so the geometry could be drawn from an injection mould later. That second constraint is what sets most of the shapes here. Undercuts were removed, draft was added to the vertical faces, and wall thickness was held to what a mould can fill rather than to what the loads need.

The landing case was the one worth checking. Static study: the four feet held, 30 N pushed straight down through the centre of the plate. Peak von Mises came out at 4.44 MPa. ABS yields near 40 MPa, so the frame carries about nine times the load it is built for. All four arm joints take a near-equal share. The arm tips and the feet themselves are close to unloaded. Material could come out of both in a later revision.

Inventor set the limits of the study. One static load case on one mesh, material properties from the stock ABS entry rather than from a coupon test, and no motor thrust or airflow in the model. A real landing is an impact, not a static push. The true peak is higher than 4.44 MPa by some factor this study cannot give.
`,
      role: "Solo project. Autodesk Inventor."
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      blurb: "Competition drone, modelled and flown",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.webp",
      body: `
The AVR competition rewards autonomy, which means most of the work is in software. Hardware that only exists as a physical prototype can only be tested at the bench, with a team around it. A simulated airframe can be flown by anyone on the team at any hour. That was the reason for building this model properly rather than approximately.

The airframe follows DroneBlock's DEXI 5 platform and was modelled in SolidWorks. Export to simulation goes through URDF, the format ROS uses to describe a robot's links and joints. The sw_urdf exporter handles the conversion. The frame becomes the base link. Motors branch off the frame. Propellers link off the motors as revolute joints, with each axis set along the path of revolution. Every link carries its own origin, collision mesh and inertial properties. A URDF with default inertias will fly, but it will not fly like the real thing.

The stack runs on WSL2: ROS 2 Iron, Gazebo Harmonic, PX4 SITL, and the ROS/Gazebo bridge between them. RViz handles visualization. The model loads and holds a hover under PX4 control.

Planned next: object detection through Python nodes, a SvelteKit telemetry and video dashboard, and Python middleware bridging ROS 2 to that front end.
`,
      role: "Team project, AVR Drones Club. Design workflow and simulation architecture; teammates built the MAVROS/MAVLink bridge and the control side."
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      blurb: "Bolted plate under axial load",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      body: `
A bolted plate under an axial load is the simplest useful FEA problem: the answer is roughly knowable by hand, so a wrong setup shows up immediately. That is why this one was chosen as practice.

Geometry is a 4 x 4 in plate, 3/8 in thick, in 6061-T6 aluminium, with four 1/4-20 clearance holes inset 0.6 in from the corners. Modelled in Inventor, exported as STEP, solved in Ansys. Load case: 1,500 lbf distributed across the top face, cylindrical supports on the four bores, static linear. The same study was run at three mesh densities, since a result that moves when the mesh does is a result about the mesh.

Peak von Mises reached 58.8 MPa at the bolt holes. Against 276 MPa yield that is a factor of 4.7. Maximum deflection was 0.0218 mm, at the centre of the plate. The two peaks fall in different places, which is the useful part: the holes carry the load path, the centre carries the bending.

The peak figure should not be trusted as it stands. The holes are drawn with perfectly sharp edges, and a sharp re-entrant corner reports stress that rises without limit as the mesh refines. A fillet, which is what a drilled hole actually has, would bound it. Also absent: bolt preload, contact between bolt and bore, and any fatigue case. The load arrives as uniform pressure rather than through a joint, which is gentler than the real thing.
`,
      role: "Solo project. Ansys and Autodesk Inventor."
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
Attitude control starts with knowing how the spacecraft is moving. That measurement comes from a 9-DoF IMU, and this F´ component is the driver that reads it.

The device sits on I2C. Angular rate and acceleration are read, calibration applied, and the result published as telemetry at 10 Hz. Offsets and scale factors are parameters rather than constants, so they can be set from the ground after a bench calibration.

Bus faults are reported, not swallowed. A device timeout, a short read and a reading of all zeros each raise a distinct event. The distinction matters. A timeout points at wiring or power, a short read at the bus. A plausible-looking frame of zeros points at a part that has stopped converting while still answering. Retrying quietly in place would hide all three behind the same silence.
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
The IMU reports how the spacecraft is moving. Attitude estimation turns that into where it is pointing. This passive F´ component fuses gyroscope, accelerometer and magnetometer into one quaternion estimate.

Quaternions rather than Euler angles, to avoid gimbal lock. At a 90 degree pitch an Euler representation loses an axis. An attitude controller that loses an axis stops controlling.

Each sensor fails in its own direction. The gyroscope is fast and quiet, but it integrates its own bias, so its error grows without bound. Gravity and magnetic north are absolute references that do not drift. They are noisy sample to sample, though, and the accelerometer reads any real acceleration as a change in "down".

A complementary filter plays those against each other. Angular rate is integrated at high frequency for the short term; the absolute references correct it slowly for the long term. The crossover sets how much drift is tolerated against how much noise is let through. Filter gain is a ground-settable parameter, so that trade can be made after flight data exists rather than before.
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
This is the component that moves the spacecraft. It takes the quaternion error between the current attitude and the commanded one, and drives a reaction wheel to drive that error to zero.

A reaction wheel works by conservation of angular momentum: spinning the wheel one way turns the spacecraft the other. Nothing is expended, which is why a wheel is preferred to thrusters for pointing. Proportional and derivative terms only - proportional on the error, derivative on the rate. No integral term. The steady-state error a reaction wheel leaves is small, and an integrator on a saturating actuator is a way to wind up and overshoot.

The implementation is split across two components on purpose. A passive component holds the control law; an active component owns the PWM output to the wheel. Nothing in the control law touches hardware, so it can be unit tested on the host. A slew that takes a minute on a bench takes milliseconds there, and a thousand initial conditions can be swept in a loop.

One wheel, so one axis of control.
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
A controller that cannot tell when it has lost the plot will keep acting on bad numbers. This F´ component watches for the three ways this loop is known to fail. Any one of them drops it into safe mode: a sensor gone quiet, a reaction wheel at momentum saturation, an attitude diverging from the commanded one.

Saturation is the interesting case. Once a wheel is at its limit it cannot add torque. The control law carries on commanding a correction that never arrives, and the error grows while the telemetry looks busy.

Each condition needs a configurable number of consecutive failures before it counts. A single outlying sample is a sample, not a fault. A spacecraft that safes itself on one noisy frame is its own failure mode.

Safe mode persists until a ground command clears it. Recovering on its own would hide the very event worth looking at. Every transition emits an event carrying the condition that triggered it and the value that breached the limit. The log says what happened, not that something did.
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
Attitude control cannot be tested in a lab: a spacecraft on a bench is sitting on a table, not falling freely. Hardware in the loop is the usual answer. The flight software runs on its real target. The physics it expects to see is supplied by a simulator.

A simulator on the host integrates rigid body dynamics, synthesizes the IMU samples the flight software would have read, and returns them over a serial link. Wheel commands come back the other way and become the next step's input. The loop closes through the real binary at its real rate.

The substitution happens at the driver boundary. The flight build is identical to the one that would fly. Nothing in it knows it is being tested: no simulation branch, no test mode, nothing to leave switched on by accident.

Cases include a 30 deg/s tumble at launch separation, an injected gyro bias, a wheel driven to saturation part way through a slew, and batches of randomized initial conditions run unattended.
`,
      role: "Solo project. C++ on F´, simulator in Python."
    }

  ],

};
