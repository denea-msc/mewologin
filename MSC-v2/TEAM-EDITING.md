# Team collage

The initial layout matches Figma node 1405:49, with origin (213, 9518) and a 1549 × 789.012 canvas.

Edit `js/team-data.js`:
- `members` contains each person’s id, name, description, location, default image and hover image. Mirroring travels with the person. Both portrait states use bottom-aligned contain sizing: the complete image fits each slot without cropping or stretching.
- `slots` contains each fixed position’s id, initial memberId, x, y, width, height, layer and optional corner radius. Larger layer values appear in front.
- Add or remove a person and their corresponding slot together. Keep each initial memberId unique.

The Shuffle button randomly assigns the existing people to these slots. Position, size and stacking remain fixed; both images and the details panel follow the person. Reloading restores the Figma arrangement.

Images are local originals from Downloads/team, with tN.png and tNh.png pairs. Frank is t20 and Josh is t21; their descriptions and locations remain empty because none were provided. Denea is t18 and Mat is t19.

Hover lifts a portrait by 3 screen pixels without enlarging it or changing its layer. Other portraits receive a 10% white tint. Subtle 0.2px edge smoothing remains applied to both portrait states. Details panels use 20px names and 16px body text, with a 320px maximum width and a 6px portrait gap where space permits.

`js/team-masks.js` stores alpha hit masks for all 22 default portraits. Regenerate these when changing default PNGs so transparent corners remain pass-through targets.
