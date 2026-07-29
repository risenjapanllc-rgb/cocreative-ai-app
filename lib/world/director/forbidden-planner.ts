export type PlannedForbidden = string[];

type PlanForbiddenInput = {
  extraRules?: string[];
};

export function planForbidden(
  input: PlanForbiddenInput = {}
): PlannedForbidden {
  const extraRules = Array.isArray(input.extraRules)
    ? input.extraRules.filter(
        (value): value is string =>
          typeof value === "string" &&
          value.trim().length > 0
      )
    : [];

  return [
    "do not invent new story elements",
    "do not add religious clichés",
    "do not add fantasy glow",
    "do not make the scene theatrical",
    "do not turn the subject into a heroic icon",
    ...extraRules,
  ];
}