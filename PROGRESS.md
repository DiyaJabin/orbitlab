# OrbitLab progress

## Local build

- The new landing page pairs serif typography with a graphite and brass SVG arm. Scroll progress drives the two joints, orbital rings, text exit and lab reveal. The motion reverses on scroll up and respects reduced motion. No external animation runtime is required.
- The offline lab guide has three keyboard-accessible chapters. It uses four captures from the app and includes a playable Paper Plane example.
- Selecting **Try Paper Plane** restarts that sky with (0.5, 0) m already targeted. With links of 3 m and 2 m, the tip stops at 1 m. Entering 3 m for Link 2 closes the inner hole and collects the first star.
- The Audio menu on both screens controls a locally stored, one-minute ambient loop and the star tap separately. Both are opt-in. Music uses a 4-second crossfade baked into the WAV and starts at 15% volume. No microphone, remote media or installed packages are needed.
- The solver and the rules for collecting stars are unchanged.

## Verification

Run `node --test` from the project root with Node.js 24. All 18 tests passed locally, including 7,560 inverse-kinematics round trips and two sound tests.

The following extra checks ran against the local file in headless Chrome.

| Check | Result |
| --- | --- |
| Landing page and lab | Checked widths from 320 to 1440 px, the scroll transition, reduced motion, both launch options and touch dragging. |
| Keyboard | Tested Tab, Escape, guide arrow navigation, Home and End, Space on the sound control, joint sliders and arrow movement of the tip with and without Shift. |
| Guide | Checked image loading, guide scrolling, horizontal fit and the Paper Plane exercise on desktop and mobile layouts. |
| Star Chase | Completed all three skies, including wrong-elbow attempts and the unreachable first Paper Plane star. |
| Sound | Instrumented Web Audio source starts and sampled the signal in Chrome. With sound enabled, 25 successful collections produced 25 starts. No additional starts on failed attempts, repeated updates, redraws, resets or muted collections. |
| Media | Decoded all 47 frames of the README GIF and inspected selected frames. |

## Visual and music update

- Checked desktop, portrait and landscape layouts in Chrome, including widths from 320 to 1920 px. Verified the landing animation, reverse navigation, reduced motion, keyboard and touch controls.
- Played the local WAV in Chrome, sought across the loop point, changed volume and switched music and taps independently. The music stayed active during navigation. Rechecked collection counts with source instrumentation and the Paper Plane exercise.
- Refreshed the four guide screenshots and README demo using the live simulator.

## Simulator finish

- Reused the landing illustration’s metal finishes, joint hubs and four-point star in the calculated SVG arm. Brass identifies the first link and copper the second in the diagram, sliders and equations. The workspace now has angular tick marks.
- Matched the frame, controls, guide and Star Chase to the landing page. Adjusted the fitted plot margins and moved the narrow-screen warning above the plot controls. Refreshed the screenshots and demo from Chrome.
- Verified the transition, reduced motion, touch dragging, keyboard controls, elbow selection, zoom, tracing, Paper Plane and independent audio controls. Completed all 25 targets with exactly 25 chime starts. All 18 Node tests passed. No changes to the kinematics solver.

The phone checks used an emulated viewport and touch events. Hardware speaker volume and playback on a physical phone were not tested. The GitHub Actions workflow was updated locally only.
