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
       blurb  one line for the list, lead  the opening sentence on the page,
       points  3-6 complete sentences, note  what the result does not show
       (noteLabel changes the word in front of it),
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
      lead: "A CubeSat has to know which way it is pointing before it can do anything else, so I am writing that part for NASA's F´ flight software.",
      stack: "C++, F´, FPP, I2C, GoogleTest",
      points: [
        "The stack has three F´ components: a driver that reads a 9-DoF IMU over I2C, an estimator that turns those readings into a quaternion, and a monitor that puts the spacecraft into safe mode when the data goes bad.",
        "I kept the logic in plain C++ with no F´ dependency, so all of it runs under GoogleTest on a laptop. All 17 tests pass.",
        "The estimator is a complementary filter. It stays stable at 90° pitch, where Euler angles lose an axis, and in the test it learns a 1°/s gyro bias within 60 seconds.",
        "The driver treats a short read and a frame of all zeros as different errors. The first points at wiring, and the second at a sensor that has stopped converting while still answering.",
        "The monitor waits for several bad readings in a row, so one noisy sample cannot trip it. Once it trips, it stays in safe mode until a ground command clears it, and the event records the value that caused it."
      ],
      noteLabel: "Status",
      note: "The F´ component wrappers and a run on real hardware are not done yet. What exists is the C++ underneath them and its tests.",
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
      ]
    },

    {
      name: "UAV CAD",
      tag: "Built",
      title: "UAV Basic CAD/Simulation",
      blurb: "DEXI 5 competition drone, modelled in SolidWorks and simulated in Gazebo",
      lead: "A drone that only exists on a bench can only be tested when the team is in the same room, so I built one that anyone could fly in simulation.",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL",
      image: "img/proj-uav-cad.webp",
      points: [
        "I modelled the DroneBlocks DEXI 5 in SolidWorks for the AVR competition, which rewards autonomy and so mostly rewards software.",
        "To get it into ROS 2, I exported the assembly to URDF with the sw_urdf exporter. The frame is the base link, the motors branch off it, and the propellers hang off the motors as revolute joints.",
        "Every link has its own origin, collision mesh and inertia, because a URDF with default inertias does not fly like the real aircraft.",
        "The simulation runs on WSL2 with ROS 2 Iron, Gazebo Harmonic, PX4 SITL and the ROS/Gazebo bridge, and the model holds a hover under PX4.",
        "I owned the design workflow and the simulation architecture, and my teammates built the MAVROS/MAVLink bridge and the control side.",
        "Next are object detection in Python nodes and a SvelteKit telemetry and video dashboard."
      ],
      diagram: {
        src: "img/uav-sim-stack.svg",
        alt: "Simulation stack: SolidWorks assembly to sw_urdf exporter to URDF to Gazebo Harmonic, with ROS 2, a ROS/Gazebo bridge, PX4 SITL and a MAVROS bridge, all on WSL2",
        caption: "The simulation stack. Red outlines are my work, grey is my teammates' work, and dashed boxes are planned."
      },
      code: [
        { file: "dexi5.urdf (the shape of the file, values left out)", text: `<link name="base_link">            <!-- the frame, from the SolidWorks assembly -->
  <visual>...</visual>
  <collision>...</collision>
  <inertial>...</inertial>
</link>

<joint name="motor_1_joint" type="fixed">
  <parent link="base_link"/>
  <child  link="motor_1"/>
  <origin xyz="..." rpy="..."/>
</joint>

<joint name="prop_1_joint" type="continuous">   <!-- a revolute joint with no limits, so it spins freely -->
  <parent link="motor_1"/>
  <child  link="prop_1"/>
  <axis xyz="0 0 1"/>                          <!-- along the path of revolution -->
</joint>` }
      ],
      links: [["Setup script", "https://github.com/kalebtkim/px4-sitl-ros2-wsl-setup"]]
    },

    {
      name: "UAV frame",
      tag: "Built",
      title: "UAV Frame Build/Simulation",
      blurb: "Replacement airframe for a salvaged UAV, 250 × 178 × 65 mm in ABS",
      lead: "The motors and electronics on an old UAV were still good, so the frame was the only part worth replacing.",
      stack: "Autodesk Inventor, FEA, CAD, ABS",
      image: "img/proj-uav-frame.webp",
      points: [
        "I rebuilt it in Inventor around the existing parts, inside a fixed 250 × 178 × 65 mm envelope, in ABS.",
        "Every part is drawn twice, once to print on an FDM machine and once so it could be injection moulded later. The moulding constraint shaped most of the geometry: no undercuts, draft on the vertical faces, and walls thin enough for a mould to fill.",
        "For the landing case I fixed the four feet and pushed 30 N straight down the centre. Peak von Mises stress was 4.44 MPa, against roughly 40 MPa yield for ABS.",
        "The four arm joints share the load almost evenly, while the arm tips and feet carry almost none, so material could come out of both."
      ],
      note: "This is one static load case on one mesh with stock ABS properties. A real landing is an impact, so the true peak is higher than 4.44 MPa."
    },

    {
      name: "Mount plate",
      tag: "Built",
      title: "Bolted Mount Plate",
      blurb: "FEA practice: a bolted aluminium plate under 1,500 lbf",
      lead: "A bolted plate under axial load is simple enough to estimate by hand, which makes it a good way to check an FEA setup.",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      points: [
        "The plate is 4 × 4 × 3/8 in, 6061-T6, with four 1/4-20 clearance holes. I modelled it in Inventor, exported it as STEP and solved it in Ansys.",
        "I applied 1,500 lbf over the top face with cylindrical supports on the four bores, and ran the study at three mesh densities.",
        "Peak von Mises stress was 58.8 MPa at the bolt holes, a factor of safety of 4.7 on 276 MPa yield. The centre deflected 0.0218 mm.",
        "The peak kept climbing as I refined the mesh, which is the sign of a stress singularity. The holes are drawn with sharp edges, and a fillet would put a bound on it."
      ],
      note: "The model has no bolt preload, contact or fatigue case, and the load is a uniform pressure rather than something passing through a joint."
    }

  ],

};
