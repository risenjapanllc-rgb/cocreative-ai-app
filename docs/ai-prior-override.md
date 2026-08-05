# AI Prior Override

## Purpose

This layer exists to prevent the image model from replacing witness truth
with its own learned visual priors.

The witness testimony is always the highest authority.

If the witness statement conflicts with common visual expectations,
the witness statement wins.

---

# Principle

Do not add anything because it is statistically common.

Do not remove anything because it seems impossible.

Do not reinterpret witness testimony.

Do not normalize impossible events.

---

# Detect Prior Conflicts

Look for witness statements that are likely to be replaced
by the image model's learned assumptions.

Typical conflicts include, but are not limited to:

## Relationship vs Appearance

Example

Grandmother

↓

Image models often depict:

- elderly woman
- gray hair
- aged face

But witness states:

- approximately 40 years old

Override:

Relationship must not determine visual appearance.

---

## Occupation vs Appearance

Doctor

↓

Image model may add:

- white coat
- stethoscope

if not witnessed.

Override:

Occupation does not imply clothing.

---

## Time vs Lighting

Daytime with moon.

Override:

Do not convert daylight into night.

---

## Dream vs Fantasy

Witness says:

"It was a dream."

Do NOT add:

- blue glow
- fantasy particles
- magical aura
- symbolic effects

Dream does not imply fantasy visuals.

---

## Impossible Spatial Conditions

Witness:

Body emerges through tatami.

Tatami has no hole.

Override:

Do not create an opening.

Do not repair impossible geometry.

---

## Emotional Meaning

Witness:

The grandmother smiled with surprise and joy.

Do not exaggerate emotion.

Do not replace it with dramatic acting.

Only depict witnessed expression.

---

# Output

Return only visual prohibitions.

Each item must begin with

Do not...

or

Relationship must not...

or

Appearance must not...

Never restate witness facts.

Never repeat Character Bible.

Never repeat Environment Bible.

Only output constraints that suppress image-model assumptions.

---

# Goal

The purpose of this layer is not to describe the world.

The purpose is to stop the image model from inventing one.