# BBHub website

The site is static. After editing `i18n.js`, `policy.js`, or `terms.js`, run
`node sync-static.js` and commit the updated `index.html`. Run
`node sync-static.js --check` to verify that the Traditional Chinese fallback
matches those sources. With JavaScript unavailable, all pages remain visible
and their existing fragment links navigate to the corresponding sections.
Run `node --test` for the consent regression tests.

The site currently has no non-essential cookie or tracking integrations.
Versioned choices are stored in localStorage and restored as preferences, not
as authorization to activate non-essential integrations. Legacy, malformed,
or unreadable choices are not restored. If saving fails, the site attempts to
remove the previous choice, and warns that it may reappear if removal fails.
No browser-only mechanism can guarantee a withdrawal survives a reload if all
persistent writes and removals are blocked. Future non-essential integrations
must not use restored positive choices as authorization; they require a design
that obtains valid consent again and stops immediately upon withdrawal.
