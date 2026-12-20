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
       blurb  one line for the list, lead  the sentence under the title,
       when  dates, points  complete sentences without pronouns, note  what the
       result does not show (noteLabel changes the word in front of it),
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
      when: "2026 - present",
      title: "CubeSat Attitude Determination on F´",
      blurb: "IMU driver, quaternion estimator and fault protection for a CubeSat, on NASA's F´ flight software",
      lead: "Attitude determination for a CubeSat, written for NASA's F´ flight software.",
      stack: "C++, F´, FPP, I2C, GoogleTest",
      points: [
        "Three components make up the stack: an I2C driver for a 9-DoF IMU, a quaternion attitude estimator, and a fault monitor that latches safe mode.",
        "All of the logic is plain C++ with no F´ dependency, so it builds and runs under GoogleTest on a laptop. 17 tests pass.",
        "The estimator is a Mahony complementary filter. Euler angles lose an axis at 90° pitch, and the quaternion form stays unit-norm there. In the test, a 1°/s gyro bias is learned within 60 seconds.",
        "The driver reports a short read and an all-zero frame as separate errors. A short read points at wiring. An all-zero frame points at a sensor that stopped converting but still answers.",
        "The monitor needs several bad ticks in a row before it trips, so one noisy sample does nothing. Safe mode stays latched until a ground command clears it, and the event carries the value that tripped it."
      ],
      noteLabel: "Status",
      note: "F´ component wrappers (FPP) and a run on hardware are still to do.",
      code: [
        { file: "src/estimator.hpp", text: `void update(Vec3 gyro, Vec3 accel, Vec3 mag, double dt) {
    Vec3 w = gyro;
    if (norm(accel) > 1e-6 && norm(mag) > 1e-6) {
        Vec3 a = unit(accel);
        Vec3 m = unit(mag);

        Vec3 up_body = rotate(conj(q_), {0, 0, 1});

        // Flatten the field into (horizontal, vertical) in the world frame so
        // the filter never needs to know the local declination.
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
        { file: "src/fault_monitor.hpp", text: `// Returns an event only on the tick that puts the loop into safe mode.
std::optional<Event> step(const Reading& r) {
    bool bad[3] = {!r.imu_fresh, r.imu_fresh && !r.imu_changed, r.innovation > lim_.innovation};
    std::optional<Event> out;
    for (int i = 0; i < 3; i++) {
        count_[i] = bad[i] ? count_[i] + 1 : 0;
        if (!safe_ && count_[i] >= lim_.consecutive) {
            safe_ = true;
            out = Event{Fault(i), i == 2 ? r.innovation : double(count_[i])};
        }
    }
    return out;
}` },
        { file: "src/imu_frame.hpp", text: `// A short read and a frame of zeros are different problems (wiring vs. a part
// that stopped converting), so they come back as different statuses.
inline Parsed parseFrame(const uint8_t* buf, size_t n, const Calibration& cal) {
    if (n < kFrameBytes) return {FrameStatus::ShortRead, {}};

    bool zeros = true;
    for (size_t i = 0; i < kFrameBytes; i++) zeros = zeros && buf[i] == 0;
    if (zeros) return {FrameStatus::AllZeros, {}};

    return {FrameStatus::Ok, {apply(buf, cal.accel), apply(buf + 6, cal.gyro), apply(buf + 12, cal.mag)}};
}` },
        { file: "tests/estimator_test.cpp", text: `TEST(Estimator, GyroBiasIsLearned) {
    Quat q = truth(0.2, -0.1, 0.4);
    Vec3 bias = {0.02, -0.01, 0.015};   // rad/s, about 1 deg/s
    AttitudeEstimator est(2.0, 0.3);
    for (int i = 0; i < 6000; i++) est.update(bias, accelFor(q), magFor(q), 0.01);
    EXPECT_LT(deg(angleBetween(est.attitude(), q)), 1.0);
    EXPECT_NEAR(est.gyroBias().x, bias.x, 0.004);
    EXPECT_NEAR(est.gyroBias().y, bias.y, 0.004);
    EXPECT_NEAR(est.gyroBias().z, bias.z, 0.004);
}` }
      ]
    },

    {
      name: "UAV CAD",
      tag: "Built",
      when: "Nov 2024 - Dec 2025",
      title: "UAV Basic CAD/Simulation",
      blurb: "DEXI 5 competition drone, modelled in SolidWorks and simulated in Gazebo",
      lead: "DroneBlocks DEXI 5 modelled in SolidWorks and simulated in Gazebo for the AVR competition.",
      stack: "SolidWorks, URDF, ROS 2, Gazebo, PX4 SITL, MAVROS",
      image: "img/proj-uav-cad.webp",
      points: [
        "AVR rewards autonomy, which makes it mostly a software contest. A simulated airframe lets the whole team test code at any hour instead of waiting for time on the physical drone.",
        "The SolidWorks assembly reaches ROS 2 through the sw_urdf exporter. The frame is the base link, the motors branch off it, and each propeller sits on its own revolute joint.",
        "Every link carries an origin, a collision mesh and inertial properties. A URDF with default inertias still flies, but not like the real aircraft.",
        "Everything runs on WSL2: ROS 2 Iron, Gazebo Harmonic, PX4 SITL, MAVROS and the ROS/Gazebo bridge, with RViz for visualization. The model holds a hover under PX4.",
        "Role: design workflow and simulation architecture. Teammates built the MAVROS/MAVLink bridge and the control side.",
        "Planned: object detection in Python nodes, and a SvelteKit telemetry and video dashboard."
      ],
      code: [
        { lang: "text", file: "how the pieces connect", text: `SolidWorks assembly -> sw_urdf exporter -> URDF -> Gazebo Harmonic
Gazebo Harmonic  <->  PX4 SITL  <->  MAVROS  <->  ROS 2 Iron
Gazebo Harmonic  <->  ros_gz_bridge  <->  ROS 2 Iron

base_link
|-- motor_1 -- prop_1
|-- motor_2 -- prop_2
|-- motor_3 -- prop_3
\`-- motor_4 -- prop_4` },
        { lang: "xml", file: "dexi5.urdf (the shape of the file, values left out)", text: `<link name="base_link">            <!-- the frame, from the SolidWorks assembly -->
  <visual>...</visual>
  <collision>...</collision>
  <inertial>...</inertial>
</link>

<joint name="motor_1_joint" type="fixed">
  <parent link="base_link"/>
  <child  link="motor_1"/>
  <origin xyz="..." rpy="..."/>
</joint>

<joint name="prop_1_joint" type="continuous">   <!-- revolute with no limits, so it spins freely -->
  <parent link="motor_1"/>
  <child  link="prop_1"/>
  <axis xyz="0 0 1"/>                          <!-- along the path of revolution -->
</joint>` },
        { lang: "bash", file: "setup-ros2-gazebo.bat (the bash it writes into WSL)", text: `sudo apt-get install -y ros-iron-desktop python3-colcon-common-extensions python3-rosdep
sudo apt-get install -y gz-harmonic ros-iron-ros-gz ros-iron-ros-gz-bridge
sudo apt-get install -y ros-iron-mavros ros-iron-mavros-extras geographiclib-tools
sudo geographiclib-get-geoids egm96-5

mkdir -p ~/ros2_ws/src
cd ~/ros2_ws
source /opt/ros/iron/setup.bash
colcon build --symlink-install

cd ~/PX4-Autopilot
bash ./Tools/setup/ubuntu.sh --no-nuttx --no-sim-tools
make px4_sitl_default

export GZ_VERSION=harmonic
export GZ_SIM_RESOURCE_PATH=$GZ_SIM_RESOURCE_PATH:$HOME/PX4-Autopilot/Tools/simulation/gz/resources` }
      ],
      links: [["Setup script", "https://github.com/kalebtkim/px4-sitl-ros2-wsl-setup"]]
    },

    {
      name: "UAV frame",
      tag: "Built",
      when: "Jan 2025",
      title: "UAV Frame Build/Simulation",
      blurb: "Replacement airframe for a salvaged UAV, 250 × 178 × 65 mm in ABS",
      lead: "Replacement airframe for a salvaged UAV, 250 × 178 × 65 mm in ABS.",
      stack: "Autodesk Inventor, FEA, CAD, ABS",
      image: "img/proj-uav-frame.webp",
      points: [
        "The motors, electronics and hardware on the old UAV were still usable, so only the frame needed replacing. The new one is drawn in Inventor around those parts.",
        "Every part exists in two versions: one that prints cleanly on an FDM machine, and one drawn so it could come out of an injection mould later. The mould version sets most of the shapes: no undercuts, draft on the vertical faces, wall thickness a mould can fill.",
        "Landing case: four feet fixed, 30 N straight down through the centre of the plate. Peak von Mises stress is 4.44 MPa, against roughly 40 MPa yield for ABS.",
        "All four arm joints take a near-equal share of the load. The arm tips and feet are almost unloaded, so material could come out of both in a later revision."
      ],
      note: "One static load case, one mesh, stock ABS properties from Inventor. A real landing is an impact, so the true peak is higher than 4.44 MPa."
    },

    {
      name: "Mount plate",
      tag: "Built",
      when: "May 2026",
      title: "Bolted Mount Plate",
      blurb: "FEA practice: a bolted aluminium plate under 1,500 lbf",
      lead: "Bolted aluminium plate under 1,500 lbf, solved in Ansys as FEA practice.",
      stack: "Ansys, FEA, Inventor, 6061-T6",
      image: "img/proj-mount-plate.webp",
      points: [
        "A bolted plate under axial load is simple enough to estimate by hand, so a bad setup shows up immediately. That makes it a useful first problem.",
        "Geometry: 4 × 4 × 3/8 in, 6061-T6, four 1/4-20 clearance holes inset 0.6 in from the corners. Modelled in Inventor, exported as STEP, solved in Ansys.",
        "Load: 1,500 lbf across the top face, cylindrical supports on the four bores, static linear. The study ran at three mesh densities.",
        "Peak von Mises stress is 58.8 MPa at the bolt holes, a safety factor of 4.7 on 276 MPa yield. Maximum deflection is 0.0218 mm at the centre.",
        "Peak stress kept rising as the mesh got finer. The holes have perfectly sharp edges, which makes a singularity, and a fillet would bound the value."
      ],
      note: "No bolt preload, no bolt-to-bore contact, no fatigue case. The load is uniform pressure instead of passing through a joint."
    }

  ],

};
