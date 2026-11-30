/* ============================================================================
   CONTENT — the only file you edit. Save and reload, no build step.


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

   A PICTURE inside a body — put it on its own line:
       ![Caption goes here](img/file.png)
   Add {light} after it for a chart or screenshot that has a white background
   of its own:
       ![Caption](img/chart.png) {light}

   OPTIONAL EXTRAS
     projects   tag, title, result, stack, blurb, id,
                links: [["GitHub", "https://..."]]
   ============================================================================ */

window.SITE = {

  author: "Kaleb Kim",

  /* the PROFILE panel: [label, value, sub] — sub is the dimmer part after | */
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

  links: [
    ["LinkedIn", "linkedin.com/in/kalebtkim", "https://www.linkedin.com/in/kalebtkim/"],
    ["GitHub", "@kalebtkim", "https://github.com/kalebtkim"]
  ],

  /* EDUCATION  newest first. No descriptions here by design: the logo, the
     institution, what was studied and when. `mark` is any square image in
     img/; swap a placeholder tile for a real logo and nothing else changes. */
  education: [
    { school: "Texas A&M University",
      line: "B.S. Computer Engineering",
      from: "Aug 2026", to: "May 2030", mark: "img/tamu.png", glow: "#8c1d1d" },
    { school: "Martin High School",
      line: "STEM Academy, Engineering and Computer Science",
      from: "Aug 2022", to: "May 2026", mark: "img/mhs.png", glow: "#e4002b" },
    { school: "University of Texas at Arlington",
      line: "Summer Dual Enrollment",
      from: "Jun 2025", to: "Aug 2025", mark: "img/uta.png", glow: "#0064b1" },
    { school: "University of Texas at Dallas",
      line: "Computer Science Outreach Program",
      from: "May 2022", to: "Jul 2022", mark: "img/utd.png", glow: "#e87500" }
  ],

  /* EXPERIENCE  newest first. One short line each. The column is capped to
     the height of the education column beside it and the rest fold behind a
     Show more button, so the order here is what decides what is seen first. */
  experience: [
    { org: "Lockheed Martin", role: "System Design Engineer",
      from: "May 2027", to: "Aug 2027", mark: "img/lockheed.png", glow: "#1b75bb",
      note: "Incoming, F-35 program." },
    { org: "Lockheed Martin", role: "System Design Engineer",
      from: "Sep 2025", to: "Aug 2026", mark: "img/lockheed.png", glow: "#1b75bb",
      note: "157 defects resolved across C/C++ systems and requirements, F-35." },
    { org: "NCESSE", role: "Student Researcher",
      from: "Aug 2023", to: "Nov 2024", mark: "img/ncesse.png", glow: "#4f9e6a",
      note: "Microgravity experiment flown to the ISS." },
    { org: "FRC Robotics Team 3676", role: "Engineering Officer",
      from: "2024", to: "2025", mark: "img/first.png", glow: "#ed1c24",
      note: "CNC machining, milling and CAD design." },
    { org: "AVR Drones", role: "Engineering Officer",
      from: "2024", to: "2025", mark: "img/avr.png", glow: "#1c9ad6",
      note: "UAV CAD design." },
    { org: "MHS Research Journal Website Club", role: "Design",
      from: "", to: "", mark: "img/rjc.svg", glow: "#9b7ddb",
      note: "UI/UX and graphic design." }
  ],

  /* NOTES  newest first. Each one is { title, date, body }; body takes
     the same text as a project body, blank line between paragraphs. */
  notes: [],

  projects: [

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
