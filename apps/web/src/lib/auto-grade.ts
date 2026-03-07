/**
 * Auto-grading (requirements 6.3). Runs when assignment has autoTestCases.
 * Stub: returns a placeholder score when test cases exist; full execution can use Judge0 later.
 */
export type AutoTestCase = {
  input?: string;
  expectedOutput?: string;
  expected?: unknown;
};

/**
 * Run auto-grading if assignment has autoTestCases. Returns score (0–maxPoints) or null.
 * Currently a stub: when autoTestCases is a non-empty array, returns a placeholder score.
 */
export function runAutoGrade(params: {
  autoTestCases: unknown;
  maxPoints: number;
  /** Submitted content (e.g. project code or quiz answers) - not yet used in stub */
  content?: unknown;
}): number | null {
  const { autoTestCases, maxPoints } = params;
  if (!autoTestCases || !Array.isArray(autoTestCases) || autoTestCases.length === 0) {
    return null;
  }
  // Stub: no code execution for safety. Return a placeholder when tests exist.
  // In production you would run student code in a sandbox and compare outputs.
  const placeholderScore = Math.round(maxPoints * 0.7);
  return Math.min(maxPoints, Math.max(0, placeholderScore));
}
