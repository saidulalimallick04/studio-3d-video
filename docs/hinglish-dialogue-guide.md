# Hinglish Cinema Dialogue & Delivery Guide (`cinema-v3`)

Every reel in `studio-3d-video` runs through [`scripts/shared/cinema_tts.py`](../scripts/shared/cinema_tts.py) (**`cinema-v3`**), which replaces flat single-rate TTS with **director-paced emotional performance segments**, subtle organic human breath cues, preserved dramatic pauses, and broadcast Instagram Reels vocal mastering (`-16 LUFS` / `-1.5 dBTP`).

## Core Rules for Natural Spoken Hinglish

1. **Write for the *ear*, not a textbook**
   - Avoid formal news-anchor Hindi (*"क्या आपको ऐसा प्रतीत होता है"*). Use real lived speech (*"यार... सच बताऊँ?"*, *"बस, इतना ही काफी है"*, *"अरे छोड़ ना"*).
   - Write English loanwords in **Devanagari phonetics** inside `ttsText` (*फ़िल्टर*, *नोटिफिकेशन*, *स्क्रीन*, *ड्राफ़्ट*, *सॉरी*), while keeping crisp **Romanized Hinglish** inside `captionText`.
2. **One continuous emotional thought per `segment` — NEVER chop individual words**
   - Splitting inside a single breath sounds robotic (`"Excuse me."` ... `"Maine suna"`).
   - Splitting *between* two real emotional shifts sounds like cinema:
     - **Segment 1** (`breath: "sigh"`, `emotion: "vulnerable"`, `pauseAfterSec: 0.42`): `"यार…"`
     - **Segment 2** (`emotion: "tired"`): `"क्या मैं सच में कम हूँ?"`
3. **Always give the payoff line space to land**
   - Insert **`0.35s–0.50s`** `pauseAfterSec` right before the quiet realization so music blooms subtly and the viewer feels the breath before the final smile.
4. **Match `emotion` preset to the moment**

| Preset | Rate / Pitch | Acoustic Character | Best Use |
| :--- | :---: | :--- | :--- |
| `vulnerable` | `-9% / -2Hz` | Soft top-end, warm chest, subtle room intimacy | Quiet doubt / insecurity |
| `tired` | `-7% / -4Hz` | Heavier low-mid, subdued highs | Exhaustion / burnout |
| `intimate` | `-8% / -3Hz` | Close-mic proximity warmth (`+3.2dB @ 185Hz`) | Inner monologue / confession |
| `whisper` | `-10% / -3Hz` | Airy hush, soft lowpass | Late-night thoughts |
| `warm` | `-5% / -1Hz` | Balanced chest + silky air | Everyday gentle narration |
| `relieved` | `-6% / +1Hz` | Open warm exhale tone | Stress dropping away |
| `smiling` | `-4% / +3Hz` | Bright presence + air lift (`+2.5dB @ 3.5kHz`) | Final calm smile / acceptance |
| `confident` | `+2% / +0Hz` | Crisp grounded mid presence | Speaking up / firm boundary |
| `hurried` | `+14% / +3Hz` | Tight urgent midrange | Notification chaos / phone call |
| `excited` | `+8% / +5Hz` | Energetic bright sparkle | Surprise / discovery |

5. **Organic Breath Cues (`breath`)**
   - `"sigh"` (`0.44s`, `-18 dB`): gentle exhale before vulnerable / exhausted thoughts
   - `"exhale"` (`0.30s`): soft release before relief / smiling payoffs
   - `"inhale"` (`0.24s`): subtle intake before speaking up firmly

## Example Beat JSON (`segments[]`)

```json
{
  "id": "meera-truth",
  "speaker": "meera",
  "leadInSec": 0.22,
  "tailOutSec": 0.55,
  "segments": [
    {
      "ttsText": "स्क्रीन पे जो दिखता है ना… वो सिर्फ़ एक फ़िल्टर है।",
      "captionText": "Screen pe jo dikhta hai na… woh sirf ek filter hai.",
      "emotion": "intimate",
      "breath": "exhale",
      "pauseAfterSec": 0.44
    },
    {
      "ttsText": "मैं ऐसे भी काफ़ी हूँ।",
      "captionText": "Main aise bhi kaafi hoon.",
      "emotion": "smiling",
      "rate": "-8%",
      "pitch": "+2Hz"
    }
  ]
}
```
