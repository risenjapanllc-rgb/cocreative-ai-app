# Co-Creative AI Architecture

## Purpose

This document defines the high-level architecture of the Co-Creative AI system.

It describes how the major components relate to one another.

It does not define implementation details.

It does not define algorithms.

It does not replace individual component specifications.

It only defines the overall system structure.

---

# Architectural Principle

The system is composed of independent components.

Each component has a single primary responsibility.

Components communicate through well-defined inputs and outputs.

No component should silently assume the responsibilities of another.

---

# System Layers

The architecture is organized into six layers.

```
Vision
    ↓
Philosophy
    ↓
Principles
    ↓
Architecture
    ↓
Pipelines
    ↓
Components
```

---

# Core Pipelines

## Testimony Pipeline

```
Witness Testimony
        ↓
Testimony Quality Standard
        ↓
Visual Clarification
        ↓
Information Sufficiency
        ↓
Visual Extraction
        ↓
Visual Extraction Fidelity
        ↓
Canonical World
```

---

## Canonical World

```
Character Bible
Environment Bible
Object Bible
Composition Bible
Scene Bible
```

These documents collectively define the canonical representation of the testimony.

---

## Image Generation Pipeline

```
Canonical World
        ↓
Scene Count Decision
        ↓
Perspective Selection
        ↓
Perspective Slide
        ↓
Cinematic Translation
        ↓
Image Prompt Fidelity
        ↓
Image Generation
        ↓
Visual Fidelity Check
        ↓
Image Resonance
        ↓
Image Feedback Loop
        ↓
Image Repair Prompt Generator
```

---

## Dialogue Pipeline

```
User Input
        ↓
Route Detection
        ↓
Dialogue Router
        ↓
Dialogue Engine
        ↓
Expression
        ↓
Assistant Response
        ↓
Dialogue Quality
```

---

## Recognition Pipeline

```
Witness Testimony
        ↓
Recognition
        ↓
Resonance
        ↓
Core Meaning
        ↓
Gateway Recognition
        ↓
Witness Reflection
```

---

# Cross-Cutting Principles

The following specifications apply across multiple pipelines:

- Identity Fidelity
- Principles
- Philosophy
- Vision

These documents define system-wide behavior rather than individual pipeline behavior.

---

# Design Rules

Every component should:

- have one responsibility
- define explicit inputs
- define explicit outputs
- avoid hidden assumptions
- preserve canonical fidelity
- preserve participant agency

---

# Evolution

New pipelines and components may be added.

However, every addition should:

- preserve the architectural principles
- avoid duplicating responsibilities
- integrate through defined interfaces

---

# Canonical Architecture

The architecture exists to support faithful co-creation.

Its purpose is not complexity.

Its purpose is clarity.

Each layer exists to make the next layer simpler, more reliable, and more faithful to the participant's lived experience.