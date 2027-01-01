import "server-only";
import type { Offer, Provider, Review, ServiceRequest } from "./types";

// Datos de ejemplo para el "modo demo" (sin base de datos). Se guardan en memoria
// y se pierden al reiniciar el servidor. Los nombres son ficticios.

type Store = {
  providers: Omit<
    Provider,
    "rating_avg" | "rating_count" | "jobs_count" | "offers_count" | "response_minutes_total"
  >[];
  reviews: Review[];
  requests: ServiceRequest[];
  /** Celular de cada pedido: solo lo ven el dueño y el maestro elegido. */
  contacts: Record<string, string>;
  offers: Offer[];
};

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000).toISOString();

/** Usuario fijo del modo demo (ver auth.ts). */
const DEMO_USER_ID = "demo-user";

function seed(): Store {
  const providers: Store["providers"] = [
    {
      id: "p1",
      lat: -17.195,
      lng: -70.935,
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
      lat: -17.207,
      lng: -70.921,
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
      lat: -17.182,
      lng: -70.9,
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
      lat: -17.176,
      lng: -70.943,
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
      lat: -17.64,
      lng: -71.338,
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
      lat: -17.189,
      lng: -70.928,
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
      lat: -17.617,
      lng: -71.343,
      user_id: "seed-7",
      name: "Cerrajería El Rápido",
      phone: "900000007",
      description: "Apertura de puertas, cambio de chapas, duplicado de llaves. 24 horas.",
      categories: ["cerrajeria"],
      districts: ["Ilo", "Pacocha"],
      price_note: null,
      created_at: daysAgo(5),
    },
    {
      id: "p8",
      lat: -17.2,
      lng: -70.94,
      user_id: "seed-8",
      name: "Edwin Ccama",
      phone: "900000008",
      description: "Gasfitero y electricista. Instalación de termas, bombas de agua y tableros.",
      categories: ["gasfiteria", "electricidad"],
      districts: ["Moquegua (Cercado)", "San Antonio", "Chen Chen"],
      price_note: null,
      created_at: daysAgo(3),
    },
    {
      id: "p9",
      lat: null,
      lng: null,
      user_id: "seed-9",
      name: "Hugo Coaquira",
      phone: "900000009",
      description: "Desatoros, cambio de caños y reparación de tanques de agua. Trabajo garantizado.",
      categories: ["gasfiteria"],
      districts: ["Moquegua (Cercado)", "Samegua"],
      price_note: null,
      created_at: daysAgo(15),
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
      // Pedido del usuario demo, con ofertas para probar "Aceptar".
      id: "q0",
      user_id: DEMO_USER_ID,
      name: "Vecino de prueba",
      category: "gasfiteria",
      district: "Moquegua (Cercado)",
      description: "Gotea el caño de la cocina y el lavadero no desagua bien.",
      budget: 60,
      status: "abierto",
      accepted_offer_id: null,
      created_at: minutesAgo(25),
    },
    {
      id: "q1",
      user_id: "seed-q1",
      name: "Patricia",
      category: "gasfiteria",
      district: "Samegua",
      description: "Se rompió la tubería del baño y sale agua. Necesito a alguien hoy.",
      budget: 80,
      status: "abierto",
      accepted_offer_id: null,
      created_at: daysAgo(0),
    },
    {
      id: "q2",
      user_id: "seed-q2",
      name: "Raúl",
      category: "pintura",
      district: "Moquegua (Cercado)",
      description: "Pintar fachada de casa de 2 pisos. Busco presupuesto.",
      budget: 600,
      status: "abierto",
      accepted_offer_id: null,
      created_at: daysAgo(1),
    },
    {
      id: "q3",
      user_id: "seed-q3",
      name: "Sofía",
      category: "clases",
      district: "Ilo",
      description: "Profesor(a) de matemática para alumno de 3ro de secundaria, 2 veces por semana.",
      budget: 40,
      status: "abierto",
      accepted_offer_id: null,
      created_at: daysAgo(2),
    },
    // Trabajos ya hechos (cerrados): dan la insignia de "veces contratado".
    ...[
      ["q4", "p1", "Lucía", 70, 20],
      ["q5", "p1", "Mario", 120, 12],
      ["q6", "p2", "Teresa", 90, 8],
    ].map(([id, , name, budget, d]): ServiceRequest => ({
      id: id as string,
      user_id: `seed-${id}`,
      name: name as string,
      category: "gasfiteria",
      district: "Moquegua (Cercado)",
      description: "Trabajo terminado (dato de ejemplo).",
      budget: budget as number,
      status: "cerrado",
      accepted_offer_id: `o-${id}`,
      created_at: daysAgo(d as number),
    })),
  ];

  const contacts: Store["contacts"] = {
    q0: "900000010",
    q1: "900000011",
    q2: "900000012",
    q3: "900000013",
  };

  const o = (id: string, request_id: string, provider_id: string, price: number, message: string, mins: number): Offer => ({
    id,
    request_id,
    provider_id,
    user_id: `seed-${provider_id.slice(1)}`,
    price,
    message,
    created_at: minutesAgo(mins),
  });

  const offers: Offer[] = [
    o("o1", "q0", "p8", 60, "Acepto tu precio. Puedo ir en 30 minutos.", 18),
    o("o2", "q0", "p1", 70, "Voy hoy a las 4 pm. Llevo repuestos por si hay que cambiar el caño.", 12),
    o("o3", "q0", "p9", 55, "Lo veo mañana temprano, 8 am.", 5),
    o("o4", "q1", "p1", 90, "Voy de inmediato, llevo tubos y pegamento.", 40),
    ...requests
      .filter((q) => q.accepted_offer_id?.startsWith("o-"))
      .map((q, i) => ({
        ...o(q.accepted_offer_id!, q.id, ["p1", "p1", "p2"][i], q.budget, "", 0),
        // Ofertó 15 minutos después de que salió el pedido.
        created_at: new Date(Date.parse(q.created_at) + 15 * 60_000).toISOString(),
      })),
  ];

  return { providers, reviews, requests, contacts, offers };
}

const g = globalThis as unknown as { __demoStore?: Store };
export const demoStore: Store = (g.__demoStore ??= seed());

let counter = 1000;
export const demoId = (prefix: string) => `${prefix}${++counter}`;
