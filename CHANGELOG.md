# Visual Weaver Changelog

User-facing changes are listed by release, newest first. Changes under **Unreleased** are on the main branch but are not part of a tagged release yet.

## [Unreleased]

## [1.3.3] — 2026-12-09

- Added inline value editing for toolbar formulas and existing fractions, without opening the LaTeX modal.
- LaTeX changes now update the document live, with no separate Insert or Save step.
- Added nth root, derivative, partial derivative, absolute value, logarithm, vector, product, and inequality tools.

## [1.3.2] — 2026-12-09

- Added in-place formula editing and Bold and Font size formatting for selected equations.

## [1.3.1] — 2026-12-09

- Added direct-insert math tools and optional values on the Σ toolbar row while retaining the custom LaTeX modal and API.
- Added an opt-in Math formulas toggle to the Full editor in the Live Playground.

## [1.3.0] — 2026-12-09

- Added opt-in LaTeX formula authoring with live preview and native MathML export in the Full editor.
- Fixed website icon rendering by embedding Font Awesome paths directly in the HTML.

## [1.2.0] — 2026-12-09

- Added per-editor tool disabling and custom toolbar layouts in Full and Lite, with examples for CDN, frameworks, server templates, and WordPress.
- Documented ImgBB image uploads with a server-side Express proxy example.
- Added a Run HTML button to render the current playground output in a sandboxed preview.
- Added Previous and Next guide links and Font Awesome SVG icons across the website and documentation.
- Added Open Graph and X sharing metadata with the Visual Weaver technology showcase cover.
- Added subtle homepage hero motion that respects reduced-motion preferences.
- Added a slide and backdrop fade when opening and closing the mobile navigation drawer.

## [1.1.5] — 2026-12-09

- Automatically preview supported video links without a separate load button or playback checkbox.
- Accept ImgBB-style image upload responses alongside existing custom endpoint responses.
- Added a mobile navigation drawer with the main site links and the documentation sidebar on docs pages.

## [1.1.4] — 2026-12-09

- Added readable color names and hex values on swatch hover and keyboard focus, and expanded the text and highlight palettes.
- Added a Light / Dark switch to the live playground without changing the rest of the site theme.

## [1.1.3] — 2026-12-09

- Fixed alignment of selected video embeds and pasted iframes. Alignment is preserved when resizing and round-tripping HTML.
- Rebuilt the homepage hero to be shorter on mobile, bring the live editor into view sooner, and avoid stale site assets after deployment.

## [1.1.2] — 2026-12-09

- Added slim, theme-aware scrollbars to the editor, tool menus, and documentation.
- Added Mekholi as the first font in the Full editor’s default Font menu.

## [1.1.1] — 2026-12-09

### Fixed

- Full and Lite popup dialogs now follow the editor’s light, dark, or system theme, including fields, buttons, and the table size picker.

### Website

- Redesigned the homepage with an editor preview and a direct link to the live playground. The site and playground are dark by default, with no theme switch.

### Documentation

- Unified homepage and documentation styling and theme controls. The hero is on the homepage; documentation opens directly to the guides.

- Added jsDelivr syntax highlighting for code examples and replaced fragment navigation with standalone documentation URLs. Moved Editor settings to the top of Setup.

- Added a branded documentation hero, interactive Vanilla TypeScript and HTML CDN examples, and sticky navigation.

- Added separate setup guides for HTML/jsDelivr, Vanilla JavaScript, TypeScript, React, Next.js, Vue, Nuxt, Svelte, Angular, Node.js, Python, Flask, Django, and WordPress.
- Added editor settings and dark mode guides, copyable examples, and a documentation theme selector with System, Light, and Dark settings.
- Updated setup instructions to use the published `visual-weaver` npm package and removed competitor comparisons.

## [1.1.0] — 2026-12-09

### Added

- Standalone Visual Weaver Lite JavaScript and CSS, available on jsDelivr and through the npm subpaths `visual-weaver/lite` and `visual-weaver/lite.css`.
- Superscript, subscript, and linked article citations in Lite.

### Changed

- Full and Lite production builds now ship minified JavaScript and CSS. npm includes ESM, CommonJS, browser builds, and TypeScript declarations.
- The playground switches between the separate Full and Lite builds while preserving the current draft.

## [1.0.0] — 2026-12-09

### Added

- Initial tagged release with top and selection-based floating toolbars, rich-text formatting, keyboard shortcuts, and an essentials-only Lite preset in the full bundle.
- Image captions and previews, video previews, selectable and resizable media and tables, contextual table row and column insertion, and a visual table-size picker.
- Linked superscript citations, an automatically generated References section, and backlinks to the article.
- GitHub Pages playground, framework integration examples, and version-pinned jsDelivr assets.

[Unreleased]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.3.3...main
[1.3.3]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.5...v1.2.0
[1.1.5]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.4...v1.1.5
[1.1.4]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.3...v1.1.4
[1.1.3]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.2...v1.1.3
[1.1.2]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.1...v1.1.2
[1.1.1]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/KEHEM-IT/Visual-Weaver/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/KEHEM-IT/Visual-Weaver/tree/v1.0.0
