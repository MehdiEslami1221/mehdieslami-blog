# Automated articles

One folder per primary-source story, with article.json and an original or licensed cover.png (up to 5 MB). Use the source's canonical HTTPS URL and an existing published category ID. JSON fields are source, categoryId, fa and en. Each language has title, slug, excerpt, tags, sections (heading and paragraphs), sourceLabel, seoTitle, seoDescription, alt and caption. Credit any licensed image as required.

The import workflow publishes both articles with reciprocal references in one transaction and records a receipt. Subsequent imports skip the same source even if an editor later changes or removes its articles. Configure SANITY_CONTENT_TOKEN as a repository Actions secret with content and image write access to the blog dataset. Existing site builds remain independent. The normal Pages workflow rebuilds published content.
