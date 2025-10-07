---
applyTo: "**/index.html,**/game.js"
description: "Guidelines for building a 2-file FPV endless-runner game with Phaser and Three.js"
---

# 🎮 Project overview  
Generate a minimal but production-quality **FPV endless-runner web game** using exactly **two files**:  
1. `index.html` – main HTML shell, includes Phaser and Three.js via CDN.  
2. `game.js` – all game logic, rendering, and assets defined here.  

The game must run locally by opening `index.html` from a simple server without any build tools.

---

## 🧠 Tech stack & rules
- Use **Phaser 3** (CDN) for the main game loop, input, physics, audio, and camera.  
- Use **Three.js** (CDN) only to procedurally generate textures and effects (e.g. building façades, banners, windows).  
- Do **not** use any additional libraries or bundlers.  
- Do **not** create extra files. Only `index.html` and `game.js` are allowed.  
- Organize code into logical sections (Config, BootScene, PlayScene, InputManager, TextureFactory, ObjectPool, StateMachine).  
- Comment non-trivial logic and use JSDoc for main classes/functions.  
- Use constants for speeds, gravity, spawn rates, etc. No magic numbers.

---

## 🕹️ Gameplay mechanics
- **Automatic forward movement**: The world scrolls upwards (towards the player).  
- **3 lanes**: Player can strafe left or right.  
- **Jump over tall obstacles**.  
- **Crouch under low obstacles**.  
- **Big buildings** appear occasionally with **ladders** on the edges. Player must **climb** them by rapidly alternating Left/Right inputs.  
- After a climb, the player runs briefly on a rooftop and drops back to street level.  
- **Side environment**: Animated buildings with flickering windows, moving silhouettes, rotating fans, banners, etc.  

---

## 🎮 Controls (show always in HUD)
| Action              | Keys                    |
|---------------------|-------------------------|
| Move Left           | A / ← Arrow             |
| Move Right          | D / → Arrow             |
| Forward Burst       | W / ↑ Arrow            |
| Slow Down           | S / ↓ Arrow            |
| Jump                | Space                  |
| Crouch              | Ctrl or C             |
| Pause / Start       | Enter                 |
| Mute Audio          | M                     |
| Climb (at ladder)   | Alternate Left / Right rapidly |

- Display controls in the top-left corner of the screen.  
- Show context-sensitive hints (e.g., “Duck!”, “Jump!”, “Climb now!”).

---

## 🤖 Input & State Machine
- Implement an `InputManager` that merges WASD and Arrow input.  
- Player states: `run`, `jump`, `crouch`, `climb`, `stumble`, `dead`.  
- During `climb` state:
  - Freeze forward scroll.  
  - Show a **climb meter** UI.  
  - Alternating Left/Right increases progress.  
  - Successful climb resumes gameplay.

---

## 📷 Rendering & camera feel
- Use a **first-person camera** feel with:
  - Subtle **head bobbing** and **roll** on strafes.  
  - Slight **FOV breathing** at higher speeds.  
- Spawn world elements ahead of the player and recycle them behind to avoid memory churn.  
- Use Three.js `TextureFactory` to procedurally generate building textures and register them with Phaser.

---

## 🧱 Physics & collision
- Use **Arcade Physics**.  
- **Jump** includes “coyote time” (grace period).  
- **Crouch** reduces collision box size.  
- Collision outcomes:
  - Wrong action → `stumble` (speed penalty, score drain).  
  - Two mistakes in 3s → `dead` (game over screen).

---

## 🔁 Object pooling & spawning
- Use object pools for obstacles, props, and animated side elements.  
- Weighted spawn table increases difficulty over time.  
- Reset objects cleanly when reused.

---

## 🖥️ UI & HUD
- **Top-left:** Controls panel (always visible).  
- **Top-right:** Score and speed.  
- **Center-top:** Context hints (e.g., “Jump!”, “Duck!”, “Climb now!”).  
- **Bottom:** Climb meter when active.  
- **Overlays:** Pause screen and Game Over screen (show current and best score from `localStorage`).

---

## 🔊 Audio (optional)
- Generate 2–3 tiny sound effects (e.g., lane change, land, climb tick) with inline data URIs or Phaser audio API.  
- Add mute toggle (`M`).

---

## ⚙️ Performance & best practices
- Target **60 FPS** stable on a mid-range laptop.  
- Use `deltaTime` for movement.  
- Cap large `delta` to prevent overshoot.  
- Avoid per-frame allocations.  
- Prevent conflicting actions (e.g., crouch + jump in the same frame).

---

## ✅ Acceptance criteria
The Copilot-generated solution **must**:
- Run locally by opening `index.html`.  
- Contain only `index.html` and `game.js`.  
- Support WASD **and** arrow controls.  
- Have functional jump, crouch, and climb mechanics.  
- Include animated side buildings with Three.js textures.  
- Include scoring, Game Over screen, and best score persistence.  
- Use object pooling.  
- Show control instructions in the HUD.  
- Be modular, commented, and readable.

---

## 🚫 Pitfalls to avoid
- ❌ Don’t add extra files.  
- ❌ Don’t rely on Node.js, bundlers, or build steps.  
- ❌ Don’t omit input options (WASD + arrows must both work).  
- ❌ Don’t hardcode un-commented “magic numbers.”  
- ❌ Don’t generate placeholder functions without implementation.

