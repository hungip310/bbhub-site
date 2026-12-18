# BBHub website

The site is static. After editing `i18n.js`, `policy.js`, or `terms.js`, run
`node sync-static.js` and commit the updated `index.html`. Run
`node sync-static.js --check` to verify that the Traditional Chinese fallback
matches those sources. With JavaScript unavailable, all pages remain visible
and their existing fragment links navigate to the corresponding sections.

The site currently has no non-essential cookie or tracking integrations.
Consent is deliberately requested again after every page load: a stored grant
cannot safely be reused when a subsequent withdrawal might not have been saved.
Any future non-essential integration must remain disabled until consent is
given during the current page load, and must stop immediately upon withdrawal.
