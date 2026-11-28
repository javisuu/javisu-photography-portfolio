// Physics of the albums carousel: the pure functions and "feel" constants
// of its momentum model, shared by the desktop carousel
// (src/motion/AlbumsCarousel.tsx) and the mobile vertical strip
// (src/motion/TiraAlbumesMovil.tsx, spec 024). Moved here verbatim from
// AlbumsCarousel.tsx (spec 024, T1) — no value or logic changed; spec 024
// CA2 measures the desktop rest geometry unchanged. Velocities are in px per
// reference frame at desktop scale; the strip scales them by its own step.
// The comments below were written for the desktop carousel and still
// describe it.

// Velocity is in px per REFERENCE frame (1/60 s), and friction/integration
// are scaled by how many reference frames actually elapsed (spec 011): at
// 60 Hz the numbers are exactly the per-frame ones these constants were
// tuned with, and at 30 or 120 Hz the same gesture covers the same distance
// in the same time instead of running at half or double speed.
export const REFERENCE_FRAME_MS = 1000 / 60;
export const FRICTION = 0.92; // velocity decay per reference frame
// Rest position (spec 012, amendment 1, like cynx.io): the open slide rests
// CENTRED on the viewport, whatever its width and whichever way the strip
// came. The strip may drift up to half a step either side of that before
// the next album takes over (step 3) — the flexible edge, the same in both
// directions. Nothing pulls the strip back after a slow scroll; only a fast
// one snaps (see SNAP_SETTLE_PX).
// Openness moves on a critically damped spring (spec 011),
// not an exponential ease: an exponential starts at full speed — the fold
// opened with a 58 px leap in its first frame — while a spring starts from
// rest, and a target that changes mid-way (a reversal) keeps the current
// velocity instead of snapping. At 18.6 rad/s a full 0 -> 1 lands within
// 0.5 px of the widest cover in ~500 ms, close to the old "~450ms". The
// grain panel follows openness, so width and panel resolve together.
export const SPRING_OMEGA = 18.6; // rad/s
// The trail (spec 011, amendment 1, from Javi's frames of cynx.io): while
// the strip moves, the slides it has just passed don't fold all the way —
// they stay part-open behind the active one, wider the faster the strip
// and the closer to it, and fold back to S as it slows. The opening slide
// then makes room by narrowing a trail that is already moving, instead of
// shoving fully folded slivers aside. Only the side already passed (the
// non-anchored side, see computeFrame); the side ahead never changes. Each
// trailing slide k (1 = right behind the active one) targets an extra
// width of TRAIL_MAX_PX * speed * TRAIL_DECAY^(k-1), speed being
// (|velocity| - SLOW_SPEED) / (TRAIL_FULL_SPEED - SLOW_SPEED) clamped to
// 0..1: no trail below SLOW_SPEED (spec 012, E6), so a gentle scroll
// doesn't deform the slivers. At rest speed is 0 and every slide folds to
// S, so the rest layout is unchanged.
export const TRAIL_MAX_PX = 180;
export const TRAIL_DECAY = 0.6;
export const TRAIL_FULL_SPEED = 30; // px per reference frame
// How far the active slide opens fades with speed (spec 012, amendment 1):
// fully below SLOW_SPEED, FAST_OPENNESS at FAST_OPENNESS_SPEED or more,
// linear between — no threshold, so nothing pops open. With commits in
// quick succession each spring heads for its target and the next commit
// turns it back: the fold-and-unfold "battle", plus the trail. In px per
// reference frame, like velocity, so it holds at any frame rate.
export const FAST_OPENNESS = 0.2;
export const FAST_OPENNESS_SPEED = 30;
// A fast scroll (above OPEN_SPEED) arms the snap, which fires once the
// strip drops below SLOW_SPEED (see SNAP_SETTLE_PX). The gap keeps a
// trackpad hovering around 20 from re-arming it every few frames.
export const OPEN_SPEED = 20;
export const SLOW_SPEED = OPEN_SPEED * 0.8;
// Snap after a fast scroll (spec 012, decision 10): when a fast strip drops
// below SLOW_SPEED, offsetPx leaves friction and springs (SPRING_OMEGA) to
// the album nearest to where friction would have stopped it — the active
// one or the next in the direction of travel, never the previous one —
// starting from the strip's current velocity, and lands exactly on 0, the
// open slide centred. Nearest to where it is now would always be the
// active one (a commit fires at half a step), dragging a strip still
// moving at SLOW_SPEED back against ~184 px of momentum. Without a fast
// scroll there's no snap: the strip stays wherever it's left. An arrow key
// snaps to the album next to the current target, so it lands exactly.
export const SNAP_SETTLE_PX = 0.01;
// A trackpad keeps sending smaller and smaller wheel events in the same
// direction after the gesture (its momentum tail), and they must not pull
// the strip off its line. So while snapping, input feeds a "free" velocity
// instead — what the strip would do without the snap, seeded with its
// velocity when the snap began. A tail only slows its decay; a new gesture
// (or a key) makes it rise. Rising more than SNAP_RESUME_PX above its
// lowest point, input against travelDir, or a drag ends the snap. Once
// landed, the snap holds until the free velocity drops below
// SNAP_RELEASE_PX, the tail spent.
export const SNAP_RESUME_PX = 2; // px per reference frame
export const SNAP_RELEASE_PX = 0.5; // px per reference frame
export const MAX_DT_MS = 100; // clamp a single frame's elapsed time (e.g. after a backgrounded tab) so physics never jumps
// How far one physics step of `frames` reference frames moves, per px/frame
// of (already decayed) velocity. Plain `frames` (Euler) makes a flick's total
// travel depend on the frame rate — measured 8–18 px off at 30 and 120 fps
// on a single arrow key (spec 011, T3). This factor makes the series sum to
// exactly what one-frame steps give, v*F/(1-F), whatever the step length,
// and is exactly 1 at 60 Hz.
export function stepDistanceFactor(frames: number) {
  if (frames <= 0) return 0;
  return (FRICTION ** (1 - frames) * (1 - FRICTION ** frames)) / (1 - FRICTION);
}

// Exact step of a critically damped spring toward `target` over `dtMs`,
// so it's the same curve at any frame rate. Returns [position, velocity],
// velocity in units per second.
export function springStep(position: number, velocity: number, target: number, dtMs: number): [number, number] {
  const t = dtMs / 1000;
  const error = position - target;
  const decay = Math.exp(-SPRING_OMEGA * t);
  const c = velocity + SPRING_OMEGA * error;
  return [target + (error + c * t) * decay, (velocity - SPRING_OMEGA * c * t) * decay];
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export function mod(n: number, m: number) {
  return ((n % m) + m) % m;
}
