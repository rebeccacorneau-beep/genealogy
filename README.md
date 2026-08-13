# Corneau / Parkinson Family Tree

An interactive, browsable family tree. Pick any person and see the tree from
**their** point of view — ancestors fanning up, descendants flowing down, spouse
beside them — then click any relative to re-center on them. Pan, zoom, search,
and open each person to read their vitals and view attached documents and photos.

Built as a plain static website (HTML/CSS/JS + [D3](https://d3js.org/)). No build
step, no server, no framework — so it is easy to host and easy to keep editing
for years.

---

## Quick start

Because browsers restrict `file://` pages, run a tiny local server from this
folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

(Any static server works — `npx serve`, VS Code Live Server, etc.)

## How to use it

- **Search** for anyone by name in the top bar.
- **Click a person** to make them the focal point ("point of view").
- **Drag** to pan, **scroll** to zoom, or use the on-screen zoom / fit buttons.
- **Ancestors / Descendants** steppers show more or fewer generations.
- The **detail panel** on the right shows the full name breakdown, birth/death,
  notes, attachments, and clickable lists of parents, spouse, siblings, children.
- The URL updates with `#person-id`, so you can bookmark or share a specific
  person's view.

---

## The data

All genealogy data lives in **`data/family-data.js`** as one object,
`window.FAMILY_DATA`. It is plain, readable JSON that you can edit by hand.

Each person stores **only their own facts plus their biological parents.**
Spouses, children, and siblings are computed automatically by the site — so you
never have to update both sides of a relationship.

```js
{
  "id": "jane-smith-1900",          // unique, url-safe; never reuse
  "first": "Jane",
  "middle": "Ann",
  "maiden": "Smith",                 // birth surname (shown when it differs)
  "last": "Doe",                     // current/married surname
  "sex": "F",                        // "M" | "F" | ""  (used for card color only)
  "birth": { "date": "March 3, 1900", "place": "Montreal, Quebec" },
  "death": { "date": "1975", "place": "" },
  "notes": "Free text — stories, uncertainties, sources.",
  "parents": ["father-id", "mother-id"],   // 0–2 existing ids
  "spouses": [],                     // usually leave empty (auto-derived)
  "photo": "assets/people/jane-smith-1900/portrait.jpg",
  "attachments": [
    { "type": "birth-certificate", "label": "Birth certificate",
      "file": "assets/people/jane-smith-1900/birth.jpg" }
  ]
}
```

Dates are free text — write them however you have them (`"1900"`, `"circa 1665"`,
`"March 3, 1900"`, `"Before Oct 1855"`). The site pulls the year out for the small
labels on the cards and sorts by it.

### Adding a person

1. Add a new object to the `people` array in `data/family-data.js`.
2. Give it a unique `id`.
3. Point `parents` at the ids of people already in the file.
4. Refresh the page. Their children/siblings/spouse appear automatically wherever
   the other end of the relationship exists.

To **link a new child** to existing parents, you only edit the child (set its
`parents`). To record a **marriage with no children yet**, add each spouse's id
to the other's `spouses` array.

### Attachments and photos

Drop files under `assets/people/<person-id>/` and reference them:

- **`photo`** — a single portrait shown in the detail panel and as the avatar.
- **`attachments`** — any number of documents or images (birth/marriage/death
  certificates, photos, letters, census records…). Images show as thumbnails;
  other files (PDFs, etc.) show as a document tile. Each opens in a new tab.

`assets/people/cara-corneau/` contains **sample placeholder files** that
demonstrate the feature — replace or remove them.

### Optional: regenerate from the seed script

The original tree was reconstructed from the source PDF by
`dev/build_data.py`, which writes `data/family-data.js`. You can keep editing the
JSON directly and ignore the script, **or** edit the script and regenerate:

```bash
python3 dev/build_data.py
```

The script validates that every `parents`/`spouses` id actually exists, which is
a handy check. If you go the hand-edit route, the script will fall out of date —
that's fine; pick one source of truth.

---

## Hosting it (free, via GitHub Pages)

1. Push this repository to GitHub.
2. Settings → Pages → Build and deployment → Source: **Deploy from a branch** →
   pick your branch and `/ (root)`.
3. Your tree will be live at `https://<user>.github.io/<repo>/`.

Everything is self-contained (D3 is vendored in `js/vendor/`), so it also works
offline once served.

---

## Project layout

```
index.html            markup + script order
css/styles.css        the "heritage" theme
js/data.js            loads FAMILY_DATA, derives children/siblings/spouses, search
js/tree.js            the interactive hourglass chart (D3): layout, zoom, refocus
js/app.js             detail panel, search box, history, wiring
js/vendor/d3.v7.min.js  vendored D3 (no CDN needed)
data/family-data.js   THE DATA — edit this
assets/people/<id>/   photos & documents per person
dev/build_data.py     one-time seed generator + id validator
```

---

## Ideas for where this can grow

See the notes shared alongside this project, but a few natural next steps:
timeline / map views, marriage dates and places as first-class fields, sources &
citations, GEDCOM import/export, a small form-based editor so data can be added
without touching JSON, and privacy controls for living people.
