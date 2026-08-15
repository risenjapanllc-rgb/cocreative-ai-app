export type WitnessState = {
  sourceStartIndex: number;

  sourceEndIndex: number;

  characters: string[];

  characterRelationships: string[];

  environmentRelationships: string[];

  actions: string[];

  mustPreserve: string[];

  unknowns: string[];
};

type BuildWitnessStateInput = {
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

function cleanTextArray(
  value: unknown
): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return Array.from(
    new Set(
      value
        .filter(
          (item): item is string =>
            typeof item === "string"
        )
        .map((item) =>
          item.trim()
        )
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

function getScenes(
  sceneBible: unknown
): UnknownRecord[] {
  if (!isRecord(sceneBible)) {
    return [];
  }

  if (!Array.isArray(sceneBible.scenes)) {
    return [];
  }

  return sceneBible.scenes.filter(
    isRecord
  );
}

function normalizeIndex(
  value: number | undefined,
  fallback: number
): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 0
  ) {
    return fallback;
  }

  return value;
}

function getCharacterAliases(
  character: string
): string[] {
  const base =
    character
      .replace(/（.*?）/g, "")
        .replace(/\(.*?\)/g, "")
      .trim();

  return unique([
    character,
    base,
  ]);
}

function isCharacterRelationship(
  relationship: string,
  characters: string[]
): boolean {
  return characters.some(
    (character) =>
      getCharacterAliases(
        character
      ).some(
        (alias) =>
          alias.length > 0 &&
          relationship.includes(
            alias
          )
      )
  );
}

export function buildWitnessState({
  sceneBible,
  sourceStartIndex,
  sourceEndIndex,
}: BuildWitnessStateInput): WitnessState {
  const scenes =
    getScenes(
      sceneBible
    );

  const start =
    normalizeIndex(
      sourceStartIndex,
      0
    );

  const end =
    normalizeIndex(
      sourceEndIndex,
      start
    );

  const safeEnd =
    Math.max(
      start,
      end
    );

  const selectedScenes =
    scenes.slice(
      start,
      safeEnd + 1
    );

  const characters =
    unique(
      selectedScenes.flatMap(
        (scene) =>
          cleanTextArray(
            scene.characters
          )
      )
    );

  const allRelationships =
    unique(
      selectedScenes.flatMap(
        (scene) =>
          cleanTextArray(
            scene.spatialRelationships
          )
      )
    );

  return {
    sourceStartIndex:
      start,

    sourceEndIndex:
      safeEnd,

    characters,

    characterRelationships:
      allRelationships.filter(
        (relationship) =>
          isCharacterRelationship(
            relationship,
            characters
          )
      ),

    environmentRelationships:
      allRelationships.filter(
        (relationship) =>
          !isCharacterRelationship(
            relationship,
            characters
          )
      ),

    actions:
      unique(
        selectedScenes.flatMap(
          (scene) =>
            cleanTextArray(
              scene.actions
            )
        )
      ),

    mustPreserve:
      unique(
        selectedScenes.flatMap(
          (scene) =>
            cleanTextArray(
              scene.mustPreserve
            )
        )
      ),

    unknowns:
      unique(
        selectedScenes.flatMap(
          (scene) =>
            cleanTextArray(
              scene.unknowns
            )
        )
      ),
  };
}

