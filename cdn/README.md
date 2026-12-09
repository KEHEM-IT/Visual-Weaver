# Visual Weaver CDN assets

These generated browser assets are tracked so jsDelivr can serve tagged GitHub releases without an npm publication. Do not edit them by hand. Before cutting a release, run `npm ci` and `npm run build`, copy `dist/visual-weaver.css` here, and copy `dist/visual-weaver.umd.js` here without the source-map comment. Commit the assets and pin the documentation URLs to the new release tag.
