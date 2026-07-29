export type WorldEvent = {
  id: string;
  order: number;
  title: string;
  description: string;
  actions: string[];
  dialogue: string[];
  spatialRelationships: string[];
  mustPreserve: string[];
};

export type EventGraph = {
  events: WorldEvent[];
};

export function buildEventGraph(
  sceneBible: any
): EventGraph {
  if (
    !sceneBible ||
    !Array.isArray(sceneBible.scenes)
  ) {
    return {
      events: [],
    };
  }

  return {
    events: sceneBible.scenes.map(
      (
        scene: any,
        index: number
      ): WorldEvent => {
        const actions = Array.isArray(scene?.actions)
          ? scene.actions.filter(
              (value: unknown): value is string =>
                typeof value === "string"
            )
          : [];

        const dialogue = Array.isArray(scene?.dialogue)
          ? scene.dialogue.filter(
              (value: unknown): value is string =>
                typeof value === "string"
            )
          : [];

        const spatialRelationships = Array.isArray(
          scene?.spatialRelationships
        )
          ? scene.spatialRelationships.filter(
              (value: unknown): value is string =>
                typeof value === "string"
            )
          : [];

        const mustPreserve = Array.isArray(
          scene?.mustPreserve
        )
          ? scene.mustPreserve.filter(
              (value: unknown): value is string =>
                typeof value === "string"
            )
          : [];

        return {
          id: `event-${index + 1}`,
          order: index + 1,

          // 後段との互換性を保つための識別名。
          // Scene Bibleから意味や目的は推測しない。
          title: `Scene ${index + 1}`,

          // 証言された最初の行動をそのまま渡す。
          description:
            actions[0] ??
            spatialRelationships[0] ??
            `Scene ${index + 1}`,

          actions,
          dialogue,
          spatialRelationships,
          mustPreserve,
        };
      }
    ),
  };
}