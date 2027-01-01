# RKDM Lab · 2-DOF Planar Arm

How can a robot reach the same point with its elbow in two different places? Drag the glowing tip, switch elbows and watch the joint angles change while the tip stays put.

[Run locally](#run-locally) · [Try the experiment](#one-target-two-poses) · [Derive the equations](docs/kinematics.md) · [Run the tests](#verification)

<picture>
  <source media="(prefers-reduced-motion: reduce)" srcset="docs/planar-arm.png">
  <img src="docs/planar-arm.gif" width="1152" alt="The arm traces a curved path, switches elbow configurations at (3, 2) metres and stops at maximum reach when a target falls outside the shaded workspace.">
</picture>

*Recorded in the simulator.* [Still image](docs/planar-arm.png)

## Run locally

Open [`index.html`](index.html) from the downloaded project folder in Chrome or Edge. Keep `lab.css`, `kinematics.js` and `lab.js` beside it. The simulator runs offline without a build step, server or package installation.

On Windows, open PowerShell in the project folder and run

```powershell
Start-Process .\index.html
```

## One target, two poses

1. Press **Reset**. Leave the links at **3 m** and **2 m**.
2. Set **Shoulder** to **0°** and **Elbow** to **90°**. The first link points right and the second points up.
3. Choose **Elbow up**. Compare the joint angles with the end-effector coordinates.

| Configuration | Shoulder θ₁ | Elbow θ₂ | Tip (x, y) |
| --- | ---: | ---: | --- |
| Elbow down | 0° | 90° | (3.00, 2.00) m |
| Elbow up | 67.4° | −90° | (3.00, 2.00) m |

Both poses solve the same inverse problem. The second angle is measured from the first link, so the second link points at **θ₁ + θ₂**. The [worked derivation](docs/kinematics.md#4-worked-example) shows how the two solutions arise.

## Explore the workspace

| Try this | What to watch |
| --- | --- |
| Move a slider or edit a number | The arm, equations and tip coordinates update together. |
| Drag the tip or select a grid point | The solver finds the joint angles for the selected elbow configuration. |
| Choose a point outside the shaded ring | An amber cross marks the request. The coordinates show where the arm actually stops. |
| Change a link length after picking a target | The workspace changes while the requested point stays fixed. Moving either joint returns to direct angle control. |
| Enable **Trace** and sweep the shoulder at 0° and 180° elbow angles | The tip draws the outer and inner boundaries. Turn Trace off to clear the path. |
| Focus the tip and press an arrow key | Move the target by 0.05 m. Hold Shift for 0.25 m steps. |

With the default links, the arm reaches every point between **1 m and 5 m** from the base. Make the links equal and the hole at the centre disappears.

## Verification

Use Node.js 24 from the project root. The tests use the built-in Node test runner.

```sh
node --check lab.js
node --test
```

The [test suite](tests/kinematics.test.js) checks known poses, the worked example, both workspace limits and folding near the origin. The round-trip test covers **7,560 cases** across five link pairs, 21 radii, 36 directions and two elbow branches. It computes the angles for each target, then checks that forward kinematics recovers both coordinates within `1e-8` m.

The [GitHub Actions workflow](.github/workflows/tests.yml) runs these commands on pushes and pull requests. It has no deployment step.

## Inside the simulator

| File | Responsibility |
| --- | --- |
| [`kinematics.js`](kinematics.js) | Forward and inverse solutions, reach limits and boundary handling |
| [`lab.js`](lab.js) | Pointer and keyboard input, SVG geometry, traces and live calculations |
| [`index.html`](index.html) · [`lab.css`](lab.css) | Controls, responsive layout and the in-app lab guide |
| [`docs/kinematics.md`](docs/kinematics.md) | Geometry, derivations, numerical stability and the worked example |

**Model limits.** This RKDM course project models two ideal revolute joints in a plane. Link lengths range from 0.5 to 5.0 m. Both joints can turn through a full revolution. The model omits collisions, forces, actuator limits and motion timing. Trace records sampled positions.

**Development note.** OpenAI Codex assisted with implementation, documentation, test design and browser verification. The diagram is drawn from the calculated joint positions using SVG.
