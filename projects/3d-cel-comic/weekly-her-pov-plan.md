# 7-Day Weekly Series Plan — Her POV (`3d-cel-comic`, Hinglish)

> **Concept**: Seven standalone, bingeable Instagram Reels (`9:16`, **30–45 seconds each**) told from a young woman's perspective—**one new video every day of the week**. Each reel delivers a quiet, relatable everyday lesson through **story, visual metaphor, and cinema direction**—never as a preachy "3 tips" or lecture format.

---

## Series Specification (Approved)

| Setting | Value |
| :--- | :--- |
| **Style Folder** | `src/styles/3d-cel-comic/` (Three.js + React Three Fiber + `@remotion/three`) |
| **Language** | **Hinglish** (`Devanagari` neural TTS via `edge-tts` + Romanized Hinglish captions inside Reels safe margins) |
| **Format & Runtime** | **`9:16` Vertical** (`1080×1920`, `30 fps`), **35–42s** per reel (strictly under 45s) |
| **Audience** | **18–30 year olds** (relatable everyday career, friendship, boundary, and rest moments) |
| **Lead Character** | **Meera** *(placeholder name—easy to rename)* built on the articulated humanoid 3D rig (`CafeCharacter3D.tsx`) with smooth rounded hair + clip, daily outfit palette swap, and warm natural expressions |
| **Voice Casting** | Lead: `hi-IN-SwaraNeural` (warm, natural, single-breath delivery w/ `ffmpeg silenceremove`) · Supporting voices: `hi-IN-MadhurNeural` / pitched `SwaraNeural` |
| **Status** | **Titles, Style & Language Approved** — ready for Episode Scripting & 3D Production |

---

## Standing `3d-cel-comic` Directing Rules

Every reel in this 7-day slate must follow these locked studio rules:
1. **Zero slide-deck chrome & zero fade-to-black** — continuous single `<ThreeCanvas>` camera choreography with NO scene counters, timestamps, or black transitions.
2. **Physical character-side staging** — phones, laptops, mirrors, notebooks, and cups always face *her*. Shoot working, typing, and scrolling from **back corners / OTS / POV** inside dual-wall 3D rooms; reserve front reverse angles for reactions and quiet payoffs.
3. **A-roll + B-roll camera grammar** — blend `top-rpg`, `over-shoulder`, `broll-phone-macro`, `top-eagle`, `first-person-pov`, and warm `closeup` shots inside one continuous world.
4. **Rounded smartphone & staggered vertical stack** — use the bevelled `ExtrudeGeometry` phone chassis with upward-climbing `CanvasTexture` notification cards (`gapY` spaced cleanly) whenever texts/alerts arrive.
5. **Show, don't lecture** — minimal, natural single-breath Hinglish speech (no choppy pauses, no motivational-poster monologues). Let the visual metaphor land the takeaway.
6. **Reels safe zones** — keep captions clear of the bottom and right-side Instagram UI controls.

---

## Weekly Slate Overview (Mon – Sun)

| Day | Project ID | Title | Target Length | 3D Setting | Unspoken Takeaway |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **Mon** | `her-pov-mon-blue-tick` | **The Blue Tick** | ~35s | Cozy morning balcony table | Your peace matters more than instant replies. |
| **Tue** | `her-pov-tue-borrowed-mirror` | **Borrowed Mirror** | ~40s | Sunlit bedroom vanity & mirror | Stop measuring real life against filtered reels. |
| **Wed** | `her-pov-wed-unsent-draft` | **The Unsent Draft** | ~42s | Warm corner cafe / desk | A clean "no" beats a resentful "yes." |
| **Thu** | `her-pov-thu-sorry-thought` | **Sorry, Just a Thought** | ~38s | Minimal modern meeting room | Don't shrink your voice to make others comfortable. |
| **Fri** | `her-pov-fri-heavy-tote` | **Heavy Tote** | ~40s | Apartment entryway & door | Don't carry yesterday's opinions into today. |
| **Sat** | `her-pov-sat-battery-5` | **Battery at 5%** | ~35s | Late-evening couch & side table | Rest isn't laziness; it's maintenance. |
| **Sun** | `her-pov-sun-two-minutes` | **Two Extra Minutes** | ~35s | Balcony / terrace at dawn | Small stillness changes the whole day. |

---

## Episode-by-Episode Director Outlines

### Day 1 (Monday) — **The Blue Tick** (`~35s`)
- **3D Setting & Mood**: Warm sunlit morning balcony table (dual-wall corner, terracotta mug w/ rising steam, bevelled smartphone). Soft lo-fi morning acoustic bed.
- **Visual Hook (`0–6s`)**: `top-rpg` opening → glides to `broll-phone-macro` behind her shoulder as 4 impatient WhatsApp alerts stack vertically upward (*"Reply toh kar"*, *"Seen karke chhod diya?"*, *"Busy hai kya?"*).
- **Core Story Beat**: She freezes mid-sip, thumb hovering over the keyboard out of guilt—looks up at the morning sunlight hitting her chai steam, exhales, calmly **flips the phone face-down** on the wooden table, and enjoys her cup in silence.
- **Key Hinglish Line Seed**: *"Har notification ka jawab dena zaroori nahi… kabhi-kabhi khud ko bhi time dena padta hai."* *(soft inner thought—let the steam & quiet chime close it)*
- **Visual Ending**: Slow `top-eagle` pullback as the flipped phone goes silent and warm light widens across the balcony.
- **Unspoken Takeaway**: Your peace matters more than instant replies.

### Day 2 (Tuesday) — **Borrowed Mirror** (`~40s`)
- **3D Setting & Mood**: Bedroom vanity corner with framed 3D mirror, soft daylight window, outfit accessories, and phone propped against a candle jar.
- **Visual Hook (`0–7s`)**: Back-corner `over-shoulder` shot showing her glancing between her mirror reflection and her phone screen scrolling flawless highlight reels.
- **Core Story Beat**: Every scroll makes floating 3D translucent comparison stickers/blur haze drift onto the mirror (*"Too simple"*, *"Not enough"*), softening and hiding her real reflection. She pauses, locks her phone, and physically **wipes the haze away** with her hand until her crisp natural smile returns in full warm light.
- **Key Hinglish Line Seed**: *"Screen pe jo dikhta hai woh sirf ek filter hai… main aise bhi kaafi hoon."*
- **Visual Ending**: Clean warm `closeup` of her smiling back at her clear reflection and stepping out of frame.
- **Unspoken Takeaway**: Stop measuring real life against filtered reels.

### Day 3 (Wednesday) — **The Unsent Draft** (`~42s`)
- **3D Setting & Mood**: Cozy evening study/cafe desk (reuses `CafeEnvironment3D` layout w/ warm amber key light, open notebook, bevelled phone facing her).
- **Visual Hook (`0–6s`)**: `over-shoulder` shot of her phone chat box filling with a giant anxious message: *"Sorry yaar please bura mat manna, actually aaj woh…"*
- **Core Story Beat**: She backspaces nervously, re-types another excuse, looks at her exhausted reflection in the dark window—then deletes the whole paragraph in one swift swipe, types one calm honest line (**"Aaj nahi aa paungi, next week pakka."**), hits **Send**, and drops her shoulders in visible relief.
- **Key Hinglish Line Seed**: *"Jhoothe bahane se achha, ek seedha sa naa hai."*
- **Visual Ending**: Crisp *send whoosh* + gentle `closeup` smile as she closes her notebook and leans back.
- **Unspoken Takeaway**: A clean "no" beats a resentful "yes."

### Day 4 (Thursday) — **Sorry, Just a Thought** (`~38s`)
- **3D Setting & Mood**: Sleek minimalist 3D meeting table with laptops facing seated colleagues, warm overhead pendant light, glass water tumbler.
- **Visual Hook (`0–7s`)**: `top-rpg` establishes a lively room; cuts to `over-shoulder` of her raising a hand tentatively as faint muted background chatter dominates.
- **Core Story Beat**: First time she speaks—*"Sorry, bas ek chhota sa thought tha…"*—subtle camera pushes slightly *higher/wider*, visually shrinking her in the frame while colleagues keep glancing at laptops. Second try: she closes her breath, sits upright, skips *"Sorry"*, and states her idea clearly. Camera smoothly levels to a strong `medium` hero angle as the whole table **turns and leans in**.
- **Key Hinglish Line Seed**: *"Sorry nahi… mera ek idea hai, sunoge?"*
- **Visual Ending**: Subtle confident nod & crisp upbeat chord as her laptop slides forward onto center table.
- **Unspoken Takeaway**: Don't shrink your voice to make others comfortable.

### Day 5 (Friday) — **Heavy Tote** (`~40s`)
- **3D Setting & Mood**: Bright apartment entryway corridor with wooden door, wall coat hook, shoe rack, and a canvas 3D tote bag resting on a bench.
- **Visual Hook (`0–6s`)**: Dynamic side-behind shot as she gets ready to step out—floating heavy ink-outlined comic speech-bubble blocks (*"Tu overthink karti hai"*, *"Log kya kahenge"*, *"Late ho gaya"*) drop straight into her tote bag with weighted thuds.
- **Core Story Beat**: She picks up the bulging bag and visibly slouches trying to open the door. Stops, looks down at the crammed blocks, **tips them calmly out onto the entryway bench**, packs only her keys, lipstick, and tiny sketchbook, and pulls the door open effortlessly into bright sunlight.
- **Key Hinglish Line Seed**: *"Kal ki baatein aaj ke bag mein kyun rakhni?"*
- **Visual Ending**: Crisp bright sunlight beam floods the doorway as she steps outside lightly; the door clicks shut on the empty opinion blocks.
- **Unspoken Takeaway**: Don't carry yesterday's opinions into today.

### Day 6 (Saturday) — **Battery at 5%** (`~35s`)
- **3D Setting & Mood**: Cozy twilight living room couch with warm floor lamp, plush throw pillow, side table, charging cable, and phone showing a glowing red **`5%`** low-battery bar.
- **Visual Hook (`0–6s`)**: `broll-phone-macro` catches the red `5%` warning pulse—she jumps up gently, carefully finds the charger, plugs her phone in, and lays it softly on the cushion like something fragile.
- **Core Story Beat**: She turns back toward her half-open laptop and endless checklist—freezes mid-step, glances back at the peacefully charging phone glowing green, and breaks into a quiet self-aware half-smile. Closes the laptop lid, sinks into the couch cushions, pulls the lamp dim, and closes her eyes.
- **Key Hinglish Line Seed**: *"Phone paanch percent pe itni care… aur khud pe?"*
- **Visual Ending**: Soft `top-eagle` drift over the warm lamp pool as both the phone battery icon ticks up and her shoulders fully relax.
- **Unspoken Takeaway**: Rest isn't laziness; it's maintenance.

### Day 7 (Sunday) — **Two Extra Minutes** (`~35s`)
- **3D Setting & Mood**: Dawn balcony overlooking muted city silhouettes, potted basil plant, wind chime gently swaying. Color lighting shifts from cool harsh hurried blue-gray to golden sunrise amber.
- **Visual Hook (`0–7s`)**: Rapid chaotic morning montage (`top-rpg` → `broll-phone-macro` → hurried footsteps, alarm buzzing, kettle whistle, cool desaturated lighting).
- **Core Story Beat**: Right before rushing for the door, she catches sight of soft sunrise hitting the balcony rail. She stops—silences the alarm, steps out for **two quiet minutes**, rests both hands on the warm railing, and takes one slow deep breath. The entire 3D lighting rig smoothly warms from stark slate-blue to radiant golden morning; leaves sway softly.
- **Key Hinglish Line Seed**: *"Bas do minute… poora din apna lagta hai."*
- **Visual Ending**: Wide serene `over-shoulder` sunrise shot looking out over the city—quiet acoustic guitar harmonic lingers cleanly.
- **Unspoken Takeaway**: Small stillness changes the whole day.

---

## Reusable 3D Asset & Production Checklist

- **Shared Rig**: Parameterized female lead on `src/styles/3d-cel-comic/characters/CafeCharacter3D.tsx` (daily outfit color swap, hair clip/ponytail, subtle breathing & blinking, natural single-breath lip-sync).
- **Shared Props**: Bevelled smartphone + staggered vertical notification stack (`CafeEnvironment3D.tsx`), steaming mug, spiral notebook, laptop w/ rear lid emblem, dual-wall room shell.
- **New Lightweight 3D Props Needed** (built incrementally per episode):
  - **Mon**: Balcony railing + sunrise sky card
  - **Tue**: Framed vanity mirror + floating haze/comparison cards
  - **Wed**: Chat draft `CanvasTexture` w/ animated backspace/send
  - **Thu**: Minimal meeting table + 3 background colleague rigs
  - **Fri**: Entryway door + canvas tote bag + falling comment blocks
  - **Sat**: Plush couch + floor lamp + charging cable + `5%` battery screen
  - **Sun**: Dawn balcony variant (reuses Mon!) + animated light-rig warmth sweep
- **Manifest Location**: Store each episode JSON under `projects/3d-cel-comic/her-pov-*.json` and run via the existing `scripts/3d-cel-comic/` pipeline.
- **Next Production Step**: Draft the word-for-word Hinglish script & shot manifest for **Day 1 (`her-pov-mon-blue-tick`)**, build the balcony scene, inspect stills, and render the `9:16` MP4.
