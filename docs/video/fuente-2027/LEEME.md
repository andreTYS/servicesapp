# Reel de lanzamiento Año Nuevo 2027

Resultado: `docs/video/servimoquegua-reel-2027.mp4` (1080×1920, 31.2 s, 30 fps) y su portada `docs/video/portada-2027.jpg`.

## Música

**"Hooligans"** (rock, ~100 BPM), bajada de Mixkit: https://mixkit.co/free-stock-music/tag/rock/
(archivo https://assets.mixkit.co/music/998/998.mp3).
Licencia: *Mixkit Stock Music Free License*: uso gratis en proyectos comerciales y redes, sin dar crédito.
No permite revender la canción sola ni registrarla en Content ID.

Se usa desde el segundo **2.40**. El intro del tema va a golpes con silencios, y cada golpe cae con la animación:

| Video | Canción | En pantalla |
|---|---|---|
| 0.0 / 1.2 / 2.4 s | golpes del intro | cuenta regresiva 3 · 2 · 1 |
| 3.6 s | riff | ¡FELIZ 2027! con fuegos artificiales |
| 6.0 / 7.2 s | golpes | "Año nuevo," / "app nueva" |
| 8.25 s | entra toda la banda | logo ServiMoquegua |
| 27.6 s | cambio de sección | cierre con la web |

## Archivos

- `shots.js`: capturas de la app en modo demo (`npm run build && npm start` sin `DATABASE_URL`, puerto 3000). Crea `shots/` y `boxes.json`.
- `icons.js`: exporta los íconos Lucide a `icons.json`.
- `reel.html` + `render.js`: animación cuadro por cuadro con Playwright (`node icons.js && node render.js all`; `node render.js preview 4.4 8.5` para ver cuadros sueltos).
- `events.json` + `sfx.py`: impactos, chisporroteo de fuegos artificiales, whooshes, subida antes del logo y toques, sintetizados con numpy → `efectos.wav`.

## Unir video y música

```bash
ffmpeg -ss 2.40 -t 31.2 -i 998.mp3 -i efectos.wav -filter_complex "[0:a]aresample=44100,afade=t=in:d=0.02,afade=t=out:st=29.6:d=1.6[m];[1:a]volume=0.6[s];[m][s]amix=inputs=2:normalize=0:duration=first,volume=3.2dB,alimiter=limit=0.89:level=false[a]" -map "[a]" mezcla.wav
ffmpeg -framerate 30 -i frames/f%04d.jpg -i mezcla.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 20 -preset slow -c:a aac -b:a 192k -shortest -movflags +faststart servimoquegua-reel-2027.mp4
```

Volumen final: −13.7 LUFS, igual que los otros reels.

## Versión metal (`servimoquegua-reel-2027-metal.mp4`, 35 s)

Misma animación con **"Whoop Yo' A$$ Boy"** (nu-metal, 120 BPM), de Mixkit con la misma licencia:
https://assets.mixkit.co/music/1082/1082.mp3. Se usa desde el segundo **6.04**.

`metal.js` re-sincroniza cada tramo a los golpes de esta canción y le suma sacudidas y un destello rojo en cada compás:

| Video | Canción | En pantalla |
|---|---|---|
| 0 / 2 / 4 s | golpes del intro | 3 · 2 · 1 |
| 6.0 s | golpe | ¡FELIZ 2027! |
| 8.0 / 8.46 s | cortes | "Año nuevo," / "app nueva" |
| 8.96 s | entra toda la banda | logo |
| 24.96 s | vuelve el riff pesado | ¿Eres maestro? |
| 30.96 s | — | cierre |

```bash
VARIANT=metal node render.js all
python3 sfx.py events-metal.json 35.0 efectos-metal.wav
ffmpeg -ss 6.04 -t 35.0 -i 1082.mp3 -i efectos-metal.wav -filter_complex "[0:a]aresample=44100,afade=t=in:d=0.02,afade=t=out:st=33.2:d=1.8[m];[1:a]volume=0.6[s];[m][s]amix=inputs=2:normalize=0:duration=first,volume=4.1dB,alimiter=limit=0.89:level=false[a]" -map "[a]" mezcla-metal.wav
```
