// ─── Participants ───────────────────────────────────────────────────────────

export interface Participant {
  id: string;
  name: string;
  email: string;
  whatsapp: string;
  registration_token: string;
  payment_status: "pending" | "confirmed" | "rejected";
  payment_reference?: string;
  created_at: string;
}

// ─── Matches ─────────────────────────────────────────────────────────────────

export type Phase =
  | "group"
  | "round_of_32"
  | "round_of_16"
  | "quarter_final"
  | "semi_final"
  | "third_place"
  | "final";

export interface Match {
  id: string;
  phase: Phase;
  group?: string; // "A" | "B" | ... | "L"
  match_number: number;
  home_team: string;
  away_team: string;
  home_team_code: string;
  away_team_code: string;
  scheduled_at: string;
  venue: string;
  city: string;
  home_goals?: number | null;
  away_goals?: number | null;
  result_locked: boolean; // true once real result entered
}

// ─── Predictions ─────────────────────────────────────────────────────────────

export interface GroupPrediction {
  match_id: string;
  home_goals: number;
  away_goals: number;
}

export interface KnockoutPrediction {
  phase: Phase;
  slot: number; // position in bracket (1..N)
  team: string;
}

export interface SpecialPrediction {
  champion: string;
  runner_up: string;
  third: string;
  fourth: string;
  top_scorer: string;
}

export interface PredictionSet {
  id: string;
  participant_id: string;
  group_predictions: GroupPrediction[];
  knockout_predictions: KnockoutPrediction[];
  special: SpecialPrediction;
  submitted_at?: string;
  is_locked: boolean; // locked once group stage starts
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

export interface ScoreBreakdown {
  group_exact: number;
  group_result: number;
  round_of_32: number;
  round_of_16: number;
  quarter_final: number;
  semi_final: number;
  third_place: number;
  final_teams: number;
  fourth: number;
  third: number;
  runner_up: number;
  champion: number;
  top_scorer: number;
  total: number;
}

export interface LeaderboardEntry {
  rank: number;
  participant_id: string;
  name: string;
  score: ScoreBreakdown;
  prize_eligible: boolean;
}

// ─── Actual results ───────────────────────────────────────────────────────────

export interface ActualResults {
  matches: Match[];
  teamsByPhase: Partial<Record<Phase, string[]>>;
  special: {
    champion: string;
    runner_up: string;
    third: string;
    fourth: string;
    top_scorer: string;
  };
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export interface TournamentConfig {
  predictions_locked: boolean; // true when group stage kicks off
  group_stage_start: string;
  registration_open: boolean;
  min_participants: number;
  entry_fee_cop: number;
  bank_account: string;
  account_holder: string;
  contact_email: string;
}
