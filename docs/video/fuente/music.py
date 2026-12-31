# Cumbia sintetizada para el reel (sin muestras ni derechos de terceros).
import numpy as np, wave, json

SR = 44100
BPM = 100
BEAT = 60 / BPM          # 0.6 s
BAR = 4 * BEAT           # 2.4 s
DUR = 31.2
N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[: N - i]
    L[i:i+len(sig)] += sig * gain * (1 - max(pan, 0))
    R[i:i+len(sig)] += sig * gain * (1 + min(pan, 0))

def env(n, a=0.005, d=0.2, s=0.0, rel=0.05, dur=None):
    t = np.arange(n) / SR
    e = np.minimum(t / a, 1.0) * (s + (1 - s) * np.exp(-t / d))
    if dur is not None:
        e *= np.clip(1 - (t - dur) / rel, 0, 1)
    return e

def hz(note):
    names = {'C':0,'C#':1,'D':2,'D#':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'B':11}
    n, o = note[:-1], int(note[-1])
    return 440 * 2 ** ((names[n] + 12 * (o + 1) - 69) / 12)

def lp(x, a):  # filtro pasa bajos de un polo (a puede variar en el tiempo)
    a = np.broadcast_to(np.asarray(a, dtype=float), x.shape)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc); y[i] = acc
    return y

# ---------- instrumentos ----------
def kick():
    n = int(0.35 * SR); t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 35)
    click = rng.standard_normal(n) * np.exp(-t * 300) * 0.3
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) + click) * 0.6

def rim():
    n = int(0.08 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 1700 * t) * 0.5 + rng.standard_normal(n) * 0.3
    return s * np.exp(-t * 70)

def guiro(length):
    n = int(length * SR); t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    noise = noise - lp(noise, 0.25)                        # quita graves: suena a raspado
    ridges = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 55 * t))  # dientes del güiro
    e = np.minimum(t / 0.01, 1) * np.clip(1 - t / length, 0, 1) ** 0.6
    return noise * ridges * e * 0.42

def conga(f, d=0.18):
    n = int(d * SR); t = np.arange(n) / SR
    ff = f * (1 + 0.25 * np.exp(-t * 40))
    return np.sin(2 * np.pi * np.cumsum(ff) / SR) * np.exp(-t * 14) * 0.5

def bass(note, d):
    n = int((d + 0.05) * SR); t = np.arange(n) / SR; f = hz(note)
    # armónicos altos para que el bajo se oiga también en el parlante del celular
    s = sum(np.sin(2 * np.pi * f * k * t) * a for k, a in ((1, 1), (2, .6), (3, .45), (4, .3), (5, .2), (6, .12)))
    return s * env(n, 0.004, 0.3, 0.3, 0.05, d) * 0.2

def stab(notes, d=0.16):
    n = int((d + 0.08) * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for nt in notes:
        f = hz(nt)
        for k, a in ((1, 1), (2, .45), (3, .25), (4, .12)):
            s += a * np.sin(2 * np.pi * f * k * t + 0.3 * k)
    return s / len(notes) * env(n, 0.003, 0.08, 0.0, 0.05, d) * 0.42

def lead(note, d):
    n = int((d + 0.12) * SR); t = np.arange(n) / SR; f = hz(note)
    vib = 1 + 0.006 * np.sin(2 * np.pi * 6 * t) * np.minimum(t / 0.15, 1)
    ph = 2 * np.pi * np.cumsum(f * vib) / SR
    s = sum(np.sin(ph * k) / k ** 1.1 for k in range(1, 9))
    s = np.tanh(2.2 * s)                                   # un poco de distorsión: guitarra chichera
    return s * env(n, 0.006, 0.5, 0.55, 0.08, d) * 0.2

def crash():
    n = int(1.6 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n); s = s - lp(s, 0.35)
    return s * np.exp(-t * 2.6) * 0.22

def whoosh(d=0.5):
    n = int(d * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n)
    s = lp(s, 0.02 + 0.25 * (t / d))
    return s * np.sin(np.pi * t / d) ** 2 * 0.5

def pop():   # notificación de oferta nueva
    n = int(0.25 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 1318 * t) * (t < 0.07) + np.sin(2 * np.pi * 1760 * t) * (t >= 0.07)
    return s * np.exp(-((t % 0.07) * 18)) * np.exp(-t * 6) * 0.22

def tap():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 120) * 0.35

# ---------- arreglo ----------
CHORDS = [  # (bajo raíz, bajo quinta, acorde para el teclado)
    ('A2', 'E2', ['A4', 'C5', 'E5']),
    ('G2', 'D2', ['G4', 'B4', 'D5']),
    ('F2', 'C3', ['F4', 'A4', 'C5']),
    ('E2', 'B2', ['E4', 'G#4', 'B4']),
]
MELODY = [  # corcheas; '-' alarga la nota anterior, '.' silencio
    ['E5', '-', 'D5', 'C5', 'B4', 'C5', 'A4', '-'],
    ['D5', '-', 'C5', 'B4', 'A4', 'B4', 'G4', '-'],
    ['C5', '-', 'B4', 'A4', 'G#4', 'A4', 'F4', '-'],
    ['B4', '-', 'A4', 'G#4', 'E4', '-', '-', '.'],
]
MELODY2 = [
    ['A5', '-', 'G#5', 'A5', 'E5', '-', 'C5', 'E5'],
    ['D5', '-', 'B4', 'D5', 'G5', '-', 'D5', '-'],
    ['C5', 'D5', 'C5', 'A4', 'F5', '-', 'E5', 'D5'],
    ['B4', 'C5', 'B4', 'G#4', 'E5', '-', '-', '.'],
]

def play_line(bar_start, line):
    i = 0
    while i < 8:
        nt = line[i]
        if nt in ('-', '.'):
            i += 1; continue
        j = i + 1
        while j < 8 and line[j] == '-': j += 1
        d = (j - i) * BEAT / 2
        s = lead(nt, d * 0.95)
        t = bar_start + i * BEAT / 2
        add(s, t, 1.0, -0.15)
        add(s, t + 0.45, 0.32, 0.5)    # eco
        add(s, t + 0.90, 0.12, -0.5)
        i = j

def groove(bar, full=True, guiro_only=False):
    t0 = bar * BAR
    root, fifth, ch = CHORDS[bar % 4]
    for b in range(4):
        tb = t0 + b * BEAT
        add(guiro(BEAT * 0.45), tb, 1.0, 0.3)                       # chaaa
        add(guiro(0.06), tb + BEAT * 0.5, 0.8, 0.3)                 # k
        add(guiro(0.06), tb + BEAT * 0.75, 0.8, 0.3)                # k
        if guiro_only: continue
        add(stab(ch), tb + BEAT * 0.5, 1.0, -0.2)                   # teclado a contratiempo
        if full:
            if b in (0, 2): add(kick(), tb, 1.0)
            if b in (1, 3): add(rim(), tb, 0.8, -0.3)
    if guiro_only: return
    add(bass(root, BEAT * 1.4), t0, 1.0)
    add(bass(fifth, BEAT * 0.9), t0 + 2 * BEAT, 1.0)
    add(bass(fifth, BEAT * 0.45), t0 + 3.5 * BEAT, 1.0)
    if full:
        add(conga(260), t0 + 3 * BEAT, 0.9, 0.4)
        add(conga(200), t0 + 3.5 * BEAT, 0.9, 0.4)
        add(conga(260), t0 + 3.75 * BEAT, 0.6, 0.4)

# Intro (preguntas): güiro + teclado + bajo, sin bombo
groove(0, full=False)
# compás 1: primera mitad igual, luego redoble de timbales hacia el "drop"
t0 = 1 * BAR
for b in range(2):
    add(guiro(BEAT * 0.45), t0 + b * BEAT, 1.0, 0.3)
    add(stab(CHORDS[1][2]), t0 + b * BEAT + BEAT * 0.5)
add(bass('G2', BEAT * 1.4), t0)
for k in range(8):
    add(conga(330 - k * 18, 0.14), t0 + 2 * BEAT + k * BEAT / 4, 0.7 + k * 0.04, 0.3 - k * 0.08)
add(whoosh(1.1), t0 + 2 * BEAT - 0.1, 0.6)

# Drop: entra todo con el logo (4.8 s)
add(crash(), 2 * BAR, 1.0)
for bar in range(2, 12):
    groove(bar)
    if bar >= 3:
        play_line(bar * BAR, (MELODY if bar < 7 or bar >= 11 else MELODY2)[bar % 4])
# Final: golpe en Am y cola
add(crash(), 12 * BAR, 0.9)
add(kick(), 12 * BAR)
add(bass('A2', 1.6), 12 * BAR, 1.1)
for nt in (['A4', 'C5', 'E5'],):
    add(stab(nt, 0.9), 12 * BAR, 1.3)
add(lead('A5', 1.4), 12 * BAR, 0.9)
add(lead('A5', 1.4), 12 * BAR + 0.45, 0.3, 0.5)
add(guiro(0.5), 12 * BAR + BEAT, 0.6, 0.3)

# Efectos sincronizados con el video
EVENTS = json.load(open('events.json'))
for t in EVENTS['whoosh']: add(whoosh(0.45), t - 0.25, 0.35)
for t in EVENTS['pop']: add(pop(), t, 1.0)
for t in EVENTS['tap']: add(tap(), t, 1.0)

# Mezcla: quitar subgraves, normalizar, limitar suave y fundidos
L = L - lp(L, 0.006); R = R - lp(R, 0.006)
mix = np.stack([L, R])
mix /= np.max(np.abs(mix)) + 1e-9
mix = np.tanh(mix * 1.4) / np.tanh(1.4) * 0.92
fade_in = np.minimum(np.arange(N) / (0.05 * SR), 1)
fade_out = np.clip((N - np.arange(N)) / (1.2 * SR), 0, 1)
mix *= fade_in * fade_out
pcm = (mix.T * 32767).astype(np.int16)
with wave.open('musica.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('ok', DUR, 's')

# Energía por bandas (para revisar el balance sin escuchar)
mono = mix.mean(0); spec = np.abs(np.fft.rfft(mono)) ** 2; fr = np.fft.rfftfreq(len(mono), 1 / SR)
tot = spec.sum()
for a, b in ((20, 150), (150, 1000), (1000, 5000), (5000, 20000)):
    print(f"{a:>5}-{b:<5} Hz: {100 * spec[(fr >= a) & (fr < b)].sum() / tot:5.1f}%")
