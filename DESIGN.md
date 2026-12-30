---
version: alpha
name: LingoBeat
description: An evening study studio for Persian speakers learning English.
colors:
  primary: "#68e2bb"
  background: "#0e1114"
  surface: "#191e22"
  text: "#f4f6f7"
  muted: "#a1acb4"
  danger: "#ffa197"
typography:
  sans:
    fontFamily: '"DM Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif'
  reading:
    fontFamily: 'Georgia, "Times New Roman", serif'
  persian:
    fontFamily: 'Vazirmatn, "Geeza Pro", Tahoma, "Noto Sans Arabic", Arial, sans-serif'
rounded:
  DEFAULT: "12px"
  lg: "20px"
spacing:
  page-max: "1220px"
  phone-gutter: "19px"
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
  caption:
    textColor: "{colors.muted}"
  error:
    textColor: "{colors.danger}"
---
# LingoBeat

## Overview
A personal evening studio for adults. Put a single lesson in focus against the London skyline. Carry its twilight light into a small screening room and a shelf of illustrated fiction. Reserve the most expressive moments for the stories themselves.
## Colors
The root of styles.css owns runtime values. Primary maps to --mint on .primary and selected states, background to --bg, surface to --panel, text to --text, muted to --muted and danger to --danger. Error text and correct answer marks always carry meaning without colour.
## Typography
The utility stack --ui keeps controls and scores compact. Only story text uses --reading. Persian translations use --fa and independent RTL paragraphs with generous leading.
## Layout
A 1220px content column and left rail collapse to a 19px gutter and bottom navigation at 760px. Respect the home indicator and camera area. Reading lines have a shorter measure and the playback strip stays in reach.
## Elevation & Depth
Hairlines divide charcoal surfaces. Shadows sit beneath the book covers. Crop images to their slots without stretching.
## Shapes
Panels use --r, reducing from 20px to 17px on phones. Action buttons have a 12px radius. The mark is a mint waveform.
## Components
Keep the shared button, heading and dialog primitives. Visible focus, pressed feedback, subdued disabled controls and textual busy states apply throughout. A single highlighted line ties sound to the bilingual text. Motion follows play and honours reduced motion.
## Do's and Don'ts
Give each work an individual cover. Keep instructions short and the English and Persian lines separate. Avoid advertising badges and playful mascots.
