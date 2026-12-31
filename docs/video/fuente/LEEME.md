# Fuentes del reel

## Música

El reel principal usa **"Spanish Heart" de Michael Ramir C.** (latina con guitarra), bajada de Mixkit:
https://mixkit.co/free-stock-music/latin/ (archivo https://assets.mixkit.co/music/974/974.mp3).
Licencia: *Mixkit Stock Music Free License*, que permite uso gratis en proyectos comerciales y en redes, sin dar crédito.
No permite revender la canción sola ni registrarla en Content ID.

Se usa el tramo del segundo 3.20 al 34.40, para que el drop (8.00 s) caiga con el logo (4.8 s del video).
Encima van los efectos de `efectos.wav` (`sfx.py`), al 55 % de volumen.

La versión anterior, una cumbia sintetizada desde cero, se genera con `music.py`.

- `music.py`: cumbia a 100 BPM (Am–G–F–E, güiro, bajo, teclado, guitarra con eco) sintetizada con numpy. Genera `musica.wav`.
- `events.json`: momentos de los efectos (whoosh, "ding" de oferta, toques), compartidos por la música y el video.
- `shots.js`: saca las capturas de la app en modo demo (`npm start` en el puerto 3000) y guarda `boxes.json` con la posición de los botones.
- `reel.html` + `render.js`: anima la escena cuadro por cuadro con Playwright (`node icons.js && node render.js all`).

Unir video y música:

```bash
ffmpeg -ss 3.20 -t 31.2 -i 974.mp3 -i efectos.wav -filter_complex "[0:a]aresample=44100,afade=t=in:d=0.25,afade=t=out:st=29.6:d=1.6[m];[1:a]volume=0.55[s];[m][s]amix=inputs=2:normalize=0:duration=first,volume=1.3dB,alimiter=limit=0.8:level=false[a]" -map "[a]" mezcla.wav
ffmpeg -framerate 30 -i frames/f%04d.jpg -i mezcla.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 192k -shortest -movflags +faststart servimoquegua-reel.mp4
```

## Versiones (misma licencia de Mixkit)

| Archivo | Canción | Tramo usado | Drop |
|---|---|---|---|
| `servimoquegua-reel.mp4` (principal) | "Spanish Heart" (Michael Ramir C.), id 974 | desde 3.20 s | 8.00 s |
| `servimoquegua-reel-villa-penthouse.mp4` | "Villa Penthouse" (Arulo), id 339 | desde 13.47 s | 18.27 s |
| `servimoquegua-reel-reggaetton.mp4` | "Reggaetton" (Arulo), id 274 | desde 16.53 s | 21.33 s |

En las tres, el drop cae con el logo (4.8 s del video). Para regenerarlas, usa el mismo comando de arriba cambiando el archivo y el `-ss`.
