---
title: "Vibration test benches"
summary: "Two low-cost vibration benches for screening flight electronics and assemblies before launch. The assembly bench has been characterized from 15 to 61 Hz; circuit card testing is next."
category: "Test equipment"
context: "Vanderbilt Aerospace Design Laboratory"
year: "2026"
role: "Design, build, and test"
tools: "SOLIDWORKS, LabVIEW, MATLAB, Dytran VibraScout"
status: "Assembly bench characterized; PCB testing next"
featured: true
order: 1
tile: wide
image: /assets/img/vadl/vibration-bench-wide.jpg
image_position: "center 40%"
image_alt: "Assembly vibration bench: white 3D-printed housing with an MDF top plate and a flight controller board mounted on top"
teaser: /assets/img/vadl/vibration-bench-square.jpg
facts:
  - label: "Assembly bench"
    value: "15–61 Hz"
  - label: "Highest acceleration"
    value: "About 14 g"
  - label: "Component bench"
    value: "0–4 kHz"
  - label: "Data acquisition"
    value: "LabVIEW, 4 kHz per axis"
---

## Problem

Avionics and payload electronics experience sustained vibration during powered flight. Loose connectors and cracked solder joints are common failure points. A commercial shaker table capable of reproducing flight conditions exceeds the team's budget and lab space.

The benches are meant to answer one question before a board flies: do its solder joints, connectors, and mounts hold up under vibration?

## Design

Two benches split the frequency range, both built from off-the-shelf parts:

- **Assembly bench:** a rotating-unbalance shaker for assemblies up to 1.5 lb.
- **Component bench:** 0–4 kHz, for individual circuit cards, connections, and small parts.

On the assembly bench, a 12 V DC motor hangs from the underside of the top plate in a 3D-printed clamp on four bolted standoffs, and spins two eccentric masses (0.227 kg each, 13.7 mm off the shaft). Each revolution produces a rotating force that grows with the square of speed, about 927 N at 61.5 Hz. An adjustable 3.4–12.6 V supply sets motor speed, which sets both the frequency and the force.

The top plate is MDF with a grid of mounting holes, so boards and assemblies can be bolted down on standoffs or printed legs. The plate sits on a 3D-printed housing, and the whole bench stands on wetted silicone suction feet.

<div class="fig-row">
  <figure>
    <img src="{{ '/assets/img/vadl/vibration-bench-motor.jpg' | relative_url }}" alt="Underside of the top plate with the motor clamp hanging on four bolted standoffs" loading="lazy">
    <figcaption>Underside of the top plate: the motor and its eccentric masses hang on four bolted standoffs.</figcaption>
  </figure>
  <figure>
    <img src="{{ '/assets/img/vadl/vibration-bench-pcb.jpg' | relative_url }}" alt="VADL flight controller board bolted to the MDF top plate" loading="lazy">
    <figcaption>A VADL flight controller board mounted on the top plate for testing.</figcaption>
  </figure>
</div>

<figure class="media-frame">
  <video autoplay loop muted playsinline preload="metadata" aria-label="Assembly bench running with a flight controller board mounted">
    <source src="{{ '/assets/img/vadl/vibration-bench-running.mp4' | relative_url }}" type="video/mp4">
  </video>
</figure>
<p class="media-caption">Assembly bench running with the flight controller mounted.</p>

## Instrumentation

Response is measured with the lab's Dytran 7586A2 VibraScout accelerometer, a triaxial USB sensor with a ±14 g range. A LabVIEW VI samples each axis at 4 kHz and processes the signal in 0.2 s windows: it removes the mean, applies a Hann window, and finds the dominant frequency with an FFT. It then reports acceleration and displacement for each axis in real time and logs every window to CSV. MATLAB scripts plot the logged runs.

## Mounting and settling

Early runs rattled, and the motor speed jumped past the 25–34 Hz range instead of rising smoothly. Two changes fixed this: bolting the motor through all four mounting holes instead of two, and letting the box sit until the suction feet sealed to the table before testing. After that, 54 of 55 holds below 56 Hz were steady. The exception was one hold near 53 Hz, where the vertical axis rattled.

## Characterization

The supply voltage was stepped from 3.4 to 12.6 V and held at each step. Speed and displacement were logged in LabVIEW, and acceleration was recorded with the Dytran software at 4 kHz across 10 recordings. Only steady holds are included.

Acceleration is the highest reading in each 0.2 s of data, typical of the hold. It includes faster vibration riding on top of the motion at motor speed, which on its own reaches about 7.4 g in Y.

| Supply (V) | Speed (Hz) | X highest (g) | Y highest (g) | Z highest (g) | Y displacement (mm) | Z displacement (mm) |
|---:|---:|---:|---:|---:|---:|---:|
| 3.42 | 14.8 | 0.8 | 1.0 | 1.5 | 0.62 | 1.38 |
| 5.03 | 24.4 | 1.0 | 1.5 | 3.1 | 0.40 | 0.83 |
| 7.01 | 36.0 | 2.0 | 3.7 | 6.1 | 0.44 | 0.54 |
| 8.68 | 44.3 | 3.5 | 5.3 | 7.7 | 0.44 | 0.42 |
| 10.00 | 50.9 | 5.1 | 7.9 | 9.7 | 0.46 | 0.33 |
| 11.40 | 56.9 | 5.4 | 11.6 | 12.4 | 0.48 | 0.26 |
| 12.60 | 61.5 | 4.8 | 13.8 | 11.2 | 0.49 | 0.23 |

<figure class="fig-white">
  <img src="{{ '/assets/img/vadl/vibration-bench-response.png' | relative_url }}" alt="Two plots: motor speed rising with supply voltage from 15 to 61 Hz, and highest X, Y and Z acceleration against supply voltage, with Y reaching about 14 g" loading="lazy">
  <figcaption>(a) Motor speed against supply voltage, fitted curve. (b) Highest acceleration against supply voltage. The dashed line is the sensor's rated range.</figcaption>
</figure>

- **Voltage sets frequency.** The fitted curve matches every measured speed within 0.3 Hz.
- **Acceleration rises quickly at the top.** Going from 10.0 to 12.6 V raises the highest Y reading from 7.9 to 13.8 g.
- **Y displacement stays nearly constant.** Above 5 V it stays between 0.40 and 0.49 mm, as expected for a rotating-mass shaker. Z displacement falls from 1.38 to 0.23 mm over the full range.
- **12.6 V is at the limit.** The highest Y reading varies from 12.3 to 15.2 g between holds, past the sensor's ±14 g rating, and Z rattles in some holds. Tests that need a repeatable level stay at or below 11.4 V.
- **There is room to improve.** The motion at motor speed is about 13% of a simple free-body prediction. Possible causes, not yet checked, are the phasing of the two masses, energy lost into the table, and sensor placement.

## Status

- Design Concept Review: complete
- Hardware: assembled
- Assembly bench: characterized, December 2026
- Next: first powered circuit card tests, then a check of mass phasing and sensor placement
