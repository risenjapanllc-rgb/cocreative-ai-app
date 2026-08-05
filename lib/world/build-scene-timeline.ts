import type {
  EventGraph,
  WorldEvent,
} from "./event-builder";

export type TimelineMoment = {
  id: string;

  order: number;

  title: string;

  description: string;

  /*
    この瞬間に確認された行為。
  */
  visibleAction: string[];

  /*
    この瞬間に実際に発せられた言葉。
  */
  visibleDialogue: string[];

  /*
    感情はScene Bibleから推測しない。
    後段で確認済み情報だけを追加する。
  */
  visibleEmotion: string[];

  /*
    この瞬間より後の行為。
  */
  mustNotYet: string[];
};

export type SceneTimeline = {
  moments: TimelineMoment[];
};

type BuildSceneTimelineInput = {
  events: EventGraph;
};

function cleanText(
  value: unknown
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

function cleanTextArray(
  values: unknown
): string[] {
  if (!Array.isArray(values)) {
    return [];
  }

  return Array.from(
    new Set(
      values
        .map(cleanText)
        .filter(Boolean)
    )
  );
}

export function buildSceneTimeline({
  events,
}: BuildSceneTimelineInput): SceneTimeline {
  const moments: TimelineMoment[] =
    events.events.map(
      (
        event: WorldEvent,
        index: number
      ) => {
        const title =
          cleanText(event.title) ||
          `Moment ${index + 1}`;

        const actions =
          cleanTextArray(
            event.actions
          );

        const dialogue =
          cleanTextArray(
            event.dialogue
          );

        const description =
          cleanText(
            event.description
          ) ||
          actions[0] ||
          dialogue[0] ||
          title;

        /*
          後続Sceneの行為と発話だけを
          futureとして保持する。
        */
        const mustNotYet =
          Array.from(
            new Set(
              events.events
                .slice(index + 1)
                .flatMap(
                  (
                    futureEvent:
                      WorldEvent
                  ) => [
                    ...futureEvent.actions,
                    ...futureEvent.dialogue,
                  ]
                )
                .map(cleanText)
                .filter(Boolean)
            )
          );

        return {
          id:
            event.id,

          order:
            event.order,

          title,

          description,

          visibleAction:
            actions.length > 0
              ? actions
              : [description],

          visibleDialogue:
            dialogue,

          /*
            Scene Bibleには感情がないので、
            ここでは空のままにする。
          */
          visibleEmotion: [],

          mustNotYet,
        };
      }
    );

  return {
    moments,
  };
}