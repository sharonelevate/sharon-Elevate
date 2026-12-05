# Testimonials

One folder per testimonial: `src/testimonials/<client-name>/testimonial.json`, plus an optional photo or logo in the same folder.

## The rule that protects you
A testimonial is shown publicly **only** if its file says `"permissionToPublish": true`. Anything else is skipped by the build and never reaches the website. Placeholder entries hide themselves automatically as soon as one real, approved testimonial exists.

## Workflow
1. A client sends feedback (by email, message, or the form on `/testimonials/`).
2. Run `npm run new-testimonial -- "Client full name"`. It is created **unpublished**.
3. Copy the client's words in exactly as written. Don't edit or invent anything. If you must shorten it, get the client's OK.
4. Once the client has confirmed in writing that you may publish it, note that in `permissionRecord` (for example "Email 12 Jan 2027") and set `"permissionToPublish": true`.
5. Run `npm run build` / push to GitHub.

To remove one, set `"permissionToPublish": false` or delete its folder.

## Fields
| Field | Notes |
|---|---|
| `name` | Required. Client's full name. |
| `business` | Business name. |
| `role` | Client's role. |
| `image` | Optional photo or logo file in this folder. Leave `""` to show initials. |
| `imageType` | `photo` (round) or `logo` (square, white background). |
| `text` | Required. The testimonial. |
| `rating` | Whole number 1 to 5, **only if the client volunteered one**. Leave `null` otherwise; no stars are shown. |
| `service` | Service received. |
| `permissionToPublish` | `true` only with the client's permission. |
| `permissionRecord` | Your own note of where/when permission was given. Not shown publicly. |
| `featured` | `true` puts it first and in the homepage slider (up to 6). |
| `date` | `YYYY-MM`. |
| `placeholder` | Leave `false` for real testimonials. |

## About the feedback form
The form on `/testimonials/` is only a front end. It sends nothing until you set `testimonialEndpoint` (or `formEndpoint`) in `src/js/config.js` to a form service such as Formspree or Web3Forms. Submissions then arrive in your inbox. They are **not** stored on the website and are **never** published automatically: you review each one and add the file yourself.
