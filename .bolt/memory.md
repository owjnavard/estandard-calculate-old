# Project memory

## Product intent & audience

- Persian-language (RTL) app for elevator inspection; core feature set includes inspection forms and standards.
- Forms live under a menu «فرم‌های بازرسی و استاندارد»; each form is a dedicated tab/section reached from this menu (e.g. «یافته‌های بازرسی» for «آسانسورهای برقی»).
- Forms must visually replicate attached reference files (official standard-org layout).

## Brand personality & voice

- Formal, standards-body tone; Persian UI text throughout (e.g. سربرگ سازمان استاندارد).

## Visual design & UX direction

- Inspection forms mimic official printed documents: organization header (سربرگ), two-column tables, measurement fields, checkbox (مربعی) options, guide legend/نقشه راهنما, and a signature section at the bottom.
- Modernized inputs: all blank placeholder lines replaced with real input fields (boxed inputs with focus states, value hints) — no display-only dotted blanks.
- Diagrams (e.g. «جهت ورودی و فواصل تعیین‌شده») must not contain placeholder text inside the image; rebuild clean diagrams matching the attached reference structure when the attachment file is unavailable.
- Shared form behavior across all forms: auto-save, auto-fill from active elevator/profile data, print support, and a clear/reset action.
- Form layout is custom per form (not generic field lists); avoid duplicating shared fields so each value has a single input.

## Decisions, constraints & rationale

- Redesigned «یافته‌های بازرسی» into a document-like layout matching the reference; later modernized all inputs from dotted lines to real fields and rebuilt its entrance-direction/dimensions diagram per the same request pattern.
- Keep existing save/print/prefill infrastructure when adding or changing forms; changes must pass syntax checks with no errors.
- Framework: DEFAULT_TO_DEV (fallback environment for execution).

## Open questions & assumptions

- More inspection forms may need the same reference-file replication treatment; reuse the established document-like pattern with modern boxed inputs.
- Attachments may not exist in the project folder; assume diagrams should be redrawn structurally to match references rather than embedding the original image.