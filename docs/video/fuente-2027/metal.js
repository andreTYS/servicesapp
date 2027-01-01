// Versión "metal": misma animación, re-sincronizada a "Whoop Yo' A$$ Boy" (120 BPM, compás de 2 s).
// El video empieza en el segundo 6.04 de la canción; toda la banda entra a los 8.96 s del video.
// Cada tramo de la animación original se estira o se acorta para caer en los golpes de esta canción.
(() => {
  const OLD = [0, 1.2, 2.4, 3.6, 6.0, 7.2, 8.25, 10.8, 14.4, 18.0, 21.6, 25.2, 25.8, 26.4, 27.0, 27.6, 31.2];
  const NEW = [0, 2.0, 4.0, 6.0, 8.0, 8.46, 8.96, 12.96, 16.96, 20.96, 24.96, 28.96, 29.46, 29.96, 30.46, 30.96, 35.0];
  const warp = t => {
    for (let i = 0; i < NEW.length - 1; i++)
      if (t <= NEW[i + 1]) return OLD[i] + (t - NEW[i]) / (NEW[i + 1] - NEW[i]) * (OLD[i + 1] - OLD[i]);
    return OLD[OLD.length - 1] + (t - NEW[NEW.length - 1]);
  };
  // Golpes propios de esta canción (tiempo del video): cortes del intro, la entrada de la banda y cada compás
  const HITS = [[7.45, .8], [8.0, .9], [8.46, .9], [8.71, .7], [8.96, 1.4]];
  for (let t = 10.96; t < 34; t += 2) HITS.push([t, t >= 24.96 ? .7 : .35]);
  for (let t = 24.96; t < 29; t += 0.5) HITS.push([t, .3]); // chug del riff cuando vuelve la sección pesada
  const red = document.createElement('div');
  red.className = 'layer';
  red.style.cssText = 'background:radial-gradient(70% 50% at 50% 50%, rgba(239,68,68,0) 40%, rgba(220,38,38,.55) 100%);pointer-events:none;opacity:0';
  document.getElementById('inner').insertBefore(red, document.getElementById('vignette'));
  const inner = document.getElementById('inner');
  const base = window.render;
  window.render = t => {
    base(warp(t));
    let sx = 0, sy = 0, r = 0;
    for (const [h, s] of HITS) {
      const d = t - h; if (d < 0 || d > .5) continue;
      const e = s * Math.exp(-d * 13);
      sx += e * 22 * Math.sin(d * 80 + h); sy += e * 18 * Math.cos(d * 70 + h); r = Math.max(r, e);
    }
    inner.style.transform = `translate(${sx}px, ${sy}px) scale(${1 + .02 * r})`;
    red.style.opacity = Math.min(1, r * .9);
  };
})();
