import type {
  EventGraph,
  WorldEvent,
} from "./event-builder";

export type TimelineMoment = {
  id: string;
  order: number;
  title: string;
  description: string;
  visibleAction: string[];
  visibleEmotion: string[];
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

        const description =
          cleanText(event.description) ||
          title;

        const mustNotYet = events.events
  .slice(index + 1)
  .flatMap((futureEvent: WorldEvent) => [
    ...futureEvent.actions,
    ...futureEvent.spatialRelationships,
  ])
  .map(cleanText)
  .filter(
    (value: string): value is string =>
      value.length > 0
  );

        return {
          id: event.id,
          order: event.order,
          title,
          description,

          // 画像モデルには「この瞬間の出来事名」だけを渡す。
          // 詳細説明はDirectorのCURRENT EVENTで利用する。
         visibleAction: [description],

          visibleEmotion: [],

          mustNotYet,
        };
      }
    );

  return {
    moments,
  };
}