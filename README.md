# Inside the QPU: 3D Quantum Hardware Atlas

[![Live](https://img.shields.io/badge/Live-qpu.moefqy.com-38bdf8.svg)](https://qpu.moefqy.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## Introduction

A free, open-source 3D quantum hardware atlas built with pure HTML, CSS, and JavaScript (ES modules + Three.js + KaTeX). Explore the physical anatomy, real-time governing physics, and engineering trade-offs of all 6 major quantum processing unit (QPU) architectures directly in your browser at [qpu.moefqy.com](https://qpu.moefqy.com).

## Features

- **6 QPU Hardware Architectures**: Explore **Superconducting**, **Trapped Ions**, **Neutral Atoms**, **Photonic**, **Silicon Spin**, and **Topological** processors in interactive 3D.
- **Interactive Hardware Anatomy (72 Parts)**: Click any 3D component or numbered anatomy pin (`1–12` per architecture) to focus the camera and inspect its physical appearance and physics role.
- **Real-Time Physics Solvers & KaTeX Telemetry**: Adjust live hardware parameters (drive detuning, ion chain size, Rydberg spacing, HOM delay, exchange barrier voltage, axial vector field, and more) backed by browser-side RK4, Hessian, optical, and 60-site BdG solvers with inline KaTeX Hamiltonians and telemetry.
- **Side-by-Side Comparison Matrix**: Compare all 6 architectures across operating mechanisms, advantages, challenges, hardware-tailored QECC strategies, and notable players in one modal.
- **Responsive Desktop & Mobile UI**: Unified precision keycap interface with a collapsible mobile header switcher, slide-up bottom inspector sheet, and landscape drawer support.
- **Dark Lab & Light Studio Themes**: Instant theme switching persisted in `localStorage` with synchronized 3D lighting, materials, and contrast.
- **Stateless Deep Linking**: Share or bookmark any QPU architecture directly via URL query parameters (`?type=...`).
- **Zero Build Step**: Pure static files using native browser ES import maps and modular semantic CSS with no bundler or build tooling required.

## How to use?

### Local Development

Serve with any static file server:

```bash
# Using npx serve (recommended)
cd inside-the-qpu
npx serve .

# Or Python
python3 -m http.server 8080
```

Then open `http://localhost:3000` (or `8080`).

> **Note:** Do NOT open `index.html` directly via `file://` — ES module imports require an HTTP server environment to load properly.

## Project Structure

Inside the QPU relies on a modular, static-file architecture:

```
inside-the-qpu/
├── assets/
│   ├── css/
│   │   ├── base/         # Design tokens, animations, and theme overrides
│   │   ├── components/   # Buttons, logos, and math styles
│   │   └── layout/       # Header, 3D viewport, sidebar, and modal layouts
│   ├── img/              # Favicons and brand icons
│   └── js/
│       ├── data/         # Architecture specs, controls, and references
│       ├── lab/
│       │   ├── scenes/   # 3D models for all 6 QPU architectures
│       │   ├── materials.js      # Shared 3D materials, textures, and shaders
│       │   └── scene-manager.js  # 3D renderer, camera controls, and interactions
│       ├── physics/      # Real-time quantum physics solvers
│       ├── ui/           # Inspector UI, math renderer, and player logos
│       └── app.js        # Application entry point
├── CNAME                 # Custom domain configuration
├── index.html            # Main HTML file
├── LICENSE               # Project license
├── README.md             # Project documentation
├── robots.txt            # Search engine crawl rules
└── sitemap.xml           # Search engine sitemap
```

## Deep Linking & Keyboard Shortcuts

**URL Query Parameters:**
Switch directly to any hardware architecture via `?type=`:
- Superconducting (default): `/`
- Trapped Ions: `/?type=trapped-ions`
- Neutral Atoms: `/?type=neutral-atoms`
- Photonic: `/?type=photonic`
- Silicon Spin: `/?type=silicon-spin`
- Topological: `/?type=topological`

**Keyboard Shortcuts:**
- `1`–`6`: Switch between the 6 QPU architectures
- `Space`: Fire the active gate pulse / readout sequence
- `L`: Toggle numbered 3D anatomy pins and labels
- `R`: Reset camera angle and part selection
- `C`: Toggle the Compare All modal
- `Esc`: Close open modals, popovers, or mobile drawers

## Disclaimer

Educational visualization only. The 3D QPU layouts are schematic approximations and may not be physically exact. Listed references have not been personally verified by the author or expert-reviewed.

## Contact

For any inquiries or feedback, you can reach me at moefqy@rocketmail.com.
