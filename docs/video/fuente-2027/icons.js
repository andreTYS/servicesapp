// Exporta los íconos Lucide como SVG en texto para el video.
const path = require('path');
const repo = '/home/user/servicesapp';
const req = (m) => require(require.resolve(m, { paths: [repo] }));
const React = req('react'); const { renderToStaticMarkup } = req('react-dom/server'); const L = req('lucide-react');
const names = ['Droplets','Zap','KeyRound','Wrench','Search','Star','MapPin','MessageCircle','Megaphone','BriefcaseBusiness','BrickWall','Hammer','PaintRoller','Flame','Refrigerator','Smartphone','Sparkles','Sprout','Truck','Scissors','GraduationCap','HeartHandshake','BadgeCheck','Phone','ArrowRight','Globe','HandCoins','CircleCheck','Plus','Download','BellRing','Tag','PartyPopper','Rocket','Guitar','ShieldCheck','Clock'];
const out = {};
for (const n of names) out[n] = renderToStaticMarkup(React.createElement(L[n], { size: 24, strokeWidth: 2 }));
require('fs').writeFileSync(path.join(__dirname, 'icons.json'), JSON.stringify(out));
console.log(Object.keys(out).length, 'iconos');
