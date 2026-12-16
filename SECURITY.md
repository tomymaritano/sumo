# Security policy

## Reporting a vulnerability

Please do not open a public issue for security problems. Report them privately through
[GitHub private vulnerability reporting](https://github.com/tomymaritano/sumo/security/advisories/new).

Include the affected component (server or mobile), steps to reproduce and the impact you expect.
You should get a first reply within 7 days.

## Scope

Sumo is a single-user prototype. `EXPO_PUBLIC_APP_TOKEN` ships to the client by design and is only a
prototype access code; see the README. Never commit `.env` files or API keys: secret scanning with
push protection is enabled on this repository.
