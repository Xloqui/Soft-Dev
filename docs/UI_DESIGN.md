# UI design (Phase 3 redesign)

The December 2026 redesign replaced the notebook look with a modern campus look that keeps the CIT-U maroon and gold. Two AI design skills guided it, as our professor asked:

- **ui-ux-pro-max** generated a starting design system for "campus lost and found, student web app" and its UX checklist (contrast, 44 px touch targets, visible focus, reduced motion, no emoji icons, mobile-first).
- **frontend-design** pushed the look away from template defaults toward one idea that belongs to this app: **lost-and-found hang tags**.

## Colours

| Name | Hex | Used for |
|---|---|---|
| Maroon | `#7a1c24` | Buttons, links, highlights |
| Deep maroon | `#4a0f15` | Menu, login panel, phone title bar |
| Gold | `#f2b705` | Main action buttons, the selected menu item |
| Manila | `#ecdcb2` | Hang tags, the photo area of found item cards |
| Canvas | `#f2f1ee` | Page background |

Dark mode follows the phone or computer setting automatically.

## Fonts

- **Bricolage Grotesque**: headings and numbers.
- **Atkinson Hyperlegible**: everything else. It was made for readability, and its slashed zero keeps student IDs and times clear (0 vs O).

## Layout

- **Computer:** maroon menu on the left, page on the right.
- **Phone:** title bar on top and a bottom menu, like a phone app.

## Animation (library: Motion)

| Where | What moves | Why |
|---|---|---|
| Login and register | The four step tags drop onto the rail and sway gently. Hovering a tag swings it. | The one big "first impression" moment |
| Menu | The gold highlight slides to the page you pick | Shows where you went |
| Student / staff switch | The maroon highlight slides | Shows which login you chose |
| Every page | Fades in when opened | Smooth page change |
| Reports and found items | Cards slide out when removed and appear when added | Shows what changed |
| Pop-ups | Scale in over a blurred background | Shows focus moved |
| Toasts | Spring up from the bottom | Confirms an action |
| Unread badge | Pops when the number changes | New notice |

If someone turned off animations on their device ("reduce motion"), the app turns them off too.

## Rules for new UI

- Use the classes and colour variables in `src/index.css`.
- Use `<Icon name="..." />` from `src/components/Icon.jsx` instead of emoji.
- Only animate something when it answers what the user did, except for the login tags.
- Check every page on a phone-sized window (390 px wide) before opening a PR.
