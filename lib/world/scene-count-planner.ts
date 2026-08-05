import type {
  DecisiveMoment,
  DecisiveMomentPlan,
} from "./decisive-moment-planner";

export type SelectedScene = {
  scene: number;

  momentId: string;

  title: string;

  description: string;

  score: number;

  reason?: string;

  sourceMomentIds: string[];

  sourceStartIndex: number;

  sourceEndIndex: number;
};

export type SceneSelectionPlan = {
  sceneCount: number;

  selectedScenes: SelectedScene[];
};

export type BuildSceneSelectionInput = {
  decisiveMomentPlan: DecisiveMomentPlan;

  /*
    出力する最大シーン数。
    現在は最大4シーン。
  */
  maxScenes?: number;
};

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

function normalizeScore(
  value: number
): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return clamp(
    Math.round(value),
    0,
    100
  );
}

function sortByScore(
  moments: DecisiveMoment[]
): DecisiveMoment[] {
  return moments
    .map((moment, index) => ({
      moment,
      originalIndex: index,
    }))
    .sort((a, b) => {
      const scoreDifference =
        normalizeScore(
          b.moment.score
        ) -
        normalizeScore(
          a.moment.score
        );

      if (scoreDifference !== 0) {
        return scoreDifference;
      }

      /*
        同点の場合は元の時系列順を維持する。
      */
      return (
        a.originalIndex -
        b.originalIndex
      );
    })
    .map(
      ({ moment }) => moment
    );
}

function decideSceneCount(
  moments: DecisiveMoment[],
  maxScenes: number
): number {
  if (moments.length === 0) {
    return 0;
  }

  if (moments.length === 1) {
    return 1;
  }

  const sorted =
    sortByScore(moments);

  const highest =
    normalizeScore(
      sorted[0]?.score ?? 0
    );

  const second =
    normalizeScore(
      sorted[1]?.score ?? 0
    );

  const third =
    normalizeScore(
      sorted[2]?.score ?? 0
    );

  const fourth =
    normalizeScore(
      sorted[3]?.score ?? 0
    );

  const lowest =
    normalizeScore(
      sorted[
        sorted.length - 1
      ]?.score ?? 0
    );

  /*
    全候補が評価前の仮スコアに近い場合は、
    無意味に複数シーンを作らない。
  */
  const scoreRange =
    highest - lowest;

  if (
    highest <= 50 &&
    scoreRange <= 5
  ) {
    return 1;
  }

  let count = 1;

  /*
    2番目の瞬間も十分に重要なら2シーン。
  */
  if (
    second >= 70 &&
    highest - second <= 25
  ) {
    count = 2;
  }

  /*
    3番目も強く、
    2番目との差が小さい場合のみ3シーン。
  */
  if (
    third >= 75 &&
    second - third <= 15
  ) {
    count = 3;
  }

  /*
    4番目まで非常に強い場合のみ4シーン。
  */
  if (
    fourth >= 80 &&
    third - fourth <= 10
  ) {
    count = 4;
  }

  return clamp(
    count,
    1,
    Math.min(
      maxScenes,
      moments.length
    )
  );
}

function restoreChronologicalOrder(
  selected: DecisiveMoment[],
  original: DecisiveMoment[]
): DecisiveMoment[] {
  const originalOrder =
    new Map<string, number>();

  original.forEach(
    (moment, index) => {
      originalOrder.set(
        moment.id,
        index
      );
    }
  );

  return [...selected].sort(
    (a, b) =>
      (
        originalOrder.get(a.id) ??
        Number.MAX_SAFE_INTEGER
      ) -
      (
        originalOrder.get(b.id) ??
        Number.MAX_SAFE_INTEGER
      )
  );
}

export function buildSceneSelectionPlan({
  decisiveMomentPlan,
  maxScenes = 4,
}: BuildSceneSelectionInput): SceneSelectionPlan {
  const moments =
    Array.isArray(
      decisiveMomentPlan.moments
    )
      ? decisiveMomentPlan.moments
      : [];

  if (moments.length === 0) {
    return {
      sceneCount: 0,
      selectedScenes: [],
    };
  }

  const safeMaxScenes =
    clamp(
      Math.round(maxScenes),
      1,
      4
    );

  const sceneCount =
    decideSceneCount(
      moments,
      safeMaxScenes
    );

  /*
    採用判断は重要度順で行う。
  */
  const selectedByImportance =
    sortByScore(moments).slice(
      0,
      sceneCount
    );

  /*
    最終出力は証言の時系列順に戻す。
  */
  const selectedChronologically =
    restoreChronologicalOrder(
      selectedByImportance,
      moments
    );

  return {
    sceneCount,

    selectedScenes:
  selectedChronologically.map(
    (moment, index) => ({
      scene:
        index + 1,

      momentId:
        moment.id,

      title:
        moment.title,

      description:
        moment.description,

      score:
        normalizeScore(
          moment.score
        ),

      reason:
        moment.reason,

      sourceMomentIds:
        moment.sourceMomentIds,

      sourceStartIndex:
        moment.sourceStartIndex,

      sourceEndIndex:
        moment.sourceEndIndex,
    })
  ),
  };
}