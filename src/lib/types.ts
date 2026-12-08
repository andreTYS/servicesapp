export type Provider = {
  id: string;
  user_id: string | null;
  name: string;
  phone: string;
  description: string;
  categories: string[];
  districts: string[];
  price_note: string | null;
  created_at: string;
  // Calculados
  rating_avg: number;
  rating_count: number;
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

export type ServiceRequest = {
  id: string;
  user_id: string | null;
  name: string;
  phone: string;
  category: string;
  district: string;
  description: string;
  status: "abierto" | "cerrado";
  created_at: string;
};

export type CurrentUser = { id: string; name: string; email: string | null };

export type ProviderInput = Omit<
  Provider,
  "id" | "user_id" | "created_at" | "rating_avg" | "rating_count"
>;

export type ReviewInput = Pick<Review, "provider_id" | "author_name" | "rating" | "comment">;

export type RequestInput = Pick<
  ServiceRequest,
  "name" | "phone" | "category" | "district" | "description"
>;
