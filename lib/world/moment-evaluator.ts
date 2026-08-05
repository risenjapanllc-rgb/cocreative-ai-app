import type {
  DecisiveMoment,
  DecisiveMomentPlan,
} from "./decisive-moment-planner";

export type EvaluatedMomentPlan = {
  moments: DecisiveMoment[];
};

type BuildInput = {
  decisiveMomentPlan: DecisiveMomentPlan;
};

/*
  現在はルールベース。

  将来ここを GPT が評価する。
*/
function evaluateMoment(
  moment: DecisiveMoment
): DecisiveMoment {

  const text =
    (
      moment.title +
      " " +
      moment.description
    ).toLowerCase();

  let emotion = 20;
  let visual = 20;
  let narrative = 20;

  /*
    認識の瞬間
  */
  if (
    text.includes("気づ") ||
    text.includes("見つ") ||
    text.includes("認識")
  ) {
    emotion = 100;
    visual = 95;
    narrative = 100;
  }

  /*
    抱擁
  */
  if (
    text.includes("抱") ||
    text.includes("hug")
  ) {
    emotion = Math.max(
      emotion,
      98
    );

    visual = Math.max(
      visual,
      90
    );

    narrative = Math.max(
      narrative,
      95
    );
  }

  /*
    発話
  */
  if (
    text.includes("言") ||
    text.includes("叫") ||
    text.includes("呼")
  ) {
    emotion = Math.max(
      emotion,
      90
    );

    visual = Math.max(
      visual,
      70
    );

    narrative = Math.max(
      narrative,
      90
    );
  }

  /*
    入室・開始
  */
  if (
    text.includes("入")
  ) {
    emotion = Math.max(
      emotion,
      30
    );

    visual = Math.max(
      visual,
      40
    );

    narrative = Math.max(
      narrative,
      50
    );
  }

  /*
    総合評価
  */
  const score =
    Math.round(
      (
        emotion * 0.45 +
        visual * 0.25 +
        narrative * 0.30
      )
    );

  return {

    ...moment,

    emotionalWeight:
      emotion,

    visualWeight:
      visual,

    narrativeWeight:
      narrative,

    score,
  };
}

export function evaluateMoments({
  decisiveMomentPlan,
}: BuildInput): EvaluatedMomentPlan {

  return {

    moments:
      decisiveMomentPlan.moments.map(
        evaluateMoment
      ),
  };
}