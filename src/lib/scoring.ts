import type {
  GroupPrediction,
  KnockoutPrediction,
  Match,
  Phase,
  PredictionSet,
  ScoreBreakdown,
  SpecialPrediction,
} from "@/types";

// ─── Points table ─────────────────────────────────────────────────────────────

export const POINTS = {
  GROUP_EXACT_SCORE: 5,
  GROUP_CORRECT_RESULT: 3,
  ROUND_OF_32_TEAM: 2,   // picking a team that makes it past Round of 32
  ROUND_OF_16_TEAM: 3,   // Round of 16 (Octavos)
  QUARTER_FINAL_TEAM: 5,
  SEMI_FINAL_TEAM: 8,
  THIRD_PLACE_TEAM: 10,
  FINAL_TEAM: 12,
  FOURTH_PLACE: 15,
  THIRD_PLACE: 15,
  RUNNER_UP: 15,
  CHAMPION: 15,
  TOP_SCORER: 20,
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function matchResult(home: number, away: number): "H" | "D" | "A" {
  if (home > away) return "H";
  if (home === away) return "D";
  return "A";
}

// ─── Group stage scoring ──────────────────────────────────────────────────────

export function scoreGroupPrediction(
  prediction: GroupPrediction,
  match: Match
): { exact: number; result: number } {
  if (match.home_goals == null || match.away_goals == null) {
    return { exact: 0, result: 0 };
  }

  const realHome = match.home_goals;
  const realAway = match.away_goals;
  const predHome = prediction.home_goals;
  const predAway = prediction.away_goals;

  const exactHit = predHome === realHome && predAway === realAway;
  const resultHit = matchResult(predHome, predAway) === matchResult(realHome, realAway);

  if (exactHit) {
    return {
      exact: POINTS.GROUP_EXACT_SCORE,
      result: POINTS.GROUP_CORRECT_RESULT,
    };
  }

  return {
    exact: 0,
    result: resultHit ? POINTS.GROUP_CORRECT_RESULT : 0,
  };
}

// ─── Knockout team scoring ────────────────────────────────────────────────────

const KNOCKOUT_POINTS: Record<Phase, number> = {
  group: 0,
  round_of_32: POINTS.ROUND_OF_32_TEAM,
  round_of_16: POINTS.ROUND_OF_16_TEAM,
  quarter_final: POINTS.QUARTER_FINAL_TEAM,
  semi_final: POINTS.SEMI_FINAL_TEAM,
  third_place: POINTS.THIRD_PLACE_TEAM,
  final: POINTS.FINAL_TEAM,
};

export function scoreKnockoutPredictions(
  predictions: KnockoutPrediction[],
  actualTeamsByPhase: Partial<Record<Phase, string[]>>
): Partial<Record<Phase, number>> {
  const scores: Partial<Record<Phase, number>> = {};

  for (const pred of predictions) {
    const actual = actualTeamsByPhase[pred.phase] ?? [];
    const hit = actual.includes(pred.team);
    if (hit) {
      scores[pred.phase] = (scores[pred.phase] ?? 0) + KNOCKOUT_POINTS[pred.phase];
    }
  }

  return scores;
}

// ─── Special predictions scoring ─────────────────────────────────────────────

export function scoreSpecialPredictions(
  prediction: SpecialPrediction,
  actual: SpecialPrediction & { top_scorer: string }
): {
  champion: number;
  runner_up: number;
  third: number;
  fourth: number;
  top_scorer: number;
} {
  return {
    champion: prediction.champion === actual.champion ? POINTS.CHAMPION : 0,
    runner_up: prediction.runner_up === actual.runner_up ? POINTS.RUNNER_UP : 0,
    third: prediction.third === actual.third ? POINTS.THIRD_PLACE : 0,
    fourth: prediction.fourth === actual.fourth ? POINTS.FOURTH_PLACE : 0,
    top_scorer: prediction.top_scorer === actual.top_scorer ? POINTS.TOP_SCORER : 0,
  };
}

// ─── Full prediction set scoring ──────────────────────────────────────────────

export interface ActualResults {
  matches: Match[];
  teamsByPhase: Partial<Record<Phase, string[]>>;
  special: SpecialPrediction & { top_scorer: string };
}

export function scorePredictionSet(
  set: PredictionSet,
  actual: ActualResults
): ScoreBreakdown {
  // Group stage
  let groupExact = 0;
  let groupResult = 0;
  for (const gp of set.group_predictions) {
    const match = actual.matches.find((m) => m.id === gp.match_id);
    if (!match) continue;
    const { exact, result } = scoreGroupPrediction(gp, match);
    groupExact += exact;
    groupResult += result;
  }

  // Knockout teams
  const knockoutScores = scoreKnockoutPredictions(
    set.knockout_predictions,
    actual.teamsByPhase
  );

  // Special
  const special = scoreSpecialPredictions(set.special, actual.special);

  const total =
    groupExact +
    groupResult +
    (knockoutScores.round_of_32 ?? 0) +
    (knockoutScores.round_of_16 ?? 0) +
    (knockoutScores.quarter_final ?? 0) +
    (knockoutScores.semi_final ?? 0) +
    (knockoutScores.third_place ?? 0) +
    (knockoutScores.final ?? 0) +
    special.champion +
    special.runner_up +
    special.third +
    special.fourth +
    special.top_scorer;

  return {
    group_exact: groupExact,
    group_result: groupResult,
    round_of_32: knockoutScores.round_of_32 ?? 0,
    round_of_16: knockoutScores.round_of_16 ?? 0,
    quarter_final: knockoutScores.quarter_final ?? 0,
    semi_final: knockoutScores.semi_final ?? 0,
    third_place: knockoutScores.third_place ?? 0,
    final_teams: knockoutScores.final ?? 0,
    fourth: special.fourth,
    third: special.third,
    runner_up: special.runner_up,
    champion: special.champion,
    top_scorer: special.top_scorer,
    total,
  };
}

// ─── Prize distribution ───────────────────────────────────────────────────────

export function calcPrizes(
  totalPot: number,
  first: string[],
  second: string[]
): { first: number; second: number } {
  const firstPrize = Math.floor(totalPot * 0.7);
  const secondPrize = Math.floor(totalPot * 0.3);

  if (first.length > 1) {
    // Tie at 1st: split entire pot equally, no 2nd prize
    return {
      first: Math.floor(totalPot / first.length),
      second: 0,
    };
  }

  if (second.length > 1) {
    return {
      first: firstPrize,
      second: Math.floor(secondPrize / second.length),
    };
  }

  return { first: firstPrize, second: secondPrize };
}
