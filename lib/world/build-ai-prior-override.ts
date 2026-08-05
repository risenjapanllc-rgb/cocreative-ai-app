import {
  buildVisualPriorConflicts,
} from "./build-visual-prior-conflicts";

export type AIPriorOverride = {
  /*
    Image Promptへ直接渡す、
    重複除去済みの視覚禁止・上書き命令。
  */
  constraints: string[];
};

type BuildAIPriorOverrideInput = {
  characterBible?: unknown;

  environmentBible?: unknown;

  sceneBible?: unknown;
};

function cleanText(
  value: unknown
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function unique(
  values: unknown[]
): string[] {
  return Array.from(
    new Set(
      values
        .map(cleanText)
        .filter(
          (value) =>
            value.length > 0
        )
    )
  );
}

/*
  AI Prior Overrideの責務は、
  個別の衝突を検出することではない。

  buildVisualPriorConflicts() が検出した
  「証言と画像モデルの先入観の衝突」を受け取り、
  Image Promptへ渡せる一つの拘束一覧へ統合する。
*/
export function buildAIPriorOverride({
  characterBible,
  environmentBible,
  sceneBible,
}: BuildAIPriorOverrideInput): AIPriorOverride {
  const visualPriorConflictPlan =
    buildVisualPriorConflicts({
      characterBible,
      environmentBible,
      sceneBible,
    });

  /*
    あらゆる証言に共通する、
    最上位の基本拘束。

    個別事例の単語やルールは
    ここへ書かない。
  */
  const universalConstraints = [
    "Confirmed witness facts have higher priority than learned visual conventions.",

    "Do not replace confirmed witness facts with statistically common imagery.",

    "Do not infer visual appearance from family relationship, occupation, title, role, category, or social expectation.",

    "Do not normalize, repair, explain, or remove witnessed impossible conditions.",

    "Do not add stereotypical clothing, anatomy, objects, architecture, lighting, atmosphere, symbolism, or expressions that were not confirmed.",

    "Do not make unknown or unconfirmed details visually dominant.",

    "When a learned visual prior conflicts with a confirmed witness fact, the confirmed witness fact must win.",
  ];

  /*
    Conflict Engineが生成した具体的拘束と、
    普遍拘束を統合する。

    ここでは新しい意味を推測しない。
  */
  const constraints =
    unique([
      ...universalConstraints,

      ...(
        Array.isArray(
          visualPriorConflictPlan
            .constraints
        )
          ? visualPriorConflictPlan
              .constraints
          : []
      ),
    ]);

  return {
    constraints,
  };
}