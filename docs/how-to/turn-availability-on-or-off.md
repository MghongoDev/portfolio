# Turn the Availability line on or off

The hero shows "Open to data and AI engineering roles" while you are looking for work.

1. Open `src/lib/site.ts`.
2. Set `openToRoles` to `false` to hide the line, or `true` to show it.
3. Update the home row in `tests/smoke/routes.test.ts`. It checks for the line's text, so it fails when the line is hidden. Change its `contains` to text the home page always shows, such as `"Systems that shipped."`.
4. Run `npm run test:routes`, then push.

With the line hidden, the hero buttons keep the spacing they had before the line existed.

To change the wording, edit the text in `src/components/hero.tsx` and the matching `contains` in the route test. Keep it to one short line: it sits between the name and the buttons, and anything longer competes with the name.
