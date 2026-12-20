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

   SHORT FORM (what the projects use now): skip `body` and give
       blurb  one line for the list, points  3-5 short lines,
       note   one line on what the result does not show,
       code   [{ file, text }] snippets shown as code blocks
   `body` still works if you want paragraphs.

   OPTIONAL EXTRAS
     projects   tag, title, result, stack, blurb, id, points, note, code,
                links: [[label, href]]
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

  /* EDUCATION  newest first. `mark` is a square image in img/, fitted into
     a 32 px square centred in the mark column; `glow` is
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
      when: "Incoming May 2027", mark: "img/lockheed.png", glow: "#1b75bb" },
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

    {
      name: "CubeSat ADCS",
      tag: "In progress",
      title: "CubeSat Attitude Determination on F´",
      blurb: "IMU driver, quaternion estimator and fault protection for a CubeSat, on NASA's F´ flight software",
      stack: "C++, F´, FPP, I2C, GoogleTest",
      points: [
        "Three F´ components: a 9-DoF IMU driver over I2C, a quaternion attitude estimator, and fault protection that latches safe mode.",
        "The logic is plain C++ with no F´ dependency, so it runs under GoogleTest on a laptop. 17 tests pass.",
        "Estimator is a Mahony complementary filter. It stays unit-norm at 90° pitch and learns a 1°/s gyro bias within 60 s in the test.",
        "A short read and a frame of zeros are different driver errors, because they point at wiring and at a stalled sensor.",
        "Fault monitor needs N bad ticks in a row, then stays in safe mode until a ground command clears it. The event carries the value that tripped it."
      ],
      note: "Done: the three cores and their tests. Not done: the F´ component wrappers (FPP) and running on a board. That is the next step.",
      code: [
        { file: "src/estimator.hpp", text: `void update(Vec3 gyro, Vec3 accel, Vec3 mag, double dt) {
    Vec3 w = gyro;
    if (norm(accel) > 1e-6 && norm(mag) > 1e-6) {
        Vec3 a = unit(accel);
        Vec3 m = unit(mag);

        Vec3 up_body = rotate(conj(q_), {0, 0, 1});

        // flatten the field to (horizontal, vertical) so declination doesn't matter
        Vec3 h = rotate(q_, m);
        Vec3 field_world = {std::sqrt(h.x * h.x + h.y * h.y), 0, h.z};
        Vec3 field_body = rotate(conj(q_), field_world);

        Vec3 err = cross(a, up_body) + cross(m, field_body);
        innovation_ = norm(err);
        trim_ = trim_ + (ki_ * dt) * err;
        w = gyro + kp_ * err + trim_;
    }
    double rate = norm(w);
    if (rate > 0) q_ = normalized(q_ * fromAxisAngle(w, rate * dt));
}` },
        { file: "src/fault_monitor.hpp", text: `std::optional<Event> step(const Reading& r) {
    bool bad[3] = {!r.imu_fresh,
                   r.imu_fresh && !r.imu_changed,
                   r.innovation > lim_.innovation};
    std::optional<Event> out;
    for (int i = 0; i < 3; i++) {
        count_[i] = bad[i] ? count_[i] + 1 : 0;
        if (!safe_ && count_[i] >= lim_.consecutive) {
            safe_ = true;
            out = Event{Fault(i), i == 2 ? r.innovation : double(count_[i])};
        }
    }
    return out;
}` }
      ],
      role: "Solo project."
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      blurb: "DEXI 5 competition drone, modelled in SolidWorks and simulated in Gazebo",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.webp",
      points: [
        "Modelled the DroneBlocks DEXI 5 in SolidWorks for the AVR competition, so anyone on the team can fly it in simulation at any hour.",
        "Converted the assembly to URDF with the sw_urdf exporter. Frame is the base link, motors branch off it, propellers are revolute joints. Every link has its own origin, collision mesh and inertia.",
        "Runs on WSL2 with ROS 2 Iron, Gazebo Harmonic, PX4 SITL and the ROS/Gazebo bridge, with RViz for visualization. The model loads and holds a hover under PX4.",
        "Next: object detection in Python nodes and a SvelteKit telemetry and video dashboard."
      ],
      links: [["Setup script", "https://github.com/kalebtkim/px4-sitl-ros2-wsl-setup"]],
      role: "Team project, AVR Drones Club. I did the design workflow and simulation architecture. Teammates built the MAVROS/MAVLink bridge and the control side."
    },

    {
      name: "UAV frame",
      tag: "Built",
      title: "UAV Frame Build/Simulation",
      blurb: "Replacement airframe for a salvaged UAV, 250 × 178 × 65 mm in ABS",
      stack: "Autodesk Inventor, FEA, CAD, ABS",
      image: "img/proj-uav-frame.webp",
      points: [
        "The old frame was the part worth replacing. The motors and electronics were still good, so I rebuilt the frame in Inventor around them.",
        "Each part is drawn twice: once to print on an FDM machine, once so it could be injection moulded. That means no undercuts, draft on vertical faces and moulded wall thickness.",
        "Landing case, four feet fixed and 30 N straight down the centre: 4.44 MPa peak von Mises against about 40 MPa yield for ABS.",
        "All four arm joints take a near-equal share. The arm tips and feet are close to unloaded, so material can come out there."
      ],
      note: "One static load case on one mesh, with stock ABS properties. A real landing is an impact, so the true peak is higher than 4.44 MPa.",
      role: "Solo project."
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      blurb: "FEA practice: a bolted aluminium plate under 1,500 lbf",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      points: [
        "4 × 4 × 3/8 in 6061-T6 plate with four 1/4-20 clearance holes. Modelled in Inventor, exported as STEP, solved in Ansys.",
        "1,500 lbf over the top face, cylindrical supports on the four bores, static linear. Run at three mesh densities.",
        "Peak von Mises 58.8 MPa at the bolt holes, factor of safety 4.7 on 276 MPa yield. Maximum deflection 0.0218 mm at the centre."
      ],
      note: "Peak stress kept rising as the mesh got finer. The holes have sharp edges, which is a singularity, and a fillet would bound it. No bolt preload, contact or fatigue in the model.",
      role: "Solo project."
    }

  ],

};
