# Socallpost ad (45 seconds)

[![Socallpost ad](poster.jpg)](socallpost-ad.mp4)

**[▶ Watch the ad](socallpost-ad.mp4)** · 1920×1080, 30 fps, 44.6 s, stereo, -16.5 LUFS

The story: four apps and the same post four times a day → they merge into Socallpost → link your accounts → write once and post everywhere → schedule → ask Claude for a week of posts → they go live on their own.

The phone shows the real app (footage from the [full demo](../demo/socallpost-demo.mp4)), running in demo mode. The voice is Kokoro (`af_heart`), an open-source text-to-speech model run locally. The music and sound effects are synthesized in `mix.py`.

## Voiceover script

> Four apps. Four logins. The same post, four times... every single day.
> What if it all lived in one place?
> Meet Socallpost.
> Create a page for your brand, and link Instagram, YouTube, LinkedIn, and X, in a few taps.
> Write it once. Socallpost checks every platform's rules, then posts everywhere at once.
> Busy tomorrow? Pick a time, and it posts for you. Even when your phone is off.
> Out of ideas? Just ask Claude. It writes your posts, and schedules your whole week.
> Then, right on time... they go live. Automatically.
> Socallpost. All your socials. One app.

## Rebuilding it

Everything in `source/` is editable:

| File | What it does |
|---|---|
| `clips.sh` | Cuts the app footage out of the demo video into frame sequences (`clips/`) |
| `vo.py` | Generates the voice lines with Kokoro (`pip install kokoro-onnx soundfile`, plus `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the kokoro-onnx GitHub releases) |
| `ad.html` | Every animation, as a function of time (`render(t)`) |
| `render.mjs` | Renders `ad.html` frame by frame with Playwright (serve the folder on port 9100) |
| `mix.py` | Places the voice lines and builds the music, sound effects and ducking into `mix.wav` |

Then: `ffmpeg -framerate 30 -i frames/%05d.jpg -i mix.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -af loudnorm=I=-16:TP=-1.5 socallpost-ad.mp4`

To swap in a different voice (for example an ElevenLabs voice), replace the `tts/af_heart_*.wav` files with lines of similar length and rerun `mix.py`. The headlines are timed to the current lines.
