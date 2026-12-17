# Font files: where they come from

All fonts are self-hosted, latin subset, woff2, from the Fontsource npm packages, under the SIL Open Font License 1.1 (licence text of each family in `LICENSE-<family>.txt` next to the files; the OFL allows self-hosting and embedding as long as the licence travels with the files).

- Inter and Libre Baskerville (pair `classic`) come from the two `@fontsource` devDependencies in `package.json` via `npm run fonts:copy`.
- The other seven families (Design settings, D5) were fetched once with `npm pack @fontsource/<name>@<version>` into a scratch folder and committed as files. They are not npm dependencies; to update one, repeat the `npm pack`, copy the same file names, update this table.
- Which pair uses which files: `src/_design/font-pairs.json`. Only the six files of the chosen pair are loaded by the browser (`/assets/css/fonts.css`).

| Package | Version | File | SHA-256 |
|---|---|---|---|
| `@fontsource/fraunces` | 5.3.1 | `fraunces-latin-400-normal.woff2` | `e558f39453a9c611908be04294b50dea5f21ae6c49b41c6e47f4115e91f90209` |
| `@fontsource/fraunces` | 5.3.1 | `fraunces-latin-700-normal.woff2` | `c38570d224b830056e69484bb9e768e1d3fa7ba4755c8891a3c6d366194d2ff3` |
| `@fontsource/fraunces` | 5.3.1 | `fraunces-latin-400-italic.woff2` | `475b154af19c6b4ef371db22078b5044a078ce2467e11ef22a7b87f77837caf3` |
| `@fontsource/fraunces` | 5.3.1 | `LICENSE-fraunces.txt` (the package's `LICENSE`) | `cd3384cafac6f2bddc3955273958a2e029f97027c8037ac539ef5744a77b579e` |
| `@fontsource/barlow-condensed` | 5.3.1 | `barlow-condensed-latin-400-normal.woff2` | `7fff1bb22e5773f0d1a55d3093068b6dac4539e8bb3ac23fb9f0a729df2c7bb4` |
| `@fontsource/barlow-condensed` | 5.3.1 | `barlow-condensed-latin-700-normal.woff2` | `3787a5a419171630e6890cfa47c4da067474d005cd0ff8dc11ec090fdc3ee2b8` |
| `@fontsource/barlow-condensed` | 5.3.1 | `barlow-condensed-latin-400-italic.woff2` | `6296ca0857e312134865254fbdea079f91ad3baaec646f0a294c26877a9e622d` |
| `@fontsource/barlow-condensed` | 5.3.1 | `LICENSE-barlow-condensed.txt` (the package's `LICENSE`) | `046ee27d8bddc6b6ee08eee53c96dbf3ec1f6df561644e018507dd8ffcb11d31` |
| `@fontsource/playfair-display` | 5.3.1 | `playfair-display-latin-400-normal.woff2` | `1fe9ad5d8b2ebd8ecb8fbd05bed1e3fdfa52dae3f1a04e1c219918442fe9394d` |
| `@fontsource/playfair-display` | 5.3.1 | `playfair-display-latin-700-normal.woff2` | `28453852ea165c47b5a941be00e418402e1407002ed87507f062a1e316328fe6` |
| `@fontsource/playfair-display` | 5.3.1 | `playfair-display-latin-400-italic.woff2` | `eabce94d4a69e439cd050755c31f9894ac8a78f93e58b063c6c01f370474e1de` |
| `@fontsource/playfair-display` | 5.3.1 | `LICENSE-playfair-display.txt` (the package's `LICENSE`) | `c052aafd2a71e90bcee6e69f475029d430a10d548c08ffcae350171f0e9668b1` |
| `@fontsource/zilla-slab` | 5.3.1 | `zilla-slab-latin-400-normal.woff2` | `ab2607313bc04e82a53aca235853a0b83463e99b3ae88b17cc963e371f8fe91c` |
| `@fontsource/zilla-slab` | 5.3.1 | `zilla-slab-latin-700-normal.woff2` | `896b6ebb8cd10aca90bdff88a5a1b648cbc0d50751740bd5a6d012007aef9ebe` |
| `@fontsource/zilla-slab` | 5.3.1 | `zilla-slab-latin-400-italic.woff2` | `1285db803447f43de11d51677826b43cd0b9a4ddf76adc5a1c2514b8c0e6c00a` |
| `@fontsource/zilla-slab` | 5.3.1 | `LICENSE-zilla-slab.txt` (the package's `LICENSE`) | `72758d2190a1f64ac28b0ae6667890f2d9032c58e981a82a76f840b6d037f0ca` |
| `@fontsource/barlow` | 5.3.1 | `barlow-latin-400-normal.woff2` | `b0a8ad37ac45f5fb22ced461576db72e44e295107aad7a9c8a7a4bad728fd03b` |
| `@fontsource/barlow` | 5.3.1 | `barlow-latin-500-normal.woff2` | `cd759df8ef9efc98fee14307b4eb5ba27f08b1f8f2f3ad2872432e25c89907a8` |
| `@fontsource/barlow` | 5.3.1 | `barlow-latin-600-normal.woff2` | `4b52ddd4836b592df0e4832b8286956883cdc651b015126bdd18f184b7f90cc3` |
| `@fontsource/barlow` | 5.3.1 | `LICENSE-barlow.txt` (the package's `LICENSE`) | `4877e0c1b66f0b16cc3ebc4801c4def24c06252f618b9229428b20c7387aa0c0` |
| `@fontsource/source-sans-3` | 5.3.2 | `source-sans-3-latin-400-normal.woff2` | `0f73f35e08cde0a2f10c109c6e01d71459d97e4099ecd9a50f1b6c0209e4de2b` |
| `@fontsource/source-sans-3` | 5.3.2 | `source-sans-3-latin-500-normal.woff2` | `3b3a8b8e4a422ff71c9ffb0836a4d48ff337a4419b878214f65d6ebe0f59fa51` |
| `@fontsource/source-sans-3` | 5.3.2 | `source-sans-3-latin-600-normal.woff2` | `14527d193b0e30bc32ef931549a246cdfd286573bb12869b7e052b8101a39d38` |
| `@fontsource/source-sans-3` | 5.3.2 | `LICENSE-source-sans-3.txt` (the package's `LICENSE`) | `18aabf190848725e2576eefb5c29ba06aac1029d02132252a7f312eac2e50cf3` |
| `@fontsource/work-sans` | 5.3.1 | `work-sans-latin-400-normal.woff2` | `418b06936717d2e9b6c7a1fb61acb7e2f40030be4b230452f96505230e7b6b41` |
| `@fontsource/work-sans` | 5.3.1 | `work-sans-latin-500-normal.woff2` | `943a4b2d8b4908cd2a41c5f92c5f370132356b51eda7444ab582fae8b37366e1` |
| `@fontsource/work-sans` | 5.3.1 | `work-sans-latin-600-normal.woff2` | `c536b548fdcb2734cdc97e0ff0bf26e6719a8b067856d7021971f52ed53a874e` |
| `@fontsource/work-sans` | 5.3.1 | `LICENSE-work-sans.txt` (the package's `LICENSE`) | `e7c426573d51f3d2e5e92254878c862344ffa0b9272f79a880f9f99010f002c7` |
