# The Side Hustle Finder

`lib/recommend.ts` compares a visitor's answers with every active listing, using plain rules. It costs nothing to run and explains each match.

**A platform is removed when** it excludes the country, pays only through services that do not work there or that the visitor cannot use, does not run on their devices, costs more than their budget, or expects professional experience from a beginner.

**The remaining platforms score points** for matching skills, payout method, country and experience, and for having verified details. Affiliate and sponsored status is never used. No more than three results come from one category.

## Adding an AI model later

Write a second object with the same `Recommender` interface and return it from `getRecommender()`. Two things keep results safe:

- Use `ruleBased` first and let the model only reorder or explain those matches, so it cannot invent a platform or ignore a country restriction.
- Fall back to `ruleBased` if the request fails or runs out of budget.

Keep the API key in an environment variable, and mention the provider in the privacy policy, because answers would leave your server.
