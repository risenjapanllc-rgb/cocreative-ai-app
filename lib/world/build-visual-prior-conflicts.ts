export type VisualPriorConflict = {
  id: string;

  source:
    | "character"
    | "environment"
    | "scene"
    | "global";

  subject: string;

  confirmedFact: string;

  likelyPrior: string;

  override: string[];
};

export type VisualPriorConflictPlan = {
  conflicts: VisualPriorConflict[];

  /*
    Image Promptへ直接渡せる、
    短く具体的な拘束文。
  */
  constraints: string[];
};

type BuildVisualPriorConflictsInput = {
  characterBible?: unknown;

  environmentBible?: unknown;

  sceneBible?: unknown;

  sourceStartIndex?: number;

  sourceEndIndex?: number;
};

type UnknownRecord =
  Record<string, unknown>;

function isRecord(
  value: unknown
): value is UnknownRecord {
  return Boolean(
    value &&
      typeof value === "object" &&
      !Array.isArray(value)
  );
}

function cleanText(
  value: unknown
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function cleanTextArray(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .map(cleanText)
        .filter(Boolean)
    )
  );
}

function unique(
  values: string[]
): string[] {
  return Array.from(
    new Set(
      values
        .map((value) =>
          value.trim()
        )
        .filter(Boolean)
    )
  );
}

function getCharacters(
  characterBible: unknown
): UnknownRecord[] {
  if (!isRecord(characterBible)) {
    return [];
  }

  if (
    !Array.isArray(
      characterBible.characters
    )
  ) {
    return [];
  }

  return characterBible.characters.filter(
    isRecord
  );
}

function getScenes(
  sceneBible: unknown,
  sourceStartIndex?: number,
  sourceEndIndex?: number
): UnknownRecord[] {
  if (!isRecord(sceneBible)) {
    return [];
  }

  if (
    !Array.isArray(
      sceneBible.scenes
    )
  ) {
    return [];
  }

  const scenes =
    sceneBible.scenes.filter(
      isRecord
    );

  if (
    typeof sourceStartIndex !== "number" ||
    !Number.isInteger(sourceStartIndex) ||
    sourceStartIndex < 0
  ) {
    return scenes;
  }

  const end =
    typeof sourceEndIndex === "number" &&
    Number.isInteger(sourceEndIndex) &&
    sourceEndIndex >= sourceStartIndex
      ? sourceEndIndex
      : sourceStartIndex;

  return scenes.slice(
    sourceStartIndex,
    end + 1
  );
}

function addConflict(
  target: VisualPriorConflict[],
  conflict: VisualPriorConflict
): void {
  if (
    conflict.override.length === 0
  ) {
    return;
  }

  target.push({
    ...conflict,

    override:
      unique(
        conflict.override
      ),
  });
}

/*
  関係性・役割・肩書が、
  見た目年齢や外見を勝手に決めることを防ぐ。

  例:
  - 祖母だから高齢にする
  - 医師だから白衣を着せる
  - 兵士だから武器を持たせる

  特定の役割名は判定しない。
  relationshipが存在し、
  appearanceが明示されている場合に
  一般拘束を生成する。
*/
function buildRoleAppearanceConflict(
  character: UnknownRecord,
  index: number
): VisualPriorConflict | null {
  const identity =
    cleanText(
      character.identity
    ) ||
    `Character ${index + 1}`;

  const relationship =
    cleanText(
      character.relationship
    );

  const appearance =
    isRecord(
      character.appearance
    )
      ? character.appearance
      : {};

  const apparentAge =
    cleanText(
      appearance.apparentAge
    );

  const hairstyle =
    cleanText(
      appearance.hairstyle
    );

  const hairColor =
    cleanText(
      appearance.hairColor
    );

  const clothing =
    cleanText(
      appearance.clothing
    );

  const confirmedAppearance =
    unique([
      apparentAge
        ? `apparent age: ${apparentAge}`
        : "",

      hairstyle
        ? `hairstyle: ${hairstyle}`
        : "",

      hairColor
        ? `hair color: ${hairColor}`
        : "",

      clothing
        ? `clothing: ${clothing}`
        : "",
    ]);

  if (
    relationship.length === 0 ||
    confirmedAppearance.length === 0
  ) {
    return null;
  }

  const override: string[] = [
    `Do not infer the visual appearance of ${identity} from family relationship, occupation, title, role, or social category.`,

    `The relationship "${relationship}" must not alter the confirmed visual appearance of ${identity}.`,
  ];

  if (apparentAge) {
    override.push(
      `${identity} must visually appear ${apparentAge}.`,

      `Do not age ${identity} up or down because of the relationship or role label.`,

      `Do not replace the confirmed apparent age of ${identity} with a stereotypical age.`
    );
  }

  if (hairstyle) {
    override.push(
      `Do not replace the confirmed hairstyle of ${identity} with a stereotypical hairstyle.`
    );
  }

  if (hairColor) {
    override.push(
      `Do not replace the confirmed hair color of ${identity} with a stereotypical hair color.`
    );
  }

  if (clothing) {
    override.push(
      `Do not replace the confirmed clothing of ${identity} with clothing commonly associated with the relationship or role.`
    );
  }

  return {
    id:
      `character-role-appearance-${index + 1}`,

    source:
      "character",

    subject:
      identity,

    confirmedFact:
      confirmedAppearance.join("; "),

    likelyPrior:
      `The image model may infer appearance from the relationship or role "${relationship}".`,

    override,
  };
}

/*
  Character BibleのneverBecomeを、
  画像モデルが理解しやすい
  短い視覚禁止文へ変換する。

  意味を新しく推測せず、
  証言済み拘束を強調する。
*/
function buildNeverBecomeConflict(
  character: UnknownRecord,
  index: number
): VisualPriorConflict | null {
  const identity =
    cleanText(
      character.identity
    ) ||
    `Character ${index + 1}`;

  const neverBecome =
    cleanTextArray(
      character.neverBecome
    );

  if (
    neverBecome.length === 0
  ) {
    return null;
  }

  return {
    id:
      `character-never-become-${index + 1}`,

    source:
      "character",

    subject:
      identity,

    confirmedFact:
      neverBecome.join("; "),

    likelyPrior:
      "The image model may normalize or replace confirmed identity constraints.",

    override:
      neverBecome.map(
        (rule) =>
          `Do not violate this confirmed visual constraint for ${identity}: ${rule}`
      ),
  };
}

/*
  身体の可視範囲や不可能条件が、
  通常の人体表現へ修正されることを防ぐ。
*/
function buildBodyVisibilityConflict(
  character: UnknownRecord,
  index: number
): VisualPriorConflict | null {
  const identity =
    cleanText(
      character.identity
    ) ||
    `Character ${index + 1}`;

  const appearance =
    isRecord(
      character.appearance
    )
      ? character.appearance
      : {};

  const bodyVisibility =
    cleanText(
      appearance.bodyVisibility
    );

  const distinguishingFeatures =
    cleanTextArray(
      appearance
        .distinguishingFeatures
    );

  const confirmedFacts =
    unique([
      bodyVisibility,
      ...distinguishingFeatures,
    ]);

  if (
    confirmedFacts.length === 0
  ) {
    return null;
  }

  return {
    id:
      `character-body-visibility-${index + 1}`,

    source:
      "character",

    subject:
      identity,

    confirmedFact:
      confirmedFacts.join("; "),

    likelyPrior:
      "The image model may normalize unusual anatomy, visibility, or impossible spatial conditions.",

    override: [
      `Do not normalize the confirmed body visibility of ${identity}.`,

      `Do not reveal body parts that were not witnessed.`,

      `Do not hide body parts that were explicitly witnessed.`,

      `Do not repair, explain, or convert impossible spatial conditions into ordinary geometry.`,

      ...confirmedFacts.map(
        (fact) =>
          `Preserve exactly this witnessed visual condition for ${identity}: ${fact}`
      ),
    ],
  };
}

/*
  「夢」などの文脈語から、
  未証言の幻想演出が追加されることを防ぐ。

  夢そのものを個別物語として扱うのではなく、
  sceneの文脈に対する一般的な演出抑制として扱う。
*/
function buildSceneStyleConflicts(
  sceneBible: unknown,
  sourceStartIndex?: number,
  sourceEndIndex?: number
): VisualPriorConflict[] {
  const scenes =
    getScenes(
      sceneBible,
      sourceStartIndex,
      sourceEndIndex
    );

  if (
    scenes.length === 0
  ) {
    return [];
  }

  const sceneText =
    JSON.stringify(
      sceneBible
    );

  const conflicts:
    VisualPriorConflict[] = [];

  const normalizedSceneText =
    sceneText.toLowerCase();

  const styleContextTokens = [
    "夢",
    "dream",
    "記憶",
    "memory",
    "回想",
    "象徴",
    "symbolic",
    "symbol",
    "幻想",
    "fantasy",
    "幻覚",
    "vision",
  ];

  const containsStyleContext =
    styleContextTokens.some(
      (token) =>
        normalizedSceneText.includes(
          token
        )
    );

  if (containsStyleContext) {
    addConflict(
      conflicts,
      {
        id:
          "scene-style-context-stereotype",

        source:
          "scene",

        subject:
          "scene style context",

        confirmedFact:
          "A style-biased context marker (dream, memory, symbolic, or related wording) is present in scene testimony.",

        likelyPrior:
          "The image model may add stylized fantasy, memory haze, symbolism, or surreal rendering that was not witnessed.",

        override: [
          "Do not add fantasy glow, memory haze, symbolic effects, or surreal color grading merely from contextual labels.",

          "Do not add magical particles, mist, aura, symbolic light, montage texture, or abstract overlays unless explicitly witnessed.",

          "Context words such as dream, memory, or symbolic must not replace confirmed witnessed visual facts.",
        ],
      }
    );
  }

  return conflicts;
}

/*
  未確認情報を画像モデルが補完して
  既知事実より目立たせることを防ぐ。
*/
function buildUnknownDetailConflict(
  characterBible: unknown,
  environmentBible: unknown,
  sceneBible: unknown
): VisualPriorConflict | null {
  const hasAnyWitnessInput =
    JSON.stringify([
      characterBible,
      environmentBible,
      sceneBible,
    ]).length > 6;

  if (!hasAnyWitnessInput) {
    return null;
  }

  return {
    id:
      "global-unknown-detail-completion",

    source:
      "global",

    subject:
      "unknown details",

    confirmedFact:
      "Only confirmed witness facts are renderable constraints. Unknown details remain unknown.",

    likelyPrior:
      "The image model may auto-complete unknown details with statistically common defaults.",

    override: [
      "Do not auto-complete unknown details with stereotypical defaults.",

      "Do not convert missing witness information into concrete visual claims.",

      "If a detail is unconfirmed, keep it visually non-dominant and non-committal.",

      "Do not promote inferred background objects, style motifs, or character attributes above confirmed facts.",
    ],
  };
}

/*
  Scene BibleのmustPreserveを、
  通常化禁止として保持する。
*/
function buildSceneConstraintConflicts(
  sceneBible: unknown,
  sourceStartIndex?: number,
  sourceEndIndex?: number
): VisualPriorConflict[] {
  const scenes =
    getScenes(
      sceneBible,
      sourceStartIndex,
      sourceEndIndex
    );

  const conflicts:
    VisualPriorConflict[] = [];

  scenes.forEach(
    (scene, index) => {
      const mustPreserve =
        cleanTextArray(
          scene.mustPreserve
        );

      if (
        mustPreserve.length === 0
      ) {
        return;
      }

      addConflict(
        conflicts,
        {
          id:
            `scene-constraint-${index + 1}`,

          source:
            "scene",

          subject:
            `Scene ${index + 1}`,

          confirmedFact:
            mustPreserve.join("; "),

          likelyPrior:
            "The image model may replace confirmed scene constraints with visually conventional alternatives.",

          override:
            mustPreserve.map(
              (rule) =>
                `Do not override, normalize, omit, or replace this confirmed scene condition: ${rule}`
            ),
        }
      );
    }
  );

  return conflicts;
}

/*
  Environment Bibleの内容を読み、
  未確認の典型的な装飾や雰囲気を
  勝手に追加しないための一般拘束を生成する。
*/
function buildEnvironmentConflicts(
  environmentBible: unknown
): VisualPriorConflict[] {
  if (
    !isRecord(
      environmentBible
    )
  ) {
    return [];
  }

  const serialized =
    JSON.stringify(
      environmentBible
    );

  if (
    serialized === "{}" ||
    serialized.length === 0
  ) {
    return [];
  }

  return [
    {
      id:
        "environment-stereotype",

      source:
        "environment",

      subject:
        "environment",

      confirmedFact:
        "The environment is defined by confirmed witness facts.",

      likelyPrior:
        "The image model may add stereotypical architecture, decorations, weather, lighting, furniture, or atmosphere.",

      override: [
        "Do not add stereotypical environmental details that were not confirmed.",

        "Do not make unknown furniture, decorations, architecture, weather, lighting, or background objects visually dominant.",

        "Do not redesign the confirmed environment into a more cinematic, decorative, symbolic, or culturally stereotyped setting.",
      ],
    },
  ];
}

export function buildVisualPriorConflicts({
  characterBible,
  environmentBible,
  sceneBible,
  sourceStartIndex,
  sourceEndIndex,
}: BuildVisualPriorConflictsInput): VisualPriorConflictPlan {
  const conflicts:
    VisualPriorConflict[] = [];

  const characters =
    getCharacters(
      characterBible
    );

  characters.forEach(
    (character, index) => {
      const roleAppearance =
        buildRoleAppearanceConflict(
          character,
          index
        );

      if (roleAppearance) {
        addConflict(
          conflicts,
          roleAppearance
        );
      }

      const neverBecome =
        buildNeverBecomeConflict(
          character,
          index
        );

      if (neverBecome) {
        addConflict(
          conflicts,
          neverBecome
        );
      }

      const bodyVisibility =
        buildBodyVisibilityConflict(
          character,
          index
        );

      if (bodyVisibility) {
        addConflict(
          conflicts,
          bodyVisibility
        );
      }
    }
  );

  for (
    const conflict of
    buildSceneStyleConflicts(
      sceneBible,
      sourceStartIndex,
      sourceEndIndex
    )
  ) {
    addConflict(
      conflicts,
      conflict
    );
  }

  for (
    const conflict of
    buildSceneConstraintConflicts(
      sceneBible,
      sourceStartIndex,
      sourceEndIndex
    )
  ) {
    addConflict(
      conflicts,
      conflict
    );
  }

  for (
    const conflict of
    buildEnvironmentConflicts(
      environmentBible
    )
  ) {
    addConflict(
      conflicts,
      conflict
    );
  }

  const unknownDetailConflict =
    buildUnknownDetailConflict(
      characterBible,
      environmentBible,
      sceneBible
    );

  if (unknownDetailConflict) {
    addConflict(
      conflicts,
      unknownDetailConflict
    );
  }

  const constraints =
    unique(
      conflicts.flatMap(
        (conflict) =>
          conflict.override
      )
    );

  return {
    conflicts,

    constraints,
  };
}