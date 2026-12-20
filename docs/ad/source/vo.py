import json, sys, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
lines = [
 ("chaos",   "Four apps. Four logins. The same post, four times... every single day.", 1.0),
 ("whatif",  "What if it all lived in one place?", 1.0),
 ("meet",    "Meet So-call-post.", 0.95),
 ("link",    "Create a page for your brand, and link Instagram, YouTube, LinkedIn, and X, in a few taps.", 1.05),
 ("post",    "Write it once. So-call-post checks every platform's rules, then posts everywhere at once.", 1.05),
 ("sched",   "Busy tomorrow? Pick a time, and it posts for you. Even when your phone is off.", 1.05),
 ("claude",  "Out of ideas? Just ask Claude. It writes your posts, and schedules your whole week.", 1.05),
 ("live",    "Then, right on time... they go live. Automatically.", 1.0),
 ("end",     "So-call-post. All your socials. One app.", 0.95),
]
out = {}
for name, text, speed in lines:
    s, sr = k.create(text, voice=voice, speed=speed, lang="en-us")
    sf.write(f"{voice}_{name}.wav", s, sr)
    out[name] = round(len(s) / sr, 2)
print(voice, json.dumps(out), sum(out.values()))
