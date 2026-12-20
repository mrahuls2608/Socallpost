import numpy as np, soundfile as sf
SR = 48000; DUR = 44.6; N = int(SR * DUR)
rng = np.random.default_rng(7)
t_all = np.arange(N) / SR
def at(s): return int(s * SR)
def place(buf, x, start, gain=1.0):
    i = at(start); j = min(N, i + len(x)); buf[i:j] += gain * x[: j - i]
def env(n, a, d):  # attack/decay seconds, exponential decay
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)
def lp(x, cutoff):  # one-pole lowpass, cutoff may be array
    c = np.broadcast_to(np.asarray(cutoff, float), x.shape)
    a = 1 - np.exp(-2 * np.pi * c / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s += a[i] * (x[i] - s); y[i] = s
    return y
def note(f, dur, kind='pluck', amp=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    if kind == 'pluck':
        x = sum((0.6 ** k) * np.sin(2 * np.pi * f * (k + 1) * t) for k in range(4)) * env(n, .004, .22)
    elif kind == 'pad':
        x = sum(np.sin(2 * np.pi * f * (1 + d) * t + p) for d, p in [(0, 0), (.004, 1), (-.004, 2)])
        x += .3 * sum(np.sin(2 * np.pi * 2 * f * (1 + d) * t) for d in (.003, -.003))
        x *= np.minimum(1, t / .5) * np.minimum(1, (dur - t) / .4)
    elif kind == 'bell':
        x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t) + .25 * np.sin(2 * np.pi * f * 5.4 * t)) * env(n, .002, .5)
    return amp * x
def kick(amp=1):
    n = int(.35 * SR); t = np.arange(n) / SR
    f = 45 + 90 * np.exp(-t / .03); ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * env(n, .001, .12)
def hat(amp=1):
    n = int(.06 * SR); x = rng.standard_normal(n); x = x - lp(x, 6000); return amp * x * env(n, .001, .015)
def clap(amp=1):
    n = int(.2 * SR); x = rng.standard_normal(n); x = lp(x, 3000) - lp(x, 800); return amp * x * env(n, .002, .06)
def whoosh(dur, amp=1, up=True):
    n = int(dur * SR); x = rng.standard_normal(n); t = np.arange(n) / n
    cut = 300 + 5000 * (t if up else 1 - t) ** 2; y = lp(x, cut)
    return amp * y * np.sin(np.pi * t) ** 1.5
def boom(amp=1):
    n = int(1.6 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * (38 + 40 * np.exp(-t / .08)) * t) * env(n, .002, .5)
    nz = lp(rng.standard_normal(n), 1500) * env(n, .001, .12)
    return amp * (s + .5 * nz)
def blip(f, amp=1):
    n = int(.12 * SR); t = np.arange(n) / SR
    return amp * np.sin(2 * np.pi * f * t * (1 + .3 * np.exp(-t / .02))) * env(n, .002, .04)

mus = np.zeros(N); sfx = np.zeros(N); vo = np.zeros(N)

# --- chaos: tense drone + ticking clock + notification blips
dr = int(5.6 * SR); tt = np.arange(dr) / SR
drone = (np.sin(2 * np.pi * 55 * tt) + .6 * np.sin(2 * np.pi * 58.3 * tt) + .4 * np.sin(2 * np.pi * 110.6 * tt)) * np.minimum(1, tt / .8) * np.minimum(1, (5.6 - tt) / .5)
place(mus, .3 * drone, 0)
for k in range(11): place(sfx, .15 * blip(2200, 1) * (1 if k % 2 else .6), .3 + k * .5)
for k in range(18): place(sfx, .06 * note(rng.choice([1318, 1568, 1760]), .25, 'bell'), .8 + k * .25 + rng.uniform(0, .1))
for i in range(4): place(sfx, .35 * blip(700 + 120 * i), 2.3 + i * .16)  # duplicate cards pop
# riser into the logo + impact
r = whoosh(2.0, 1, True); place(sfx, .5 * r, 5.45)
n = int(2.0 * SR); tt = np.arange(n) / SR
place(sfx, .18 * np.sin(2 * np.pi * np.cumsum(200 + 900 * (tt / 2) ** 2) / SR) * (tt / 2), 5.45)
place(sfx, .9 * boom(), 7.45)

# --- groove 100 BPM from 7.45
BEAT = .6; T0 = 7.45
A, C, E, F, G, B, D = 220.0, 261.63, 329.63, 174.61, 196.0, 246.94, 293.66
prog = [(A, C, E), (F, A, C), (C, E, G), (G, B, D)]
t = T0; bar = 0
while t < 42.0:
    ch = prog[bar % 4]
    for f in ch: place(mus, .10 * note(f / 2, 4 * BEAT + .3, 'pad'), t)
    place(mus, .16 * note(ch[0] / 4, 4 * BEAT, 'pad'), t)
    if t > 9.5:
        arp = [ch[0], ch[1], ch[2], ch[1] * 2, ch[2], ch[1], ch[0] * 2, ch[2]]
        for k, f in enumerate(arp): place(mus, .07 * note(f, .5, 'pluck'), t + k * BEAT / 2)
        for k in range(4):
            place(mus, .55 * kick(), t + k * BEAT)
            place(mus, .10 * hat(), t + k * BEAT + BEAT / 2)
            if t > 16 and k in (1, 3): place(mus, .18 * clap(), t + k * BEAT)
    t += 4 * BEAT; bar += 1
# ending chord + impact
place(sfx, .5 * boom(), 38.3)
for f in (A, C, E, A * 2): place(mus, .07 * note(f / 2, 6.0, 'pad'), 38.3)
for k, f in enumerate([880, 1108.7, 1318.5]): place(sfx, .08 * note(f, 1.2, 'bell'), 38.45 + k * .09)

# --- scene sfx
for s in (9.55, 27.2, 31.0, 38.1): place(sfx, .35 * whoosh(.6, 1, True), s - .15)
for s in (11.8, 15.05, 16.2, 18.4, 20.2, 22.4, 25.7, 31.4, 33.6, 35.4, 36.9): place(sfx, .12 * hat(4), s)  # cut ticks
for i in range(4): place(sfx, .4 * blip(880 + 220 * i), 12.9 + i * .55)
for i in range(4): place(sfx, .4 * blip(1046 + 196 * i), 20.55 + i * .14)
for k in range(30): place(sfx, .06 * hat(3), 27.9 + k * .047 + rng.uniform(0, .02))  # typing
place(sfx, .3 * blip(1500), 29.5)
for i in range(7): place(sfx, .3 * blip(600 + 90 * i), 30.0 + i * .14 + .2)
for k in range(3): place(sfx, .2 * blip(1800), 33.75 + k * .6)  # countdown ticks
for f in (1318.5, 1975.5): place(sfx, .3 * note(f, 1.5, 'bell'), 35.4)

# --- voice
from math import gcd
VO = [('chaos', .4), ('whatif', 5.6), ('meet', 7.9), ('link', 10.2), ('post', 16.6), ('sched', 22.8), ('claude', 27.8), ('live', 34.0), ('end', 38.4)]
for name, s in VO:
    a, sr = sf.read(f'tts/af_heart_{name}.wav')
    a = a / np.sqrt((a[np.abs(a) > .01] ** 2).mean()) * .12  # same speech level for every line
    a = np.tanh(a * 2.2) / 2.2  # light compression
    x = np.interp(np.arange(int(len(a) * SR / sr)) * sr / SR, np.arange(len(a)), a)
    place(vo, x, s)

# duck music under the voice
venv = np.abs(vo); k = int(.25 * SR); venv = np.convolve(venv, np.ones(k) / k, 'same')
duck = 1 - .55 * np.clip(venv / .02, 0, 1)
mix = vo * 1.0 + mus * duck * .16 + sfx * .22
fade = np.clip((DUR - t_all) / .8, 0, 1)
mix *= fade
mix = mix / np.abs(mix).max() * .9
mix = np.tanh(mix * 1.1) / np.tanh(1.1) * .89  # gentle limiter, peak about -1 dB
st = np.stack([mix, mix], 1)
sf.write('mix.wav', st, SR, subtype='PCM_24')
sf.write('vo_only.wav', np.stack([vo, vo], 1) * .9 / np.abs(vo).max(), SR, subtype='PCM_24')
print('done', mix.shape, np.abs(mix).max())
