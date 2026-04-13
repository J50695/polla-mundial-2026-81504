import type { Match, Phase } from "@/types";

// FIFA World Cup 2026 — USA / Mexico / Canada
// 48 teams, 12 groups of 4, then knockout from R16 onward
// Official group draw TBD — using confirmed groups where available,
// placeholders ("TBD") for unannounced slots.

export const WC2026_GROUPS: Record<string, string[]> = {
  A: ["Mexico", "South Africa", "South Korea", "Czech Republic"],
  B: ["Canada", "Bosnia and Herzegovina", "Qatar", "Switzerland"],
  C: ["Brazil", "Morocco", "Haiti", "Scotland"],
  D: ["USA", "Paraguay", "Australia", "Turkey"],
  E: ["Germany", "Ecuador", "Ivory Coast", "Curaçao"],
  F: ["Netherlands", "Japan", "Sweden", "Tunisia"],
  G: ["Belgium", "Egypt", "Iran", "New Zealand"],
  H: ["Spain", "Uruguay", "Saudi Arabia", "Cape Verde"],
  I: ["France", "Senegal", "Norway", "Iraq"],
  J: ["Argentina", "Austria", "Algeria", "Jordan"],
  K: ["Portugal", "Colombia", "DR Congo", "Uzbekistan"],
  L: ["England", "Croatia", "Ghana", "Panama"],
};

export const TEAM_FLAGS: Record<string, string> = {
  // Group A
  Mexico: "🇲🇽",
  "South Africa": "🇿🇦",
  "South Korea": "🇰🇷",
  "Czech Republic": "🇨🇿",
  // Group B
  Canada: "🇨🇦",
  "Bosnia and Herzegovina": "🇧🇦",
  Qatar: "🇶🇦",
  Switzerland: "🇨🇭",
  // Group C
  Brazil: "🇧🇷",
  Morocco: "🇲🇦",
  Haiti: "🇭🇹",
  Scotland: "🏴󠁧󠁢󠁳󠁣󠁴󠁿",
  // Group D
  USA: "🇺🇸",
  Paraguay: "🇵🇾",
  Australia: "🇦🇺",
  Turkey: "🇹🇷",
  // Group E
  Germany: "🇩🇪",
  Ecuador: "🇪🇨",
  "Ivory Coast": "🇨🇮",
  "Curaçao": "🇨🇼",
  // Group F
  Netherlands: "🇳🇱",
  Japan: "🇯🇵",
  Sweden: "🇸🇪",
  Tunisia: "🇹🇳",
  // Group G
  Belgium: "🇧🇪",
  Egypt: "🇪🇬",
  Iran: "🇮🇷",
  "New Zealand": "🇳🇿",
  // Group H
  Spain: "🇪🇸",
  Uruguay: "🇺🇾",
  "Saudi Arabia": "🇸🇦",
  "Cape Verde": "🇨🇻",
  // Group I
  France: "🇫🇷",
  Senegal: "🇸🇳",
  Norway: "🇳🇴",
  Iraq: "🇮🇶",
  // Group J
  Argentina: "🇦🇷",
  Austria: "🇦🇹",
  Algeria: "🇩🇿",
  Jordan: "🇯🇴",
  // Group K
  Portugal: "🇵🇹",
  Colombia: "🇨🇴",
  "DR Congo": "🇨🇩",
  Uzbekistan: "🇺🇿",
  // Group L
  England: "🏴󠁧󠁢󠁥󠁮󠁧󠁿",
  Croatia: "🇭🇷",
  Ghana: "🇬🇭",
  Panama: "🇵🇦",
};

// All 48 qualified teams — confirmed from official WC2026 draw
export const ALL_TEAMS: string[] = [
  // Group A
  "Mexico", "South Africa", "South Korea", "Czech Republic",
  // Group B
  "Canada", "Bosnia and Herzegovina", "Qatar", "Switzerland",
  // Group C
  "Brazil", "Morocco", "Haiti", "Scotland",
  // Group D
  "USA", "Paraguay", "Australia", "Turkey",
  // Group E
  "Germany", "Ecuador", "Ivory Coast", "Curaçao",
  // Group F
  "Netherlands", "Japan", "Sweden", "Tunisia",
  // Group G
  "Belgium", "Egypt", "Iran", "New Zealand",
  // Group H
  "Spain", "Uruguay", "Saudi Arabia", "Cape Verde",
  // Group I
  "France", "Senegal", "Norway", "Iraq",
  // Group J
  "Argentina", "Austria", "Algeria", "Jordan",
  // Group K
  "Portugal", "Colombia", "DR Congo", "Uzbekistan",
  // Group L
  "England", "Croatia", "Ghana", "Panama",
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

  // WC2026 has 48 teams → 32 advance from groups → full expanded knockout bracket
  const phases: { phase: Phase; count: number; startDate: string; label: string }[] = [
    { phase: "round_of_32", count: 16, startDate: "2026-06-28", label: "R32" }, // 16 matches, Jun 28–Jul 3
    { phase: "round_of_16", count: 8,  startDate: "2026-07-04", label: "R16" }, // 8 matches,  Jul 4–7
    { phase: "quarter_final", count: 4, startDate: "2026-07-09", label: "QF" }, // 4 matches,  Jul 9–11
    { phase: "semi_final", count: 2,   startDate: "2026-07-14", label: "SF" },  // 2 matches,  Jul 14–15
    { phase: "third_place", count: 1,  startDate: "2026-07-18", label: "3P" },  // Jul 18
    { phase: "final", count: 1,        startDate: "2026-07-19", label: "F" },   // Jul 19 MetLife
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
  round_of_32: "Ronda de 32",
  round_of_16: "Octavos de Final",
  quarter_final: "Cuartos de Final",
  semi_final: "Semifinales",
  third_place: "Tercer Puesto",
  final: "Gran Final",
};
