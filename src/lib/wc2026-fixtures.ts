import type { Match, Phase } from "@/types";

// FIFA World Cup 2026 — USA / Mexico / Canada
// 48 teams, 12 groups of 4, then knockout from R16 onward
// Official group draw TBD — using confirmed groups where available,
// placeholders ("TBD") for unannounced slots.

export const WC2026_GROUPS: Record<string, string[]> = {
  A: ["Mexico", "TBD-A2", "TBD-A3", "TBD-A4"],
  B: ["USA", "TBD-B2", "TBD-B3", "TBD-B4"],
  C: ["Canada", "TBD-C2", "TBD-C3", "TBD-C4"],
  D: ["Argentina", "TBD-D2", "TBD-D3", "TBD-D4"],
  E: ["Brazil", "TBD-E2", "TBD-E3", "TBD-E4"],
  F: ["France", "TBD-F2", "TBD-F3", "TBD-F4"],
  G: ["Spain", "TBD-G2", "TBD-G3", "TBD-G4"],
  H: ["England", "TBD-H2", "TBD-H3", "TBD-H4"],
  I: ["Portugal", "Colombia", "TBD-I3", "TBD-I4"],
  J: ["Germany", "TBD-J2", "TBD-J3", "TBD-J4"],
  K: ["Netherlands", "TBD-K2", "TBD-K3", "TBD-K4"],
  L: ["Uruguay", "TBD-L2", "TBD-L3", "TBD-L4"],
};

export const TEAM_FLAGS: Record<string, string> = {
  Mexico: "🇲🇽",
  USA: "🇺🇸",
  Canada: "🇨🇦",
  Argentina: "🇦🇷",
  Brazil: "🇧🇷",
  France: "🇫🇷",
  Spain: "🇪🇸",
  England: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  Portugal: "🇵🇹",
  Colombia: "🇨🇴",
  Germany: "🇩🇪",
  Netherlands: "🇳🇱",
  Uruguay: "🇺🇾",
  // add more as the draw is confirmed
};

// All 48 qualified teams (update once draw is confirmed June 2025)
export const ALL_TEAMS: string[] = [
  "Argentina", "Brazil", "France", "Spain", "England", "Portugal",
  "Germany", "Netherlands", "Belgium", "Croatia", "Italy", "Switzerland",
  "Denmark", "Austria", "Turkey", "Poland", "USA", "Mexico", "Canada",
  "Ecuador", "Colombia", "Uruguay", "Chile", "Venezuela", "Bolivia",
  "Peru", "Paraguay", "Morocco", "Senegal", "Nigeria", "Egypt", "Ghana",
  "Cameroon", "Tunisia", "South Africa", "Algeria", "Japan", "South Korea",
  "Australia", "Iran", "Saudi Arabia", "Qatar", "Iraq", "New Zealand",
  "Panama", "Costa Rica", "Honduras", "Jamaica",
];

// ─── Group stage fixtures ─────────────────────────────────────────────────────
// Dates are approximate — FIFA schedule to be confirmed.
// Format: YYYY-MM-DDTHH:MM:SS-05:00 (Eastern Time for US venues)

function buildGroupFixtures(): Omit<Match, "home_goals" | "away_goals" | "result_locked">[] {
  const fixtures: Omit<Match, "home_goals" | "away_goals" | "result_locked">[] = [];
  let matchNumber = 1;

  const groupStartDates: Record<string, string> = {
    A: "2026-06-11", B: "2026-06-11", C: "2026-06-12", D: "2026-06-12",
    E: "2026-06-13", F: "2026-06-13", G: "2026-06-14", H: "2026-06-14",
    I: "2026-06-15", J: "2026-06-15", K: "2026-06-16", L: "2026-06-16",
  };

  const venues: Record<string, { venue: string; city: string }> = {
    A: { venue: "Estadio Azteca", city: "Mexico City, MEX" },
    B: { venue: "SoFi Stadium", city: "Los Angeles, USA" },
    C: { venue: "BC Place", city: "Vancouver, CAN" },
    D: { venue: "MetLife Stadium", city: "New York, USA" },
    E: { venue: "AT&T Stadium", city: "Dallas, USA" },
    F: { venue: "Levi's Stadium", city: "San Francisco, USA" },
    G: { venue: "Hard Rock Stadium", city: "Miami, USA" },
    H: { venue: "Gillette Stadium", city: "Boston, USA" },
    I: { venue: "Mercedes-Benz Stadium", city: "Atlanta, USA" },
    J: { venue: "Arrowhead Stadium", city: "Kansas City, USA" },
    K: { venue: "Estadio BBVA", city: "Monterrey, MEX" },
    L: { venue: "BMO Field", city: "Toronto, CAN" },
  };

  for (const [group, teams] of Object.entries(WC2026_GROUPS)) {
    const [t1, t2, t3, t4] = teams;
    const baseDate = groupStartDates[group];
    const { venue, city } = venues[group];

    const matchups = [
      [t1, t2, 0], [t3, t4, 1],
      [t1, t3, 7], [t2, t4, 7],
      [t1, t4, 14], [t2, t3, 14],
    ] as [string, string, number][];

    for (const [home, away, dayOffset] of matchups) {
      const date = new Date(baseDate);
      date.setDate(date.getDate() + dayOffset);
      fixtures.push({
        id: `group-${group}-${matchNumber}`,
        phase: "group",
        group,
        match_number: matchNumber++,
        home_team: home,
        away_team: away,
        home_team_code: home.substring(0, 3).toUpperCase(),
        away_team_code: away.substring(0, 3).toUpperCase(),
        scheduled_at: date.toISOString(),
        venue,
        city,
      });
    }
  }

  return fixtures;
}

// ─── Knockout placeholders ────────────────────────────────────────────────────

function buildKnockoutPlaceholders(): Omit<Match, "home_goals" | "away_goals" | "result_locked">[] {
  const knockout: Omit<Match, "home_goals" | "away_goals" | "result_locked">[] = [];

  const phases: { phase: Phase; count: number; startDate: string; label: string }[] = [
    { phase: "round_of_16", count: 8, startDate: "2026-07-02", label: "R16" },
    { phase: "quarter_final", count: 4, startDate: "2026-07-10", label: "QF" },
    { phase: "semi_final", count: 2, startDate: "2026-07-14", label: "SF" },
    { phase: "third_place", count: 1, startDate: "2026-07-18", label: "3P" },
    { phase: "final", count: 1, startDate: "2026-07-19", label: "F" },
  ];

  let matchNumber = 73; // group stage has 72 matches (12 groups × 6)

  for (const { phase, count, startDate, label } of phases) {
    for (let i = 1; i <= count; i++) {
      const date = new Date(startDate);
      date.setDate(date.getDate() + Math.floor((i - 1) / 2));
      knockout.push({
        id: `${phase}-${i}`,
        phase,
        match_number: matchNumber++,
        home_team: `${label}-Home-${i}`,
        away_team: `${label}-Away-${i}`,
        home_team_code: "TBD",
        away_team_code: "TBD",
        scheduled_at: date.toISOString(),
        venue: "TBD",
        city: "TBD",
      });
    }
  }

  return knockout;
}

export const GROUP_FIXTURES = buildGroupFixtures();
export const KNOCKOUT_PLACEHOLDERS = buildKnockoutPlaceholders();
export const ALL_MATCHES: Match[] = [
  ...GROUP_FIXTURES.map((m) => ({ ...m, home_goals: null, away_goals: null, result_locked: false })),
  ...KNOCKOUT_PLACEHOLDERS.map((m) => ({ ...m, home_goals: null, away_goals: null, result_locked: false })),
];

export const PHASE_LABELS: Record<string, string> = {
  group: "Fase de Grupos",
  round_of_16: "Octavos de Final",
  quarter_final: "Cuartos de Final",
  semi_final: "Semifinales",
  third_place: "Tercer Puesto",
  final: "Gran Final",
};
