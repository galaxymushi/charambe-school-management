export type GradeInfo = { grade: string; points: number; remark: string };

const GRADE_BANDS: { min: number; max: number; grade: string; points: number; remark: string }[] = [
  { min: 75, max: 100, grade: "A", points: 1, remark: "Excellent" },
  { min: 65, max: 74, grade: "B", points: 2, remark: "Very good" },
  { min: 45, max: 64, grade: "C", points: 3, remark: "Good" },
  { min: 30, max: 44, grade: "D", points: 4, remark: "Satisfactory" },
  { min: 0, max: 29, grade: "F", points: 5, remark: "Fail" },
];

export function gradeFor(mark: number | null): GradeInfo | null {
  if (mark === null || mark === undefined) return null;
  const band = GRADE_BANDS.find((b) => mark >= b.min && mark <= b.max);
  if (!band) return null;
  return { grade: band.grade, points: band.points, remark: band.remark };
}

export function divisionFor(pointsSum: number, subjectCount: number): string {
  if (subjectCount < 7) return "Incomplete";
  if (pointsSum >= 7 && pointsSum <= 17) return "Division I";
  if (pointsSum >= 18 && pointsSum <= 21) return "Division II";
  if (pointsSum >= 22 && pointsSum <= 25) return "Division III";
  if (pointsSum >= 26 && pointsSum <= 33) return "Division IV";
  if (pointsSum >= 34 && pointsSum <= 35) return "Division 0";
  return "Incomplete";
}

export function classPosition(sortedScores: number[], score: number): number {
  // returns 1-based position with ties sharing and next skipped
  const idx = sortedScores.indexOf(score);
  // count how many strictly greater
  const greater = sortedScores.filter((s) => s > score).length;
  return greater + 1;
}