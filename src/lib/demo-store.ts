import "server-only";
import type { Provider, Review, ServiceRequest } from "./types";

// Datos de ejemplo para el "modo demo" (sin Supabase). Se guardan en memoria
// y se pierden al reiniciar el servidor. Los nombres son ficticios.

type Store = {
  providers: Omit<Provider, "rating_avg" | "rating_count">[];
  reviews: Review[];
  requests: ServiceRequest[];
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();

function seed(): Store {
  const providers: Store["providers"] = [
    {
      id: "p1",
      user_id: "seed-1",
      name: "Juan Mamani",
      phone: "900000001",
      description:
        "Gasfitería en general: fugas de agua, instalación de termas, cambio de grifería, desatoros. Atiendo emergencias.",
      categories: ["gasfiteria"],
      districts: ["Moquegua (Cercado)", "Samegua", "San Antonio"],
      price_note: "Visita de diagnóstico S/ 20",
      created_at: daysAgo(40),
    },
    {
      id: "p2",
      user_id: "seed-2",
      name: "Rosa Quispe",
      phone: "900000002",
      description:
        "Electricista certificada. Instalaciones domiciliarias, tableros, cortocircuitos y pozos a tierra.",
      categories: ["electricidad"],
      districts: ["Moquegua (Cercado)", "Chen Chen", "Los Ángeles"],
      price_note: "Desde S/ 40",
      created_at: daysAgo(30),
    },
    {
      id: "p3",
      user_id: "seed-3",
      name: "Carlos Flores",
      phone: "900000003",
      description: "Albañilería y acabados: tarrajeo, enchapes, cercos, pisos. Trabajo con mi equipo.",
      categories: ["albanileria", "pintura"],
      districts: ["Samegua", "Torata", "Moquegua (Cercado)"],
      price_note: "Presupuesto sin costo",
      created_at: daysAgo(25),
    },
    {
      id: "p4",
      user_id: "seed-4",
      name: "Taller Hnos. Condori",
      phone: "900000004",
      description: "Melamina, muebles de cocina, closets y puertas a medida. Carpintería en madera.",
      categories: ["carpinteria"],
      districts: ["Moquegua (Cercado)", "San Antonio"],
      price_note: null,
      created_at: daysAgo(20),
    },
    {
      id: "p5",
      user_id: "seed-5",
      name: "Miguel Ticona",
      phone: "900000005",
      description:
        "Reparación de refrigeradoras, lavadoras, cocinas y microondas. Voy a domicilio.",
      categories: ["electrodomesticos"],
      districts: ["Ilo", "Pacocha", "El Algarrobal"],
      price_note: "Revisión S/ 30",
      created_at: daysAgo(15),
    },
    {
      id: "p6",
      user_id: "seed-6",
      name: "Lucía Apaza",
      phone: "900000006",
      description: "Limpieza de casas y oficinas, por horas o por día. Responsable y puntual.",
      categories: ["limpieza"],
      districts: ["Moquegua (Cercado)", "Samegua", "Chen Chen"],
      price_note: "S/ 60 el día",
      created_at: daysAgo(10),
    },
    {
      id: "p7",
      user_id: "seed-7",
      name: "Cerrajería El Rápido",
      phone: "900000007",
      description: "Apertura de puertas, cambio de chapas, duplicado de llaves. 24 horas.",
      categories: ["cerrajeria"],
      districts: ["Ilo", "Pacocha"],
      price_note: null,
      created_at: daysAgo(5),
    },
  ];

  const r = (
    id: string,
    provider_id: string,
    author_name: string,
    rating: number,
    comment: string,
    d: number,
  ): Review => ({ id, provider_id, user_id: `seed-r-${id}`, author_name, rating, comment, created_at: daysAgo(d) });

  const reviews: Review[] = [
    r("r1", "p1", "Ana", 5, "Llegó rápido y arregló la fuga de la cocina. Muy recomendado.", 12),
    r("r2", "p1", "Pedro", 4, "Buen trabajo, precio justo.", 8),
    r("r3", "p1", "Marta", 5, "Instaló mi terma, todo perfecto.", 3),
    r("r4", "p2", "Luis", 5, "Muy profesional, explicó todo lo que hizo.", 9),
    r("r5", "p2", "Carmen", 5, "Solucionó el corto en una hora.", 4),
    r("r6", "p3", "Jorge", 4, "Buen acabado, se demoró un día más de lo previsto.", 6),
    r("r7", "p5", "Elena", 5, "Mi refrigeradora quedó como nueva.", 2),
    r("r8", "p6", "Rocío", 4, "Muy ordenada y puntual.", 1),
  ];

  const requests: ServiceRequest[] = [
    {
      id: "q1",
      user_id: "seed-q1",
      name: "Patricia",
      phone: "900000011",
      category: "gasfiteria",
      district: "Samegua",
      description: "Se rompió la tubería del baño y sale agua. Necesito a alguien hoy.",
      status: "abierto",
      created_at: daysAgo(0),
    },
    {
      id: "q2",
      user_id: "seed-q2",
      name: "Raúl",
      phone: "900000012",
      category: "pintura",
      district: "Moquegua (Cercado)",
      description: "Pintar fachada de casa de 2 pisos. Busco presupuesto.",
      status: "abierto",
      created_at: daysAgo(1),
    },
    {
      id: "q3",
      user_id: "seed-q3",
      name: "Sofía",
      phone: "900000013",
      category: "clases",
      district: "Ilo",
      description: "Profesor(a) de matemática para alumno de 3ro de secundaria, 2 veces por semana.",
      status: "abierto",
      created_at: daysAgo(2),
    },
  ];

  return { providers, reviews, requests };
}

const g = globalThis as unknown as { __demoStore?: Store };
export const demoStore: Store = (g.__demoStore ??= seed());

let counter = 1000;
export const demoId = (prefix: string) => `${prefix}${++counter}`;
