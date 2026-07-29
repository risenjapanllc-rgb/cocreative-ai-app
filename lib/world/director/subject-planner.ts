export type PlannedSubject = {
  primary: string;
  focus: string;
};

type SubjectPlannerInput = {
  mustShow?: string[];
  eventTitle?: string;
};

export function planSubject({
  mustShow = [],
  eventTitle = "",
}: SubjectPlannerInput): PlannedSubject {
  const primary =
  (
    mustShow.find(
      (item) =>
        item.includes("祖母") ||
        item.includes("私")
    ) ??
    mustShow[0] ??
    eventTitle
  ) || "the central witness";

  const focus =
    mustShow.length > 0
      ? mustShow.join(", ")
      : primary;

  return {
    primary,
    focus,
  };
}