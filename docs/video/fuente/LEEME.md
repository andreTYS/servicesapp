# Fuentes del reel

Música y animación hechas desde cero: no usan canciones ni muestras de terceros.

- `music.py`: cumbia a 100 BPM (Am–G–F–E, güiro, bajo, teclado, guitarra con eco) sintetizada con numpy. Genera `musica.wav`.
- `events.json`: momentos de los efectos (whoosh, "ding" de oferta, toques), compartidos por la música y el video.
- `shots.js`: saca las capturas de la app en modo demo (`npm start` en el puerto 3000) y guarda `boxes.json` con la posición de los botones.
- `reel.html` + `render.js`: anima la escena cuadro por cuadro con Playwright (`node icons.js && node render.js all`).

Unir video y música:

```bash
ffmpeg -framerate 30 -i frames/f%04d.jpg -i musica.wav -map 0:v -map 1:a -c:v libx264 -pix_fmt yuv420p -crf 20 -af "loudnorm=I=-14:TP=-2:LRA=7,alimiter=limit=0.75:level=false" -c:a aac -b:a 192k -shortest -movflags +faststart servimoquegua-reel.mp4
```
