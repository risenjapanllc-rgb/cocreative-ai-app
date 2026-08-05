# Decisive Beat Assembly

## Purpose

Assemble one renderable Decisive Beat from the selected timeline moments.

This layer does not infer.

This layer does not redesign.

This layer only assembles already confirmed witness facts.

---

# Responsibilities

Input:

- Scene Timeline
- Scene Selection Plan
- Character Bible
- Environment Bible
- Visual Extraction
- Blueprint (optional)
- World Facts

Output:

One Decisive Beat.

---

# Sources of Truth

## Action

Source:

Scene Timeline

Never infer missing actions.

---

## Dialogue

Source:

Scene Timeline
(Scene Bible dialogue)

Never invent dialogue.

---

## Emotion

Source:

Visual Extraction

Only use explicitly witnessed expressions.

Never infer emotion from actions.

---

## Identity

Source:

Character Bible

---

## Environment

Source:

Environment Bible

---

## Impossible Conditions

Source:

Blueprint
Visual Extraction
World Facts

Never normalize impossible witness conditions.

---

# Assembly Rules

The selected beat may include one or more Timeline Moments.

The Beat is the union of:

- actions
- dialogue
- witnessed expressions
- spatial state
- impossible conditions

belonging only to the selected source moments.

---

# Forbidden

Do not infer.

Do not redesign.

Do not summarize multiple beats.

Do not include future actions.

Do not include previous actions.

Do not normalize impossible conditions.

Do not invent expressions.

Do not invent dialogue.

---

# Output

{
  "exactMoment": "",
  "actions": [],
  "dialogue": [],
  "expressions": [],
  "stopBefore": [],
  "impossibleConditions": []
}