# {{APP_NAME}}

Accessible Katachi starter — static HTML/CSS/JS shell with a token-based light/dark system and a Tier-1 installable PWA baseline.

## Run locally

```bash
python3 -m http.server 4173
# open http://localhost:4173/
```

Service workers require `http://localhost` or HTTPS.

## Verify

Use the installed Katachi skill (`$SKILL_DIR`, e.g. `~/.agents/skills/katachi`):

```bash
node "$SKILL_DIR/scripts/audit-ui.mjs" --root . --strict
node "$SKILL_DIR/scripts/check-pwa.mjs" --root . --tier shell
node "$SKILL_DIR/scripts/check-headers.mjs" --url http://localhost:4173/
node "$SKILL_DIR/scripts/verify-web.mjs" --url http://localhost:4173/ --browsers chromium,webkit
```

Then inspect desktop/mobile, both system themes, 320px/200% zoom, keyboard/focus, reduced motion and a screen-reader smoke test. Emulation is not physical-device acceptance.

## Next steps

1. Replace demo copy/demo form with the real product task and states.
2. Update `DESIGN.md`, `tokens.css` and verify contrast after any token change.
3. If adopting a custom framework, keep the token roles, shell semantics, focus, safe areas, service-worker privacy boundaries and checks.
