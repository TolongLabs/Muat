# Muat Design System

Muat adapts [Last Light](https://github.com/TolongLabs/Gostan/blob/5e8f7755d80ebc15ba1aff7d2bd50daf34359840/docs/DESIGN.md)
for a loading dock. Use compact, warm surfaces, bold editorial headings and clear readings.
Keep the interface calm and specific. Preserve the loader's exact words, mixed-language
input, carton IDs and units. Use spacing, alignment and changes of surface to group content.

## Colour and Material

Choose a semantic role rather than a hex value. The theme follows the OS on first visit;
the switch saves a preference without changing routes. The source of truth is
[`src/app/globals.css`](../src/app/globals.css).

| Role                | Light     | Dark      | Use                                                  |
| ------------------- | --------- | --------- | ---------------------------------------------------- |
| Canvas              | `#F8F3F0` | `#140F0D` | Workspace background                                 |
| Header / field      | `#FFFCFA` | `#1C1715` | Masthead and input surfaces                          |
| Card                | `#FFFCFA` | `#231C19` | Raised content and overlays                          |
| Text                | `#211712` | `#FFF5EF` | Headings and body copy                               |
| Secondary text      | `#52443D` | `#DBCCC3` | Units, captions and supporting copy                  |
| Primary             | `#EE4D2D` | `#EE4D2D` | Main action; dark label                              |
| Primary hover       | `#D73211` | `#D73211` | Hovered primary action; white label                  |
| Accent              | `#FF7337` | `#FF7337` | Selected control or highlight; dark label            |
| Soft tint           | `#FFF1EC` | `#3B2119` | Intro panels and selected navigation                 |
| Primary ink / focus | `#A8250E` | `#FFAD94` | Links, active labels and focus rings                 |
| Success             | `#26AA99` | `#26AA99` | Checked or approved; dark label on fill              |
| Warning             | `#FFB000` | `#FFB000` | Clarification or approval needed; dark label on fill |
| Danger              | `#D0011B` | `#D0011B` | Invalid or blocked; white label on fill              |

Use `text-success-ink`, `text-warning-ink` and `text-danger-ink` for status text on neutral
surfaces. Pair colour with a plain-language label or icon. Use a 16 px stipple only on quiet
intro surfaces, never behind dense readings. Use a hairline and soft material shadow rather
than glow; keep text on sufficiently opaque surfaces for a projector. Aim for at least
4.5:1 contrast on ordinary text and 3:1 on meaningful icons and control boundaries.

## Type and Geometry

| Role                     | Face            | Treatment                                             |
| ------------------------ | --------------- | ----------------------------------------------------- |
| Wordmark                 | Unbounded Bold  | 22 px, −5% tracking                                   |
| Editorial heading        | DM Sans Bold    | 48 px desktop, 39 px phone, tight leading             |
| Editorial lead           | DM Sans Regular | 18–20 px in the workspace                             |
| UI and body              | Geist           | 14–16 px; use the named type utilities for primitives |
| Identifiers and readings | Geist Mono      | 14 px; enlarge critical readings                      |

Use the shadcn primitives for fields, buttons and cards. Keep their 6 px material radius and
12 px floating radius. Workspace controls can use 8–12 px radii and panels 16–20 px.
The workspace uses 12 px card gaps and 24 px gutters; stack content on small screens.
Keep values with their units and wrap translated copy and long quotes. Allow 44 px of target
area for icon actions.

## Navigation and Feedback

- Keep the wordmark and subtitle in the masthead. Plan, Crew View and Proof share one nav.
  Expose the current page with `aria-current` and distinguish it with more than colour.
- Make focus visible. Name icon buttons by action (such as “Switch to dark theme”). Keep
  labels visible while editing fields, retain values on errors and explain how to recover.
- A clear state says what happened: approved, waiting for an answer, or blocked by a check.
  Show the rule's original quote and scope. Never present an unchecked plan as crew-ready.
- Preserve measurements, labels and reasons when changing theme or reflowing the layout.
  If the 3D view is unavailable, provide the same readings and evidence in a flat view.
