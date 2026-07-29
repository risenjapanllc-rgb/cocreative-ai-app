export type PlannedCamera = {
  viewpoint: string;
  position: string;
  height: string;
  framing: string;
};

type CameraPlannerInput = {
  mustShow?: string[];
  mustNotShow?: string[];
  eventTitle?: string;
  eventDescription?: string;
};

export function planCamera({
  mustShow = [],
  mustNotShow = [],
  eventTitle = "",
  eventDescription = "",
}: CameraPlannerInput): PlannedCamera {
  const text = [
    eventTitle,
    eventDescription,
    ...mustShow,
    ...mustNotShow,
  ]
    .join(" ")
    .toLowerCase();

  /*
    証言者自身の位置から見た固定視点を最優先する。
    シーンが変わってもカメラ位置を変えない。
  */
  if (
    includesAny(text, [
      "tatami",
      "畳",
      "emerging",
      "emerged",
      "上半身",
      "witness viewpoint",
      "証言者視点",
    ])
  ) {
    return {
      viewpoint:
        "fixed first-person witness viewpoint from Yoko's position",
      position:
        "camera remains at Yoko's exact position, facing the grandmother",
      height:
        "low seated height, aligned with Yoko's upper-body eye level",
      framing:
        "stable medium-wide frame showing the grandmother, doorway, and Yoko's spatial position without changing angle",
    };
  }

  return {
    viewpoint:
      "fixed first-person witness viewpoint",
    position:
      "camera remains at the witness's exact position",
    height:
      "witness eye level",
    framing:
      "stable medium-wide frame with no camera-angle variation between scenes",
  };
}

function includesAny(
  text: string,
  keywords: string[]
): boolean {
  return keywords.some((keyword) =>
    text.includes(keyword)
  );
}