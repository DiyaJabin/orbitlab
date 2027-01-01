# Planar arm kinematics

[Back to the simulator guide](../README.md) · [Solver](../kinematics.js) · [Numerical tests](../tests/kinematics.test.js)

The arm has two rigid links and two revolute joints. Both axes of rotation point out of the page. The shoulder is fixed at the origin, positive $x$ points right, and positive $y$ points up. Positive rotations are counterclockwise.

| Symbol | Meaning | JavaScript |
| --- | --- | --- |
| $L_1,L_2$ | Link lengths in metres | `l1`, `l2` |
| $\theta_1$ | Shoulder angle from the positive x-axis | `a` |
| $\theta_2$ | Elbow angle from the first link's forward extension | `b` |
| $J$ | Elbow position | `jx`, `jy` |
| $P$ | Actual tip position | `x`, `y` |
| $T$ | Requested tip position | `target` |

The controls and solver interface use degrees. Trigonometric functions operate in radians, so each input angle is multiplied by $\pi/180$. The drawing reverses the vertical direction only when converting metres into screen pixels.

## 1. From joint angles to position

A link of length $L$ at an absolute angle $\alpha$ has horizontal and vertical components $L\cos\alpha$ and $L\sin\alpha$. The first link ends at

$$
J = (L_1\cos\theta_1,\ L_1\sin\theta_1).
$$

The elbow rotates with the shoulder. Its absolute direction is therefore $\theta_1+\theta_2$. Add the second link's components to $J$ to obtain the tip.

$$
\begin{aligned}
x &= L_1\cos\theta_1 + L_2\cos(\theta_1+\theta_2) \\
y &= L_1\sin\theta_1 + L_2\sin(\theta_1+\theta_2)
\end{aligned}
$$

**Quick check.** With 3 m and 2 m links, set the shoulder to $90^\circ$ and the elbow to $-90^\circ$. The first link points up and the second points right, giving $P=(2,3)$ m.

## 2. Why the workspace is a ring

Square the two components and add. The identity $\cos u\cos v+\sin u\sin v=\cos(u-v)$ simplifies the cross term.

$$
\begin{aligned}
r^2 &= x^2+y^2 \\
    &= L_1^2+L_2^2+2L_1L_2\cos\theta_2
\end{aligned}
$$

As the elbow moves from straight to folded, $\cos\theta_2$ decreases from $1$ to $-1$. The radius spans the interval

$$
r_{\min} = \lvert L_1-L_2\rvert \le r \le L_1+L_2 = r_{\max}.
$$

The shoulder can rotate each radius through a full circle. The resulting workspace is a closed annulus. When the links have equal length, the inner radius is zero and the workspace becomes a disk.

## 3. From a target to two poses

Write $T=(u,v)$, $\rho=\sqrt{u^2+v^2}$ and $\phi=\operatorname{atan2}(v,u)$. For a nonzero target, first select the nearest reachable radius.

$$
d=\min(r_{\max},\max(r_{\min},\rho)), \qquad
P=\frac{d}{\rho}T
$$

This is the nearest point because, at any fixed radius, matching the target direction minimizes the distance to the target. For a reachable point, $d=\rho$ and the tip lands on the request.

### Elbow

Rearrange the radius equation to get the cosine of the relative elbow angle.

$$
c=\frac{d^2-L_1^2-L_2^2}{2L_1L_2},\qquad
\theta_2=s\arccos(c)
$$

For a target strictly between the two boundaries there are two choices of sign. “Up” and “down” refer to the directed line from the shoulder to the tip, so the names stay consistent when the target crosses the vertical axis.

| Selection | Sign $s$ | Elbow relative to the directed line |
| --- | --- | --- |
| Elbow up | $-1$ | Left |
| Elbow down | $+1$ | Right |

### Shoulder

Imagine the shoulder at zero. The tip in this local frame is the vector $(L_1+L_2\cos\theta_2,\ L_2\sin\theta_2)$. Its direction is the offset $\beta$. Rotate that vector to face the target.

$$
\begin{aligned}
\beta &= \operatorname{atan2}(L_2\sin\theta_2,\ L_1+L_2\cos\theta_2) \\
\theta_1 &= \phi-\beta
\end{aligned}
$$

Using the two-argument arctangent keeps the correct quadrant, including when the longer second link folds back past the base. The displayed shoulder angle is wrapped into $[-180^\circ,180^\circ]$.

## 4. Worked example

For $L_1=3$ m, $L_2=2$ m and $T=(3,2)$ m, the target lies between 1 m and 5 m. Its squared radius is 13, so

$$
c=\frac{13-9-4}{12}=0,\qquad \phi=\operatorname{atan2}(2,3)\approx 33.6901^\circ.
$$

The elbow angles are $\pm90^\circ$. The two offsets are $\pm33.6901^\circ$, giving these solutions.

| Pose | Shoulder | Elbow | Joint $J$ in metres | Tip $P$ in metres |
| --- | ---: | ---: | --- | --- |
| Up | 67.3801° | −90° | $(15/13,36/13)$ | $(3,2)$ |
| Down | 0° | 90° | $(3,0)$ | $(3,2)$ |

For the up pose, the second link contributes $(24/13,-10/13)$ m. Adding it to the elbow position gives $(39/13,26/13)=(3,2)$ m. The down pose reaches the same point with a horizontal first link and a vertical second link.

## 5. Boundary cases and numerical stability

- **Straight or fully folded.** At a nonzero boundary point the elbow branches describe the same geometry. At full fold, $180^\circ$ and $-180^\circ$ are equivalent.
- **Zero target.** Direction is undefined. The solver keeps the current shoulder angle and folds the elbow. Equal links reach the origin. With unequal lengths every point on the inner circle is equally close.
- **Outside the ring.** For the 3 m and 2 m arm, $(6,0)$ projects to $(5,0)$, and $(0.4,0)$ projects to $(1,0)$. The amber marker stays at the requested location.
- **Floating point.** A radial error of at most $10^{-9}$ m is tolerated for the status indicator. The solver still clamps the radius. Distances within $10^{-12}$ m of a boundary use the limiting angle.

### Why the implementation uses a half-angle

For nearly folded equal links, subtracting the squared link lengths from a tiny $d^2$ can erase that small term. The computed cosine then rounds to $-1$. Using $1-\cos b=2\sin^2(b/2)$ and $1+\cos b=2\cos^2(b/2)$ gives an equivalent solution that avoids this cancellation.

$$
\theta_2 = 2s\operatorname{atan2}\left(
\sqrt{(r_{\max}-d)(r_{\max}+d)},
\sqrt{(d-r_{\min})(d+r_{\min})}
\right)
$$

For equal links pointing to a nonzero target, symmetry gives $\beta=\theta_2/2$. A regression test uses two 5 m links and a target only $5\times10^{-8}$ m from the base to check that the position survives the round trip.
