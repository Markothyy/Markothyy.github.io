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
  - label: "Sustained level"
    value: "Up to 7 g (13 g peak)"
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

On the assembly bench, a 12 V DC motor hangs from the underside of the top plate in a 3D-printed clamp on four bolted standoffs, and spins two eccentric masses (0.227 kg each, 13.7 mm off the shaft). Each revolution produces a rotating force that grows with the square of speed, about 920 N at 61 Hz. An adjustable 3.4–12.6 V supply sets motor speed, which sets both the frequency and the force.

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

Early runs rattled, and the motor speed jumped past the 25–34 Hz range instead of rising smoothly. Two changes fixed this: bolting the motor through all four mounting holes instead of two, and letting the box sit until the suction feet sealed to the table before testing. After that, every speed below 56 Hz could be held steadily (41 of 41 holds).

## Characterization

The supply voltage was stepped from 3.4 to 12.6 V and each step was held while the accelerometer recorded. Only steady holds within the sensor's range were kept. The sustained level is a sine fitted at the shaft speed; the peak is the largest single swing, which includes harmonics and small knocks.

| Supply (V) | Speed (Hz) | Y sustained (g) | Y peak (g) | Z sustained (g) | Y amplitude (mm) |
|---:|---:|---:|---:|---:|---:|
| 3.42 | 14.8 | 0.54 | 1.0 | 1.05 | 0.62 |
| 5.03 | 25.0 | 1.07 | 1.6 | 1.98 | 0.43 |
| 7.01 | 36.2 | 2.31 | 3.7 | 2.86 | 0.44 |
| 10.00 | 51.1 | 4.84 | 7.9 | 3.50 | 0.46 |
| 11.10 | 55.2 | 5.82 | 11.2 | 3.40 | 0.47 |
| 12.60 | 61.4 | 7.39 | 13.2 | 3.48 | 0.49 |

<figure class="fig-white">
  <img src="{{ '/assets/img/vadl/vibration-bench-response.png' | relative_url }}" alt="Two plots: motor speed rising with supply voltage, and Y and Z acceleration rising with supply voltage up to 7.4 g sustained and 13 g peak" loading="lazy">
  <figcaption>(a) Motor speed against supply voltage, with a fitted curve within 0.26 Hz of every measured point. (b) Y and Z acceleration against supply voltage. Open markers use voltages read from the curve.</figcaption>
</figure>

- **Y is the working axis.** Its amplitude stays near 0.45 mm from 25 to 61 Hz, so its acceleration grows with the square of frequency.
- **Z levels off** near 3.4 g above about 45 Hz. X stays below 0.4 g.
- **12.6 V is less repeatable.** Y repeats at 7.0–7.5 g, but Z rattles in about half of the holds, so tests that need a repeatable level stay at or below 11.1 V.
- **There is room to improve.** Measured Y at 61 Hz is about 13% of a simple free-body prediction. Possible causes, not yet checked, are the phasing of the two masses, energy lost into the table, and sensor placement.

## Status

- Design Concept Review: complete
- Hardware: assembled
- Assembly bench: characterized, December 2026
- Next: first powered circuit card tests, then a check of mass phasing and sensor placement
