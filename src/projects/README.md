# Portfolio projects

One folder per project: `src/projects/<project-name>/`. Each folder holds a `project.json` and that project's images. The portfolio grid, category filters, homepage "featured" row, detail pages and sitemap are all generated from these folders. Nothing else needs editing.

## Add a project
1. Run `npm run new-project -- "Client name"`. This creates a folder with a ready-to-fill `project.json`. It starts as a hidden draft.
2. Drop the images into that folder (any `.jpg`, `.png`, `.webp`).
3. Fill in `project.json` (fields below), set `"draft": false`.
4. Run `npm run build` (Cloudflare Pages does this automatically when you push to GitHub).

## Edit a project
Change its `project.json` or swap its images, then rebuild.

## Remove a project
Either set `"draft": true` (hides it, keeps the files) or delete the folder.

## Fields
| Field | Notes |
|---|---|
| `name` | Required. Project or business name. |
| `industry` | Required. |
| `category` | Required. Becomes a filter button automatically; new categories appear on their own. |
| `description` | Required. Separate paragraphs with `\n\n`. |
| `services` | List of services delivered. |
| `image` | Featured image file name (in this folder). Leave `""` to show generated placeholder art. Suggested: 1260 x 780 px (about 21:13). |
| `imageAlt` | Optional description of the featured image, for accessibility. |
| `gallery` | List of image file names, or `{ "file": "x.jpg", "alt": "description" }`. Opens in a viewer. |
| `url` | Live website, must start with `https://`. Leave `""` for none. |
| `status` | `completed`, `in-progress` or `ongoing`. |
| `featured` | `true` shows it on the homepage and gives it a Featured badge. The first 3 featured projects appear on the homepage. |
| `placeholder` | `true` marks it as a placeholder and keeps it out of the sitemap. Set `false` for real work. |
| `draft` | `true` hides the project. |
| `date` | `YYYY-MM`. Newest first. |
| `objectives`, `technologies` | Optional lists. |

Only publish client work you have permission to show. Do not add results or numbers you cannot back up. The build stops with a clear message if a required field or image file is missing.

Folders starting with `_` (such as `_template`) are ignored.
