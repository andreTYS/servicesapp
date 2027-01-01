export type Provider = {
  id: string;
  user_id: string | null;
  name: string;
  phone: string;
  description: string;
  categories: string[];
  districts: string[];
  price_note: string | null;
  /** Ubicación aproximada (~100 m), opcional. */
  lat: number | null;
  lng: number | null;
  created_at: string;
  /** Para la insignia "Responde rápido": ofertas hechas y minutos sumados hasta ofertar. */
  offers_count: number;
  response_minutes_total: number;
  // Calculados
  rating_avg: number;
  rating_count: number;
  /** Pedidos en los que el vecino eligió a este maestro. */
  jobs_count: number;
  /** Distancia al vecino que buscó "cerca de mí" (solo en esa búsqueda). */
  distance_km?: number | null;
};

export type Review = {
  id: string;
  provider_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  comment: string;
  created_at: string;
};

export type RequestStatus = "abierto" | "asignado" | "cerrado";

/** Pedido estilo inDrive: el vecino propone un precio y los maestros ofertan. */
export type ServiceRequest = {
  id: string;
  user_id: string | null;
  name: string;
  category: string;
  district: string;
  description: string;
  /** Precio que propone el vecino, en soles. */
  budget: number;
  status: RequestStatus;
  accepted_offer_id: string | null;
  created_at: string;
};

/** Oferta de un maestro a un pedido (acepta el precio o propone otro). */
export type Offer = {
  id: string;
  request_id: string;
  provider_id: string;
  user_id: string;
  price: number;
  message: string;
  created_at: string;
};

export type OfferWithProvider = Offer & { provider: Provider | null };

export type CurrentUser = {
  id: string;
  name: string;
  /** Celular verificado por WhatsApp (null en modo demo). */
  phone: string | null;
  /** Cómo usa la app: pide servicios o es maestro. */
  role: Role | null;
  /** Falta completar el perfil: nombre, rol o aceptar los términos vigentes. */
  needsProfile: boolean;
};

export type Role = "cliente" | "maestro";

export type ProviderInput = Omit<
  Provider,
  | "id"
  | "user_id"
  | "created_at"
  | "offers_count"
  | "response_minutes_total"
  | "rating_avg"
  | "rating_count"
  | "jobs_count"
  | "distance_km"
>;

export type ReviewInput = Pick<Review, "provider_id" | "author_name" | "rating" | "comment">;

export type RequestInput = Pick<
  ServiceRequest,
  "name" | "category" | "district" | "description" | "budget"
> & { phone: string };

export type OfferInput = Pick<Offer, "request_id" | "provider_id" | "price" | "message">;
