import type {
  WitnessState,
} from "../build-witness-state";

export type PlannedSubject = {
  primary: string;

  secondary: string[];

  focus: string;
};

type SubjectPlannerInput = {
  mustShow?: string[];

  eventTitle?: string;

  witnessState?: WitnessState;
};

function cleanTextArray(
  values: string[] | undefined
): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return Array.from(
    new Set(
      values
        .map((value) =>
          typeof value === "string"
            ? value.trim()
            : ""
        )
        .filter(Boolean)
    )
  );
}

/*
Character Bible / Scene Bible の表示名には

  お婆ちゃん（祖母）
  私（孫）

のような補足が付くことがある。

Action側では

  お婆ちゃん
  私

と書かれるため、
括弧より前の確認済み名称も照合に使用する。
*/
function getCharacterAliases(
  character: string
): string[] {
  const base =
    character
      .replace(/（.*?）/g, "")
      .replace(/\(.*?\)/g, "")
      .trim();

  return Array.from(
    new Set([
      character.trim(),
      base,
    ].filter(Boolean))
  );
}

/*
Witness State に記録された現在Beatの action を読み、
実際に行為主体として最初に現れる人物を Primary にする。

新しい人物や行為は推測しない。
Witness State.characters に存在する人物だけが候補。
*/
function findPrimaryCharacter(
  characters: string[],
  actions: string[]
): string | undefined {
  for (const action of actions) {
    let bestCharacter:
      string | undefined;

    let bestIndex =
      Number.MAX_SAFE_INTEGER;

    for (const character of characters) {
      const aliases =
        getCharacterAliases(
          character
        );

      for (const alias of aliases) {
        const index =
          action.indexOf(alias);

        if (
          index >= 0 &&
          index < bestIndex
        ) {
          bestCharacter =
            character;

          bestIndex =
            index;
        }
      }
    }

    if (bestCharacter) {
      return bestCharacter;
    }
  }

  return undefined;
}

export function planSubject({
  mustShow = [],
  eventTitle = "",
  witnessState,
}: SubjectPlannerInput): PlannedSubject {
  const characters =
    cleanTextArray(
      witnessState?.characters
    );

  if (characters.length > 0) {
    const actions =
      cleanTextArray(
        witnessState?.actions
      );

    const primary =
      findPrimaryCharacter(
        characters,
        actions
      ) ??
      characters[0];

    const secondary =
      characters.filter(
        (character) =>
          character !== primary
      );

    const relationships =
      cleanTextArray(
        witnessState
          ?.characterRelationships
      );

    const focus =
      relationships.length > 0
        ? relationships.join(", ")
        : characters.join(", ");

    return {
      primary,
      secondary,
      focus,
    };
  }

  /*
  Witness State が存在しない場合のみ
  従来ロジックへフォールバックする。
  */
  const fallbackPrimary =
    (
      mustShow.find(
        (item) =>
          item.includes("祖母") ||
          item.includes("私")
      ) ??
      mustShow[0] ??
      eventTitle
    ) ||
    "the central witness";

  const focus =
    mustShow.length > 0
      ? mustShow.join(", ")
      : fallbackPrimary;

  return {
    primary:
      fallbackPrimary,

    secondary: [],

    focus,
  };
}
