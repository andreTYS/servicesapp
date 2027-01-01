# Efectos del reel de Año Nuevo (sintetizados con numpy, sin muestras de terceros).
# Genera efectos.wav con la misma duración del video; los tiempos salen de events.json.
import numpy as np, wave, json, sys
# Uso: python3 sfx.py [events.json] [duración] [salida.wav]
EV = sys.argv[1] if len(sys.argv) > 1 else 'events.json'

SR = 44100
DUR = float(sys.argv[2]) if len(sys.argv) > 2 else 31.2
OUT = sys.argv[3] if len(sys.argv) > 3 else 'efectos.wav'
N = int(DUR * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(2027)

def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR)
    if i < 0: sig = sig[-i:]; i = 0
    if i >= N: return
    sig = sig[: N - i]
    L[i:i+len(sig)] += sig * gain * (1 - max(pan, 0))
    R[i:i+len(sig)] += sig * gain * (1 + min(pan, 0))

def lp(x, a):  # pasa bajos de un polo (a puede variar en el tiempo)
    a = np.broadcast_to(np.asarray(a, dtype=float), x.shape)
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a[i] * (x[i] - acc); y[i] = acc
    return y

def boom():      # impacto grave para el estallido y la entrada del logo
    n = int(1.4 * SR); t = np.arange(n) / SR
    f = 38 + 110 * np.exp(-t * 18)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 3.2)
    body += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * np.exp(-t * 5)   # armónico: se oye en el celular
    noise = lp(rng.standard_normal(n), 0.15) * np.exp(-t * 9) * 0.6
    return np.tanh(1.6 * (body + noise)) * 0.7

def crackle(d=1.2):   # chisporroteo de fuegos artificiales
    n = int(d * SR); s = np.zeros(n)
    for _ in range(70):
        i = int(rng.uniform(0.15, 1) ** 1.5 * (n - 800))
        m = rng.integers(60, 300)
        s[i:i+m] += rng.standard_normal(m) * np.exp(-np.arange(m) / (m / 5)) * rng.uniform(.3, 1)
    s = s - lp(s, 0.3)
    return s * np.exp(-np.arange(n) / SR * 1.5) * 0.35

def whoosh(d=0.45):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 0.02 + 0.3 * (t / d))
    return s * np.sin(np.pi * t / d) ** 2 * 0.55

def riser(d):    # subida antes de que entre toda la banda
    n = int(d * SR); t = np.arange(n) / SR
    s = lp(rng.standard_normal(n), 0.01 + 0.35 * (t / d) ** 2)
    tone = np.sin(2 * np.pi * np.cumsum(200 + 900 * (t / d) ** 2) / SR) * 0.15
    return (s + tone) * (t / d) ** 2.2 * 0.5

def pop():       # notificación de oferta
    n = int(0.25 * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * 1318 * t) * (t < 0.07) + np.sin(2 * np.pi * 1760 * t) * (t >= 0.07)
    return s * np.exp(-((t % 0.07) * 18)) * np.exp(-t * 6) * 0.22

def tap():
    n = int(0.05 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * 900 * t) * np.exp(-t * 120) * 0.35

E = json.load(open(EV))
for t in E['boom']: add(boom(), t, 0.9)
for k, t in enumerate(E['crackle']): add(crackle(), t + 0.15, 0.6, pan=(-.6, .6, 0, -.3, .3)[k % 5])
for t in E['whoosh']: add(whoosh(), t - 0.25, 0.4)
a, b = E['riser']; add(riser(b - a), a, 0.6)
for t in E['pop']: add(pop(), t, 1.0)
for t in E['tap']: add(tap(), t, 1.0)

mix = np.stack([L, R]) * 0.9
mix *= np.clip((N - np.arange(N)) / (1.2 * SR), 0, 1)
mix = np.clip(mix, -1, 1)
with wave.open(OUT, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix.T * 32767).astype(np.int16).tobytes())
print('ok', DUR, 's', 'pico', float(np.abs(mix).max()))
