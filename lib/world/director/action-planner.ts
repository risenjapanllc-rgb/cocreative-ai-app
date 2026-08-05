export type PlannedAction = {
  /*
    この瞬間に実際に見える行為。
  */
  visible: string;

  /*
    この瞬間に目撃された感情。
    確認されていなければ空文字列。
  */
  emotional: string;
};

type ActionPlannerInput = {
  eventTitle?: string;

  eventDescription?: string;

  /*
    Moment Evaluatorによる分類。
    行為や感情の創作には使用しない。
  */
  momentReason?: string;

  /*
    Scene TimelineまたはFrame Planから渡される、
    この瞬間に確認された感情だけを使用する。
  */
  visibleEmotion?: string[];
};

function cleanText(
  value: string | undefined
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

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
          cleanText(value)
        )
        .filter(Boolean)
    )
  );
}

export function planAction({
  eventTitle = "",
  eventDescription = "",
  momentReason = "",
  visibleEmotion = [],
}: ActionPlannerInput): PlannedAction {
  const description =
    cleanText(eventDescription);

  const title =
    cleanText(eventTitle);

  const reason =
    cleanText(momentReason);

  const emotions =
    cleanTextArray(
      visibleEmotion
    );

  /*
    行為は、選ばれた決定的瞬間の記述を
    そのまま使用する。

    キーワードから別の行為を推測しない。
  */
  const visible =
    description ||
    title ||
    reason ||
    "No visible action recorded.";

  /*
    感情は確認済みのものだけを使用する。

    recognitionだから喜び、
    embraceだから愛情、などとは推測しない。
  */
  const emotional =
    emotions.join(", ");

  return {
    visible,
    emotional,
  };
}