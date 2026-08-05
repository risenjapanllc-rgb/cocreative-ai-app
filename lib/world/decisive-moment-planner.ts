import type {
  SceneTimeline,
  TimelineMoment,
} from "./build-scene-timeline";

export type DecisiveMoment = {
  id: string;

  title: string;

  description: string;

  /*
    この候補Beatを構成する、
    元Timeline MomentのID。
  */
  sourceMomentIds: string[];

  /*
    元Timeline上の開始位置と終了位置。
  */
  sourceStartIndex: number;
  sourceEndIndex: number;

  emotionalWeight: number;

  visualWeight: number;

  narrativeWeight: number;

  score: number;

  /*
    Evaluatorによる分類。
    評価前は存在しなくてよい。
  */
  reason?: string;
};

export type DecisiveMomentPlan = {
  moments: DecisiveMoment[];
};

export type BuildInput = {
  timeline: SceneTimeline;

  /*
    連続する何Momentまでを
    一つの候補Beatに含めるか。

    1:
    単独Momentのみ

    2:
    単独＋隣接2Moment

    3:
    単独＋隣接2〜3Moment
  */
  maxBeatSize?: number;
};

function cleanText(
  value: unknown
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function removeEmptyValues(
  values: string[]
): string[] {
  return Array.from(
    new Set(
      values
        .map(cleanText)
        .filter(Boolean)
    )
  );
}

function clamp(
  value: number,
  min: number,
  max: number
): number {
  return Math.min(
    Math.max(value, min),
    max
  );
}

function buildBeatTitle(
  moments: TimelineMoment[]
): string {
  const titles =
    removeEmptyValues(
      moments.map(
        (moment) =>
          cleanText(moment.title)
      )
    );

  if (titles.length > 0) {
    return titles.join(" → ");
  }

  return "Decisive moment";
}

function buildBeatDescription(
  moments: TimelineMoment[]
): string {
  const descriptions =
    removeEmptyValues(
      moments.map(
        (moment) =>
          cleanText(
            moment.description
          ) ||
          cleanText(
            moment.title
          )
      )
    );

  return descriptions.join(" → ");
}

function buildCandidate(
  moments: TimelineMoment[],
  startIndex: number,
  endIndex: number
): DecisiveMoment {
  const sourceMomentIds =
    moments.map(
      (moment) => moment.id
    );

  return {
    id:
      `beat_${startIndex + 1}_${endIndex + 1}`,

    title:
      buildBeatTitle(moments),

    description:
      buildBeatDescription(moments),

    sourceMomentIds,

    sourceStartIndex:
      startIndex,

    sourceEndIndex:
      endIndex,

    /*
      Evaluator評価前の初期値。
    */
    emotionalWeight: 50,

    visualWeight: 50,

    narrativeWeight: 50,

    score: 50,
  };
}

export function buildDecisiveMomentPlan({
  timeline,
  maxBeatSize = 3,
}: BuildInput): DecisiveMomentPlan {
  const timelineMoments =
    Array.isArray(timeline.moments)
      ? timeline.moments
      : [];

  if (
    timelineMoments.length === 0
  ) {
    return {
      moments: [],
    };
  }

  const safeMaxBeatSize =
    clamp(
      Math.round(maxBeatSize),
      1,
      3
    );

  const candidates:
    DecisiveMoment[] = [];

  /*
    例:

    Timeline:
    A → B → C → D

    候補:
    A
    B
    C
    D

    A→B
    B→C
    C→D

    A→B→C
    B→C→D

    GPTまたはEvaluatorが、
    どのまとまりが最も映画的なBeatかを評価する。
  */
  for (
    let startIndex = 0;
    startIndex <
    timelineMoments.length;
    startIndex += 1
  ) {
    for (
      let beatSize = 1;
      beatSize <= safeMaxBeatSize;
      beatSize += 1
    ) {
      const endIndex =
        startIndex +
        beatSize -
        1;

      if (
        endIndex >=
        timelineMoments.length
      ) {
        break;
      }

      const sourceMoments =
        timelineMoments.slice(
          startIndex,
          endIndex + 1
        );

      candidates.push(
        buildCandidate(
          sourceMoments,
          startIndex,
          endIndex
        )
      );
    }
  }

  return {
    moments: candidates,
  };
}