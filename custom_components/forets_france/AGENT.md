# Forest Access France

The config entry stores only the id of the massif. `data.py` reads the site (bounded, read-only) and has no state but the copy it keeps; `coordinator.py` decides when to read. One coordinator serves every entry: the bulletin of today, that of tomorrow from 5 pm, nothing out of the season. Never infer a permission from missing information.

The dashboard card reads the state, its attributes and the entity translations (`state_attributes` holds the names shown by the card), without any request of its own. Escape every public value. Preserve the unique ids across upgrades.

Keep the 22 translation files, the strings of the card, its version, `const.py`, the manifest and the changelog aligned. See the repository guide for local checks.
