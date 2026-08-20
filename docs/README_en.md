# Documentation Index

This directory records the current product reasoning and engineering boundaries. Chinese is the default documentation language. Every primary document has a corresponding `_en.md` version.

## Product

- [Product vision](vision/vision_en.md): why the product should exist, who it serves, and what it aims to change.
- [Product idea](product/product-idea_en.md): core workflows, capability structure, interaction model, and differentiation.

## Engineering

- [Technical roadmap](architecture/technical-roadmap_en.md): platform strategy, system boundaries, execution architecture, and delivery stages.
- [Reliability test strategy](quality/test-strategy_en.md): how "reliable Excel operation" is defined and repeatedly verified.
- [Development setup](development/setup_en.md): macOS and Windows responsibilities, dependencies, and verification steps.
- [Windows validation and cleanup guide](development/windows-validation_en.md): isolated validation, staged acceptance, uninstall, and cleanup boundaries.

## Documentation conventions

1. Update the Chinese document first when product or technical decisions change.
2. Synchronize the English version after the Chinese conclusion is stable.
3. Chinese and English documents should preserve the same structure and meaning, but do not need to be literal translations.
4. Undecided topics must be marked as "to validate" or "open question" instead of being presented as facts.
5. When implementation choices change, preserve the product principles and decision rationale rather than only replacing technology names.
