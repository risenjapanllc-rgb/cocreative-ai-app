import type {
  TimelineMoment,
} from "./build-scene-timeline";

export type DecisiveBeat = {
  exactMoment: string;

  actions: string[];

  dialogue: string[];

  expressions: string[];

  stopBefore: string[];

  impossibleConditions: string[];
};

type BuildInput = {
  moments: TimelineMoment[];

  /*
    Character Bible等から追加される
    確認済みの不可能条件。
  */
  impossibleConditions?: string[];

  /*
    Visual Extraction等から追加される
    確認済み表情。
  */
  expressions?: string[];
};

function unique(values: string[]): string[] {
  return Array.from(
    new Set(
      values
        .map((v) => v.trim())
        .filter((v) => v.length > 0)
    )
  );
}

export function assembleDecisiveBeat({
  moments,
  impossibleConditions = [],
  expressions = [],
}: BuildInput): DecisiveBeat {
  const actions = unique(
    moments.flatMap(
      (moment) => moment.visibleAction
    )
  );

  const dialogue = unique(
    moments.flatMap(
      (moment) =>
        moment.visibleDialogue ?? []
    )
  );

  const stopBefore = unique(
    moments.flatMap(
      (moment) => moment.mustNotYet
    )
  );

  const exactMoment =
    actions.join(" → ");

  return {
    exactMoment,

    actions,

    dialogue,

    expressions: unique(
      expressions
    ),

    stopBefore,

    impossibleConditions: unique(
      impossibleConditions
    ),
  };
}