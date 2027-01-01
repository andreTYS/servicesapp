// Configuración general de la app. Cambia aquí el nombre, rubros y distritos.
// Íconos: https://lucide.dev/icons
import {
  BrickWall,
  Briefcase,
  Droplets,
  Flame,
  GraduationCap,
  Hammer,
  HeartHandshake,
  KeyRound,
  PaintRoller,
  Refrigerator,
  Scissors,
  Smartphone,
  Sparkles,
  Sprout,
  Truck,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";

export const APP_NAME = "ServiMoquegua";
export const APP_TAGLINE = "Encuentra maestros y técnicos de confianza en Moquegua";

export type Category = { slug: string; name: string; Icon: LucideIcon };

export const CATEGORIES: Category[] = [
  { slug: "gasfiteria", name: "Gasfitero", Icon: Droplets },
  { slug: "electricidad", name: "Electricista", Icon: Zap },
  { slug: "albanileria", name: "Albañil", Icon: BrickWall },
  { slug: "carpinteria", name: "Carpintero", Icon: Hammer },
  { slug: "pintura", name: "Pintor", Icon: PaintRoller },
  { slug: "cerrajeria", name: "Cerrajero", Icon: KeyRound },
  { slug: "soldadura", name: "Soldador", Icon: Flame },
  { slug: "electrodomesticos", name: "Técnico de electrodomésticos", Icon: Refrigerator },
  { slug: "celulares-pc", name: "Técnico de celulares y PC", Icon: Smartphone },
  { slug: "mecanica", name: "Mecánico", Icon: Wrench },
  { slug: "limpieza", name: "Limpieza del hogar", Icon: Sparkles },
  { slug: "jardineria", name: "Jardinero", Icon: Sprout },
  { slug: "mudanzas", name: "Mudanzas y fletes", Icon: Truck },
  { slug: "costura", name: "Costurera", Icon: Scissors },
  { slug: "clases", name: "Clases particulares", Icon: GraduationCap },
  { slug: "cuidado", name: "Cuidado de niños y adultos", Icon: HeartHandshake },
  { slug: "otros", name: "Otros servicios", Icon: Briefcase },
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

/** Versión de los términos y condiciones. Si cambia, todos los vuelven a aceptar al entrar. */
export const TERMS_VERSION = "2027-01";
