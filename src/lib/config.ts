// Configuración general de la app. Cambia aquí el nombre, rubros y distritos.

export const APP_NAME = "ServiMoquegua";
export const APP_TAGLINE = "Encuentra maestros y técnicos de confianza en Moquegua";

export type Category = { slug: string; name: string; icon: string };

export const CATEGORIES: Category[] = [
  { slug: "gasfiteria", name: "Gasfitero", icon: "🚰" },
  { slug: "electricidad", name: "Electricista", icon: "💡" },
  { slug: "albanileria", name: "Albañil", icon: "🧱" },
  { slug: "carpinteria", name: "Carpintero", icon: "🪚" },
  { slug: "pintura", name: "Pintor", icon: "🖌️" },
  { slug: "cerrajeria", name: "Cerrajero", icon: "🔑" },
  { slug: "soldadura", name: "Soldador", icon: "🔥" },
  { slug: "electrodomesticos", name: "Técnico de electrodomésticos", icon: "🧊" },
  { slug: "celulares-pc", name: "Técnico de celulares y PC", icon: "📱" },
  { slug: "mecanica", name: "Mecánico", icon: "🔧" },
  { slug: "limpieza", name: "Limpieza del hogar", icon: "🧽" },
  { slug: "jardineria", name: "Jardinero", icon: "🌿" },
  { slug: "mudanzas", name: "Mudanzas y fletes", icon: "🚚" },
  { slug: "costura", name: "Costurera", icon: "🧵" },
  { slug: "clases", name: "Clases particulares", icon: "📚" },
  { slug: "cuidado", name: "Cuidado de niños y adultos", icon: "🤝" },
  { slug: "otros", name: "Otros servicios", icon: "🛠️" },
];

export const DISTRICTS: string[] = [
  "Moquegua (Cercado)",
  "Samegua",
  "San Antonio",
  "Los Ángeles",
  "Chen Chen",
  "Torata",
  "Cuchumbaya",
  "Carumas",
  "San Cristóbal - Calacoa",
  "El Algarrobal",
  "Ilo",
  "Pacocha",
  "Omate",
  "Ubinas",
  "Puquina",
];

export function categoryBySlug(slug: string | null | undefined) {
  return CATEGORIES.find((c) => c.slug === slug);
}

export function isValidCategory(slug: string) {
  return CATEGORIES.some((c) => c.slug === slug);
}

export function isValidDistrict(d: string) {
  return DISTRICTS.includes(d);
}
