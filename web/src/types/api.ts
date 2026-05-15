// Response types matching api/app/schemas/*.py exactly.

export interface User {
  id: number;
  username: string;
  email: string;
  is_admin: boolean;
  is_super_admin: boolean;
  is_active: boolean;
  created_at: string | null;
}

export interface AuthResponse {
  user: User;
  access_token: string;
  token_type: string;
}

// ---- Scan ----

export interface Analysis {
  id: number;
  user_id: number;
  image_filename: string;
  condition: string;
  confidence: number;
  created_at: string | null;
}

export interface ConditionScore {
  name: string;
  confidence: number;
}

export interface TreatmentInfo {
  display_name: string;
  treatment: string;
  summary: string[];
}

export interface QualityMetrics {
  skin_ratio: number;
  blur_score: number;
  brightness: number;
}

export type ConfidenceTier = "abstain" | "confident";

export interface ScanUploadResponse {
  analysis: Analysis;
  all_conditions: ConditionScore[];
  treatment: TreatmentInfo;
  treatment_key: string;
  confidence_tier: ConfidenceTier;
  margin: number;
  entropy: number;
  quality_metrics: QualityMetrics;
}

export interface SkinTypeRef {
  id: number;
  name: string;
  description?: string | null;
}

export interface ProductRef {
  id: number;
  name: string;
  description?: string | null;
  image_filename?: string | null;
  skin_type_id: number;
}

export interface IngredientRef {
  id: number;
  name: string;
  description?: string | null;
  skin_type_id: number;
}

export interface ScanResultResponse {
  analysis: Analysis;
  all_conditions: ConditionScore[];
  treatment: TreatmentInfo;
  treatment_key: string;
  confidence_tier: ConfidenceTier;
  // Optional on /scan/result/{id} because legacy rows (Phase 2C and earlier)
  // have NULL margin/entropy/quality_metrics_json columns.
  margin?: number | null;
  entropy?: number | null;
  quality_metrics?: QualityMetrics | null;
  skin_type: SkinTypeRef | null;
  products: ProductRef[];
  ingredients: IngredientRef[];
}


// ---- Quiz ----

export interface QuizQuestion {
  id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_answer: string;
  order: number;
}

export interface QuizResult {
  id: number;
  user_id: number;
  skin_type_result: string;
  recommendations_text: string | null;
  created_at: string | null;
}

// ---- Recommendation ----

export interface RecommendationsResponse {
  skin_type: SkinTypeRef;
  ingredients: IngredientRef[];
  products: ProductRef[];
  tips: string[];
}

// ---- Blog ----

export interface BlogAuthor {
  id: number;
  username: string;
}

export interface BlogPost {
  id: number;
  title: string;
  content: string;
  featured_image: string | null;
  author_id: number;
  author: BlogAuthor | null;
  created_at: string | null;
  updated_at: string | null;
}
