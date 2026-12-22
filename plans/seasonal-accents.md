# Seasonal accents for the logo and booking actions

**Design approved.** The approval gallery is attached to the planning chat. Its December desktop and 320 px mobile-menu captures are the placement reference. The interactive source is `~/.local/share/salonx-audits/seasonal-accents-20261222/index.html`, with artwork in `art.js` in the same directory. Use the gallery for review if the local preview is unavailable.

## Design

Keep the existing logo, typography, colors, labels, spacing, dimensions, links, analytics, and focus and tap behavior. Place the small logo accents just outside its physical upper-right and lower-left corners in every locale. Place distinct Book and Call artwork along the top edge of each action. Reduce the artwork size on compact controls. December uses holly and a snowflake at the logo, a broad snowcap on Book, and a shorter angled drift with two tiny flakes on Call.

Use the approved artwork sequence from January to December: frost, Valentine’s hearts, first green and clover, spring rain, lilac blossoms, early summer sunshine, summer waves, late-summer petals, turning leaves, pumpkins, first flurries, and Christmas holly and snow.

## Implementation

1. Keep one calendar that maps numeric months to the approved artwork. In the shared localized layout, select the month once per document load with `Intl.DateTimeFormat` and `America/Toronto`. Use a small client-side bootstrap compatible with the existing rendering and hydration. A visitor's current clock supplies the instant. Refreshing after Toronto midnight on the first loads the new theme, including December to January, regardless of the visitor’s time zone or the age of the page HTML. Client navigation within the current document keeps the same theme. With JavaScript unavailable the original controls render and work.
2. Mark the logo in `Header`, the booking actions in the desktop header and open mobile menu, site-owned Book and Call buttons across localized pages, and the two actions in `StickyCtaBar`. Reuse `Button` and `BookCta` wherever they own the target, and preserve `StickyCtaBar` consent visibility and Arabic ordering. Scope the treatment to site-owned booking controls. The Directions action, general-contact text links, and embedded or standalone widget controls are outside this scope.
3. Render the artwork as empty, absolutely positioned CSS decorations with `pointer-events: none` and no motion. Use compact sizes at the 320 px mobile layout and the 768 px desktop breakpoint. Keep theme selection independent of locale and consent. The change needs no data migration. Reverting the feature restores the original presentation, and the old and new builds can serve together during rollout.

## Evidence required at implementation

- Run the repository’s lint, relevant Vitest and Playwright checks, and production build.
- Verify the theme on a full reload immediately before and at first-of-month midnight in standard time and daylight time, including December to January, with a browser in another time zone. Verify the localized page works with JavaScript disabled.
- Compare control bounding boxes, accessible names, links, pointer hit targets, and focus outlines to the original. Cover desktop, mobile, the open mobile menu, and the floating bar in French, English, Spanish, and Arabic. At 320 px verify clearance from the logo, navigation and button contents. Check the 768 px desktop breakpoint and the public booking surfaces beyond the homepage.
