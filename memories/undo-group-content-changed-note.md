# Grouped undo content changes

- `UndoService.execute()` does not emit `instanceServiceContainer.onContentChanged` while a `ChangeGroup` is open.
- `ChangeGroup` accumulates content-change payloads from executed items and committed subgroups. The outermost commit emits them once, preventing document, tree, and property-grid observers from reacting to intermediate states.
- Combined attribute and property edits capture the original attribute separately. Undo must restore the exact attribute value or its absence, including when an absent Boolean attribute has a live property value of `false`. Attribute change events carry serialized attribute values.
