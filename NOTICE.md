# Data notice

## Emoji data

Emoji sequence data is derived from Unicode `emoji-test.txt`, version 18.0 (2026-04-30), © Unicode, Inc. Unicode Data Files are made available under the Unicode License v3 and the [Unicode Terms of Use](https://www.unicode.org/terms_of_use.html).

## Word list

The word list in `src/data/words.json` is derived from the English 1-gram frequency list in [`orgtre/google-books-ngram-frequency`](https://github.com/orgtre/google-books-ngram-frequency), which is based on the [Google Books Ngram Corpus](https://storage.googleapis.com/books/ngrams/books/datasetsv2.html). The upstream frequency list is licensed under the [Creative Commons Attribution 3.0 Unported License](https://creativecommons.org/licenses/by/3.0/).

Changes for this project: entries were lowercased, filtered to ASCII letters, and deduplicated. The resulting 9,996-entry list is distributed under the repository's MIT License, with the upstream attribution above.

The MIT license in `LICENSE` covers the application code and the derived word list. The upstream data sources above remain subject to their own attribution terms.

## Bundled code

The production bundle includes React, React DOM, and Scheduler. These packages are available under the MIT License; copyright © Meta Platforms, Inc. and affiliates. See the [React license](https://github.com/facebook/react/blob/main/LICENSE) for the full notice.
