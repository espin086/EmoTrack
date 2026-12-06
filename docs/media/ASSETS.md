# README media

- `emotrack-terminal-cover.png`: an edited promotional cover made with the built-in imagegen tool. The creator photo comes from the [original demo thumbnail](https://img.youtube.com/vi/jj4j2264Nxw/maxresdefault.jpg); the actual EmoTrack live-session screenshot supplied the terminal style. HAPPY is the creator's requested illustrative label. The old confidence percentage was removed. This is an edited cover, not a new inference or a screenshot of an actual live-camera session.
- `emotrack-live-demo.gif`: an actual browser recording of the local app's sample session. 64 frames, 2 frames per second, 32-second loop, 960 × 553 pixels. Only generated sample observations are shown; no camera or AWS access was used. Static alternatives are in `../screenshots/`.

## Final cover-edit prompt

The approved terminal composition was edited with this prompt:

> Edit this existing EmoTrack terminal cover with surgical text changes only. Preserve the man's face, smile, identity, hair, beard, headphones, clothing, photo, layout, colors, borders, spacing and every other visual detail exactly. The user says he is HAPPY in this picture. Change the large main expression word from 'ANGRY' to 'HAPPY', using the same mint green font, size and placement. Change 'EXPRESSION (LIVE)' to 'EXPRESSION (DEMO)'. Remove the inherited '48.8%' number and change its nearby label 'MODEL CONFIDENCE' to 'DEMO PREVIEW', leaving a clean empty space where the percentage was. In SESSION DISTRIBUTION swap only the first two row labels so the longest top mint bar is labeled 'HAPPY' and the small second bar is labeled 'ANGRY'; retain all other chart details. Do not alter or regenerate the person's face. Do not introduce any percentage or new claims. Keep all other parts of this image unchanged.

## Recording

Frames were captured through browser screenshots at 500 ms intervals, then cropped to the live-session panel and encoded with FFmpeg. The loop preserves the actual timer, label changes, bars and incoming observations. It contains no invented confidence values.
