# Project memory

## Product intent & audience

- Persian-language (RTL) app for elevator inspection; core feature set includes inspection forms and standards.
- Forms live under a menu «فرم‌های بازرسی و استاندارد»; each form is a dedicated tab/section reached from this menu (e.g. «یافته‌های بازرسی» for «آسانسورهای برقی»).
- Forms must visually replicate attached reference files (official standard-org layout).

## Brand personality & voice

- Formal, standards-body tone; Persian UI text throughout (e.g. سربرگ سازمان استاندارد).

## Visual design & UX direction

- Inspection forms mimic official printed documents: organization header (سربرگ), two-column tables, measurement fields, checkbox (مربعی) options, guide legend/نقشه راهنما, and a signature section at the bottom.
- Shared form behavior across all forms: auto-save, auto-fill from active elevator/profile data, print support, and a clear/reset action.
- Form layout is custom per form (not generic field lists); avoid duplicating shared fields so each value has a single input.

## Decisions, constraints & rationale

- Redesigned the previously simple field-list version of «یافته‌های بازرسی» into a document-like layout to match the attached reference.
- Keep existing save/print/prefill infrastructure when adding or changing forms; changes must pass syntax checks with no errors.
- Framework: DEFAULT_TO_DEV (fallback environment for execution).

## Open questions & assumptions

- More inspection forms may need the same reference-file replication treatment; pattern established above should be reused.