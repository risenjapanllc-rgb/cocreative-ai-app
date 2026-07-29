# Room Lock

## Design Principle

The witness should immediately recognize the place as the same place.

Room Lock does not optimize for visual variation.

Room Lock optimizes for spatial recognition.

Every generated scene must preserve the witness's recognition of the place.

---

## Purpose

Room Lock preserves the identity of every witness place across all generated scenes.

The goal is not environmental similarity.

The goal is spatial identity preservation.

---

## Why it exists

Image models naturally redesign environments.

Without explicit constraints, they may change:

* room size
* room layout
* architecture
* furniture placement
* doors
* windows
* lighting direction
* lighting quality
* wall materials
* floor materials

This creates room drift.

Room Lock exists to prevent that drift.

---

## Room Drift

Room Drift is any unintended change that causes a witness to perceive a generated place as a different place.

Room Drift is measured by witness recognition rather than environmental similarity.

---

## Locked Attributes

The following attributes must remain identical unless the testimony explicitly describes change.

### Spatial Identity

* location
* room type
* architecture
* room size
* room proportions

### Layout

* wall positions
* door positions
* window positions
* entrance positions
* floor plan

### Structure

* floor material
* wall material
* ceiling
* pillars
* built-in architectural elements

### Interior

* furniture
* fixed objects
* decorations
* object placement

### Lighting

* light source
* light direction
* light quality
* time of day
* shadows

### Recognition

The witness should immediately recognize the place as the same place.

Not merely similar.

The same.

---

## Locked Attributes

The following attributes must remain identical unless the testimony explicitly describes change.

### Spatial Identity

* location
* room type
* architecture
* room size
* room proportions

### Layout

* wall positions
* door positions
* window positions
* entrance positions
* floor plan

### Structure

* floor material
* wall material
* ceiling
* pillars
* built-in architectural elements

### Interior

* furniture
* fixed objects
* decorations
* object placement

### Lighting

* light source
* light direction
* light quality
* time of day
* shadows

### Recognition

The witness should immediately recognize the place as the same place.

Not merely similar.

The same.

---

## Prompt Rule

Every image prompt must include Room Lock before scene-specific instructions.

Room preservation has higher priority than artistic variation.

If there is any conflict between room preservation and image aesthetics, room preservation must always take priority.

The generated environment must remain spatially identical unless the testimony explicitly describes a change.

---

## Evaluation

Room Lock is successful when the witness immediately recognizes the generated place as the same place without explanation.

Success is determined by witness recognition, not by environmental similarity or image aesthetics.

---

## Future

Room Lock will later support:

* multi-scene environment consistency
* persistent spatial layout
* reference-room support
* 3D spatial reconstruction

---

## Vision

Room Lock exists so that the witness can say:

"Yes. This is the place I remember."
