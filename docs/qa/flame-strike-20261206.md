# Flame strike: ported from the ignition reference (6 Dec)

Owner, 5 Dec: Take a light is "too dim", no "lighting" moment. The owner delegated the call ("do the rest", relayed by Courtney in msg_6d0e71cc02f3); Courtney's
brief, 6 Dec: strike harder and warmer, a clear ignition beat, a brighter and warmer core at the strike, then settle to
the current glow; port the curve from source, not by feel.

## Source

- blink.capital has no ignition to port: its footer light is `<video autoplay loop muted playsinline>` with
  `/videos/3000.mp4` (`.contacts__background`: top 60%, height 180%, over `linear-gradient(180deg,#000 75%,transparent)`).
  Its CSS (`index.cTofM0tm.css`, `entry.RsSda9MC.css`) and JS (`tToSm3dq.js`) have no entrance or ignition timing.
  The video's pixels were not measured (Courtney: "Go with ignition-sequence.mov. No Blink download.").
- Ported from the flame's own ignition reference, `docs/design/flame-envelope/ignition-sequence.mov`
  (484x860, 30 fps, 5.87 s; the 25 Oct footer-ignition work cites it for ignition and motion).

## Method

Frames scaled to 121x215 RGB. Core = mean of the brightest 1% of pixels by Rec.709 luma; lit area = share of pixels
with luma > 20; settled = the mean from 3.5 s to the end (core luma 171.7, area 0.082, core r/b 0.54). Each key
averages its frame and one either side. Warmth = (core r/b - settled r/b) / (strike r/b 1.06 - settled r/b), clamped
0-1. Reference time t maps to ignition progress p = (t - 0.17) / 3.28 (first light 0.17 s, settled 3.45 s), so the
reference's 3.28 s runs in our existing 2.7 s ignition (black hold 0.3 s unchanged).

| t (s) | p | core / settled | area / settled | warmth | core colour |
|---:|---:|---:|---:|---:|---|
| 0.17 | 0.000 | 0.29 | 0.06 | 0.14 | 0.16,0.19,0.27 |
| 0.30 | 0.040 | 0.98 | 0.30 | 0.64 | 0.63,0.66,0.72 |
| 0.37 | 0.061 | 1.43 | 0.69 | 1.00 | 0.98,0.96,0.92 |
| 0.40 | 0.070 | 1.46 | 0.83 | 0.97 | 1.00,0.99,0.95 |
| 0.60 | 0.131 | 1.37 | 1.08 | 1.00 | 0.95,0.93,0.78 |
| 0.90 | 0.223 | 1.35 | 1.97 | 1.00 | 0.94,0.92,0.67 |
| 1.10 | 0.284 | 1.29 | 1.98 | 0.95 | 0.87,0.87,0.84 |
| 1.40 | 0.375 | 1.39 | 2.06 | 1.00 | 0.97,0.94,0.78 |
| 1.60 | 0.436 | 1.30 | 1.70 | 1.00 | 0.90,0.89,0.68 |
| 1.80 | 0.497 | 1.14 | 1.26 | 0.26 | 0.60,0.80,0.89 |
| 2.10 | 0.588 | 1.02 | 0.74 | 0.10 | 0.50,0.72,0.85 |
| 2.40 | 0.680 | 1.41 | 1.30 | 1.00 | 0.98,0.96,0.77 |
| 2.60 | 0.741 | 1.33 | 1.57 | 1.00 | 0.97,0.91,0.54 |
| 2.90 | 0.832 | 1.04 | 1.57 | 0.45 | 0.59,0.73,0.76 |
| 3.20 | 0.924 | 1.19 | 1.30 | 0.94 | 0.75,0.82,0.73 |
| 3.45 | 1.000 | 0.96 | 0.99 | 0.00 | 0.42,0.69,0.85 |

What it shows: a dim blue pilot (0.17-0.30 s), warm white within two frames (0.30 -> 0.37 s, core 0.98 -> 1.43,
area 0.30 -> 0.69), a warm hold to 1.6 s, a cool dip (1.8-2.2 s), a warm, amber second flare (2.4-2.6 s), a small warm
flicker (3.2 s), then the resting blue (3.45 s).

## Body band (90-99 % brightness)

The core (top 1 %) clips to white from the strike on, so it overstates warmth on the body. The 90-99 % band keeps
its hue: same method, settled band r/b 0.46, strike band r/b 1.12.

| t (s) | p | band warmth | band colour (max 1) |
|---:|---:|---:|---|
| 0.17 | 0.000 | 0.00 | .22,.30,1 |
| 0.30 | 0.040 | 0.47 | .77,.77,1 |
| 0.37 | 0.061 | 1.00 | 1,.93,.89 |
| 0.40 | 0.070 | 1.00 | 1,.94,.87 |
| 0.60 | 0.131 | 0.63 | .88,.95,1 |
| 0.90 | 0.223 | 0.41 | .73,.84,1 |
| 1.10 | 0.284 | 0.35 | .69,.78,1 |
| 1.40 | 0.375 | 0.89 | 1,.97,.95 |
| 1.60 | 0.436 | 0.98 | 1,.96,.90 |
| 1.80 | 0.497 | 0.61 | .87,.91,1 |
| 2.10 | 0.588 | 0.07 | .51,.70,1 |
| 2.40 | 0.680 | 0.88 | 1,.99,.96 |
| 2.60 | 0.741 | 0.98 | 1,.97,.90 |
| 2.90 | 0.832 | 0.85 | 1,.96,.98 |
| 3.20 | 0.924 | 0.44 | .76,.86,1 |
| 3.45 | 1.000 | 0.19 | .59,.75,1 |

So at the strike the whole flame goes warm white; through the hold the core stays warm while the body turns bluish.

## As ported (`FLAME_APPEARANCE.ignitionCatch`, `ignitionLight`)

- Keys above, linear between them, sampled per frame on the CPU.
- `gain` = core below 1 (the pilot dims in proportion), else `1 + 3.5 x (core - 1)`, multiplied onto the resting
  breathing glow. **Not measured: 3.5.** The reference core clips at 254 from the strike on, so its 1.46 is a floor;
  3.5 puts the strike at x2.6, above #40's x2.2 peak.
- `body` is the reference's area until it first reaches its settled size (p .131), then held at 1 (later keys are 1
  by that rule, not measured). It drives the field's height on the entry clock (see "Height port"); the pilot's alpha
  only fades in over p 0-.040 (`pilotFade`, not measured), replacing the ramp `smoothstep(0, .18)`.
- Warmth mixes each pixel toward the measured colour, luminance kept, after the hue blend. Pixels whose luminance
  *before the strike's gain* is above .9 take the core's colour and warmth, below .5 the band's, smoothly between
  (**not measured: .5-.9**; ranked before the gain so the gain does not push the body into the core's tier). Replaces
  #40's blue-white flash (`vec3(.63,.78,.91)` at 30 %).
- The catch sweep (right to left) reaches across by p .131, where the reference reaches its settled area: its reach
  is .076 plus the existing .055 feather (`catchSweep`; was .30, agent-set 25 Oct, no owner decision on its timing
  found in the owner rules, the QA docs or the code).
- The last key is rest (core 1, area 1, no warmth; the reference reads 0.96 / 0.99 and band warmth 0.19) so the ignition hands over to the
  resting glow without a step. Rest itself is unchanged: gain 1 over the breathing 1.35-2.3, no tint.
- The strike belongs to the one-time entry. Once scroll scrubbing takes over (after a reverse), its light eases to rest
  at the scrub's own response (`IGNITION_TIMING.scrubResponse`, 14, frame delta capped at .1), so a parked or
  reversing scroll and the 0.18 scrub floor show the resting glow, not a held strike. The retained first-light frame is
  off screen when it is set, so it rests at once and re-entry opens on the resting glow.

On our clock (gain; the sweep now also completes by about 0.65 s): pilot 0.30-0.41 s, strike 0.41 -> 0.47 s (x1.0 -> x2.5, blue -> warm white), warm hold to ~1.3 s,
dip ~1.8 s, flare ~2.2 s, settled 3.0 s.

## Live walk (local build, 6 Dec)

Built and served locally (`next start`, guarded) against the local `shelly_live` DB, with the home-entry warp window
opened by a one-off Local API call (Courtney's go). Walked in Playwright's Chromium (own profile) at 390x844 (DPR 3,
touch), 390x844 (DPR 2) and 1440x900 (DPR 2), recording video; frames are in `.tmp/flame-strike-3/` (git-ignored).

- The footer flame waits for the "Take a light" line to type out (60 % of it in view once). A jump straight to the
  page bottom skips it at 390, so the walk centres the line first, as a real scroll does.
- 1440 and 390: black hold, then a white flash sweeps in from the right along the base in about 0.25 s, the body
  cools blue through the hold (band warmth ~.4), turns white-grey again on the second flare, and settles to the resting
  blue. Emission gain (dataset): x1.1 -> x5.6 at the strike, x2.4-2.7 in the dip, x5.1 at the flare, x2.1 then
  breathing at rest.
- First pass: the strike read as a strip low along the base, because the field's height sat at its .14 floor until
  the rise. Courtney (msg_4850e3d0edd7): port the measured ~70 % size at the strike into the rise.

- The warmth reads white-hot, not amber: faithful to the reference, whose strike core is 254/251/240.

## Height port (follow-up)

Decision (Courtney, msg_4850e3d0edd7: "the measured ~70% size at the strike, ported into the rise"): on the entry
clock the field's height follows the keys' `body` (the reference's measured area: .30 at p .040, .69 at the strike,
.83 at p .070, settled at p .131) above the rise's .14 floor (`heightFloor`). This replaces the 25 Oct rise
`mix(.14, 1, smoothstep(.18, .95, p))` on entry: full height from p .131 instead of rising until p .95.
**Assumption, not measured:** the reference's area maps to height, because the catch sweep already owns width (so the
area is counted once, not in width, alpha and height). The reference's overshoot (up to 2x) and dip are not ported.
Once scroll scrubbing takes over, the height eases toward the 25 Oct rise at the scrub's destination (pilot floor plus
the footer's exposure) at the scrub's response, so it moves one way only (no shrink and regrow); scrolling still
grows the flame with exposure. The retained exit frame takes the 25 Oct rise at once, off screen.

Walk (same harness, 390 DPR 3 touch, 390 DPR 2, 1440): the flame now comes up tall and white-grey within about two
frames at the strike, holds, cools blue, flares white again, settles blue. Frames: `.tmp/flame-height/`.

## Script

The band table uses the same frames, with the 90-99 % luma band in place of the top 1 % (no 254+ exclusion).



```python
"""Ignition keys for the footer flame's strike, measured from docs/design/flame-envelope/ignition-sequence.mov.
Frames scaled to 121x215 RGB; core = mean of the brightest 1% of pixels by Rec.709 luma; lit area = share of pixels
with luma > 20. Settled = mean over 3.5 s to the end. Each key averages its frame and the two either side.
Reference time t maps to our ignition progress p = (t - 0.17) / 3.28 (first light at 0.17 s, settled at 3.45 s)."""
import subprocess, sys
src = sys.argv[1]
w, h = 121, 215; n = w*h*3
raw = subprocess.run(["ffmpeg","-v","error","-i",src,"-vf",f"scale={w}:{h},format=rgb24","-f","rawvideo","-"],capture_output=True,check=True).stdout
def frame(i):
    f = raw[i*n:(i+1)*n]; px = [(f[j],f[j+1],f[j+2]) for j in range(0,n,3)]
    lum = [.2126*r+.7152*g+.0722*b for r,g,b in px]
    top = sorted(range(len(px)), key=lambda k: lum[k], reverse=True)[:len(px)//100]
    core = [sum(px[k][c] for k in top)/len(top) for c in range(3)]
    return sum(lum[k] for k in top)/len(top), core, sum(1 for v in lum if v > 20)/len(px)
frames = [frame(i) for i in range(len(raw)//n)]
settled = [f for i, f in enumerate(frames) if i/30 >= 3.5]
coreBase = sum(f[0] for f in settled)/len(settled); areaBase = sum(f[2] for f in settled)/len(settled)
rbBase = sum(f[1][0]/f[1][2] for f in settled)/len(settled)
def at(t):
    i = round(t*30); win = frames[max(0,i-1):i+2]
    core = sum(f[0] for f in win)/len(win); rgb = [sum(f[1][c] for f in win)/len(win) for c in range(3)]
    area = sum(f[2] for f in win)/len(win)
    return core/coreBase, rgb, area/areaBase
strike = at(0.37)[1]; rbStrike = strike[0]/strike[2]
print(f"settled core luma {coreBase:.1f}, area {areaBase:.3f}, core r/b {rbBase:.2f}; strike core r/b {rbStrike:.2f}")
print("t_ref\tp\tcore\tarea\twarmth\ttint")
for t in [.17,.30,.37,.40,.60,.90,1.10,1.40,1.60,1.80,2.10,2.40,2.60,2.90,3.20,3.45]:
    core, rgb, area = at(t); rb = rgb[0]/max(rgb[2],1)
    warmth = min(1, max(0, (rb - rbBase)/(rbStrike - rbBase)))
    print(f"{t:.2f}\t{(t-.17)/3.28:.3f}\t{core:.2f}\t{area:.2f}\t{warmth:.2f}\t{rgb[0]/255:.2f},{rgb[1]/255:.2f},{rgb[2]/255:.2f}")
```
