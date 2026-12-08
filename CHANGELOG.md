# Changelog

Hand-maintained.

## Unreleased

### Changed

- Releases now use CalVer (`YYYY.MM.DD.N`), matching Sean's other HA repos
  and now identical to `decluttering-card`'s own convention - the same
  `.release.json` + `scripts/set_version.py`/`release_config.py`, copied
  verbatim (already generic). Supersedes the earlier manual-semver-input
  `release.yml`, which shipped a one-off `v1.5.0` before this rule was
  established.

### Added

- Visual editor (`ha-form`) for the non-templated common case - entity, icon,
  name, secondary, state, condition, image, color, toggle, and the three
  actions. This row type never had one before.
- `area`, `label`, `device_class` bound as plain Jinja variables (via a
  preamble prepended to any templated field), alongside the existing
  `user`/`browser`/`hash` context.
- `name` accepts the structured `hass.formatEntityName` shape (HA 2026.4+),
  not just a literal string or a hand-written template.

### Fixed

- The row rendered nothing at all when it was defined before Home Assistant
  had defined `hui-generic-entity-row`. Its styles borrowed that element's
  styles through `customElements.get()`, which returned `undefined` in that
  case, and Lit threw while trying to adopt `undefined` as a stylesheet, so
  the shadow root never received any content. The borrowed styles are now
  only included when they exist. This is also why the visual regression
  baselines seeded on 2026-09-07 were blank boxes; they have been reseeded
  from a render that is asserted to show the row's name, secondary text and
  state first.
- `stateColor` was bound as an attribute (`?stateColor=`) instead of a
  property, which `state-badge` silently ignores (it declares the property
  `attribute: false`) - non-light entities never colored by state. Fixed to
  a property binding (`.stateColor=`).
- The options passed to the action-handler binding checked `hold_action` for
  both `hasHold` and `hasDoubleClick`, so `double_tap_action`'s presence was
  never actually consulted.
- Multiline `secondary` text was collapsed by normal HTML whitespace
  handling; now preserved (and still wraps long lines).
- Action-presence checks (deciding whether a row has any click behavior at
  all) now use `hasAction()`, which correctly treats an explicit
  `action: none` as "no action" - the previous checks did not.

### Changed

- Added a defensive dispatch fallback: if the action-handler hijack (see
  `docs/quality-scale.md` for why it's still a hijack) ever finds nothing to
  bind to, dispatch falls back to `custom-card-helpers`' public
  `handleAction()` instead of the row going silently dead.
- Accessibility: the row's text area is a real click target when an action
  is configured but was keyboard-unreachable - added `role="button"`,
  `tabindex`, an `aria-label`, and Enter/Space activation.
- CI added (build matrix + test job) and a test runner (`vitest`) added -
  neither existed in this repo before.
- Swapped the deprecated `rollup-plugin-terser` for the maintained
  `@rollup/plugin-terser`.
- `hacs.json`'s `homeassistant` floor corrected from `0.107.0b1` (2019-era,
  stale) to `2026.4.0`, matching the real floor `formatEntityName` support
  introduced.

## Earlier history

Not tracked here - see the git log before this file was added for the
original `thomasloven/lovelace-template-entity-row` history this fork was
based on.
