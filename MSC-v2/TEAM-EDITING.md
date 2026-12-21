# Team collage

The initial layout matches Figma node 1440:114, with origin (230, 9518) and a 1487 × 758.455 canvas.

Edit `js/team-data.js`:
- `members` contains each person’s id, name, description, location, default image, hover image and reactionImage (the S version). Mirroring travels with the person. Both portrait states use bottom-aligned contain sizing: the complete image fits each slot without cropping or stretching.
- `slots` contains each fixed position’s id, initial memberId, x, y, width, height, layer and optional corner radius. Larger layer values appear in front.
- Add or remove a person and their corresponding slot together. Keep each initial memberId unique.

The Shuffle button randomly assigns the existing people to these slots. Position, size and stacking remain fixed; both images and the details panel follow the person. Reloading restores the Figma arrangement.

Images are local originals from Downloads/team, with tN.png and tNh.png pairs. Frank is t20 and Josh is t21; their descriptions and locations remain empty because none were provided. Denea is t18 and Mat is t19.

Hover lifts a portrait by 3 screen pixels without enlarging it or changing its layer. Other portraits receive a 10% white tint. Subtle 0.2px edge smoothing remains applied to both portrait states. Details panels use 20px names and 16px body text, with a 320px maximum width and a 6px portrait gap where space permits.

`js/team-masks.js` stores alpha hit masks for all 22 default portraits. Regenerate these when changing default PNGs so transparent corners remain pass-through targets.

## Bowling

Bowling opens the collage at 101.2% scale with a bottom-centered ball. The ball and its prompt both start the six-frame curved roll. About 75% of the team (17 of 22) run to their nearest side after the staged S holds; the remaining neighbouring people topple together in a brief chain reaction when the ball reaches the cluster center, then settle visibly flat on the ground. Roll again resets the round; Exit bowling or Escape restores the regular collage and Shuffle.

In `js/team-data.js`, `bowling.escapeRatio` controls the proportion who run away. Leave `bowling.hitIds` as `[]` for a random cluster of neighbouring portraits each round. To choose exactly who gets hit, set it to member IDs such as `["t0", "t20"]`. This uses identities, so it also works after shuffling.

The six original images are `assets/team/bowling/ball-1.png` through `ball-6.png`. They load only when Bowling is opened. Motion is shortened when reduced motion is enabled.

Bowling proportions follow the supplied reference: the visible ball is roughly 19% of the team width, with an approach gap around 17%. The play area scales to fit the viewport; mobile keeps enough room for the roll prompt.

The roll lasts about 6.05 seconds, uses the original six-step curved hook aimed at the bounding center of the remaining group, and crossfades the six supplied frames. Default remaining pins are selected randomly from the tightest neighbourhoods in the current shuffled layout; each group stays within 15% of the smallest available cluster diameter. Falls begin only at group impact, staggered by 20ms each (80ms across five people). Bowling portraits are another 15% larger than the previous 88% presentation (now 101.2%); the ball retains its previous size.

The roll prompt sits 15px lower than before and bounces upward by 10px with a slight wobble over a lively 1.1-second loop. Reduced-motion settings disable this hint animation. The approach area adapts to viewport height to keep the enlarged team and ball usable.

The final ball scale is 0.391 (15% larger than its former 0.34 impact size). While ready, the ball sways 5px left and right in a 1.8-second loop. Clicking freezes the current lateral offset before rolling, avoiding a sideways snap; replay and exit clear that offset. Reduced motion disables both idle animations.


## S portrait reaction sequence

All three portrait states live in `assets/team`: tN.png (default), tNh.png (hover), and tNs.png (reaction). `reactionImage` in each member record selects the S file. Bowling loads and decodes these images before the round; they follow person identities after Shuffle.

Normal timing from clicking Roll:
- 0s: the first 16 runners instantly show S and stay in place.
- 2.5–3.5s: those first runners fade sideways over one second.
- 3.5s: the random late runner changes to S and holds for 1.5 seconds.
- 5–6s: the late runner fades sideways over one second.
- 6s: every runner is gone; the hit group changes to S immediately.
- 6.05s: the unchanged six-step hook reaches the cluster center. S remains visible through the flat fall.

Replay and Exit restore default portrait states. Reduced-motion mode shortens these intervals proportionally. Ball frames are nested inside `assets/team/bowling`; the former sibling `assets/bowling` directory is removed.

The late runner is randomly selected from the three escapees nearest the hit cluster center. The Bowling button shows a loading spinner while the game images decode.
