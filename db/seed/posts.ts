// Articles are Markdown. {{platforms ...}} inserts live listings from the database, so
// articles stay current when a listing changes. Options: category, q (search words in quotes), payment, country, beginner, nopaypal, limit.
type P = { slug: string; title: string; excerpt: string; topic: string; cover: string; body: string };
export const POSTS: P[] = [
  {
    slug: "best-websites-to-make-money-online", title: "Best Websites to Make Money Online: How to Choose One That Fits", topic: "Getting started", cover: "study",
    excerpt: "The best site depends on your skills, your country and how you can be paid. Here is a simple way to narrow it down.",
    body: `There is no single best website for earning online. A platform that works well for a developer in Berlin may reject a student in Lahore, or pay through a service that does not exist there. Start with three questions.

## 1. Can you actually get paid?

Check the payout method before anything else. If a site only pays through PayPal and PayPal does not operate in your country, nothing else about it matters. Every Earnova listing shows the payout methods on record and whether we could confirm them.

## 2. What do you already know how to do?

Skilled work pays more than general tasks. If you can write, design, code, teach or translate, begin with [freelancing](/opportunities?q=freelancing) or [tutoring](/category/online-tutoring).

{{platforms q="freelancing" limit=4}}

If you have no particular skill to sell yet, look at [AI training](/category/ai-training-jobs), [website testing](/opportunities?q=website+testing) or [research studies](/opportunities?q=research+studies). They ask for care and clear communication rather than a portfolio.

{{platforms q="research studies" beginner=1 limit=4}}

## 3. How soon do you need the money?

Tasks and studies can pay within weeks, but the ceiling is low. Freelancing takes longer to start and grows. [Digital products](/opportunities?q=digital+products) and [content](/category/content-creation) take longest and may never pay, so avoid relying on them for rent.

## A sensible first month

1. Choose one skilled route and one simple route.
2. Apply to three or four platforms, because acceptance is never guaranteed.
3. Withdraw as soon as you reach the minimum, so you know payment works.
4. Record hours as well as income. A platform paying $40 for 20 hours is paying $2 an hour.

The [Side Hustle Finder](/finder) does the first cut for you, using your country, time and payout methods.`,
  },
  {
    slug: "best-ai-training-jobs", title: "Best AI Training Jobs: Pay, Requirements and Payout Methods", topic: "AI training", cover: "ai",
    excerpt: "What AI training work involves, what published rates look like, and which countries face limits.",
    body: `AI training work means improving how models respond. You might compare two answers, write a difficult question, check a proof or correct code.

{{platforms category=ai-training-jobs limit=6}}

## What it pays

Published and advertised rates vary by subject. DataAnnotation lists general projects from $25 to $50 an hour and coding from $40. An index of advertised listings for December 2026 put Mercor's median at $77.50, Mindrift and DataAnnotation at $50, Alignerr at $37.50 and Outlier at $25. These are advertised rates, not typical monthly income, because the supply of projects is uneven.

## Who gets accepted

Generalist projects look for careful writing and fact-checking. Specialist projects want evidence, such as a degree, a licence or work samples. Most platforms use an assessment, and some do not explain a rejection.

## Check your country first

Country rules changed a lot in 2026. Mindrift's FAQ says new registrations are paused in Bangladesh, Ethiopia, Kenya, Nigeria and Pakistan. CrowdGen, run by Appen, says it can pay contributors in more than 200 countries. Each listing here shows the restrictions we know about.

## Getting through the assessment

- Read the guidelines twice, then do the examples.
- Explain your reasoning in full sentences.
- Check facts with reliable sources and name them.
- Do not use an AI tool to write your answers. Platforms look for this and remove accounts.

## Protect your income

Join several platforms, withdraw often and keep your own record of hours. Droughts are normal in this field.`,
  },
  {
    slug: "online-jobs-without-experience", title: "Online Jobs Without Experience: Realistic Places to Start", topic: "Beginners", cover: "student",
    excerpt: "Six kinds of online work that accept beginners, with honest notes on what each one pays.",
    body: `Plenty of online work is open to people with no CV. The trade-off is lower pay, so use these routes to build a record and move up.

## Website and app testing

You use a site and say what you think. UserTesting publishes $4 for short tests and $10 for 15 to 20 minute tests. You will not qualify for every test.

{{platforms q="website testing" beginner=1 limit=4}}

## Research studies

Prolific requires researchers to pay at least £6 or $8 an hour, which is better than most survey sites. It is open mainly to people in OECD countries and may have a waitlist.

## Transcription

[Transcription](/opportunities?q=transcription) needs good listening and grammar. GoTranscript states $0.50 to $1.20 per audio minute. Expect to spend several minutes working on each minute of audio at first.

{{platforms q="transcription" beginner=1 limit=3}}

## Conversation tutoring

Cambly asks for native-level English rather than a teaching certificate, and pays about $0.17 a minute.

## Microtasks and call reviewing

These are the easiest to join and the lowest paid. Humanatic's own FAQ mentions roughly $1 to $4.50 an hour, which is worth knowing before you start.

## Selling a simple service

Data entry, product listing, video captioning and basic design can all be sold on [freelance marketplaces](/opportunities?q=freelancing). Make two or three samples so clients have something to judge.

## Warning signs

- You are asked to pay for training, equipment or to release your earnings.
- The recruiter only uses WhatsApp or Telegram.
- Pay is far above the usual rate for simple work.`,
  },
  {
    slug: "best-platforms-that-pay-through-payoneer", title: "Best Platforms That Pay Through Payoneer", topic: "Payments", cover: "desk",
    excerpt: "Platforms with Payoneer on record, plus the minimums and fees to check before you choose it.",
    body: `Payoneer matters most where PayPal cannot receive money. It lets you collect payouts from platforms and withdraw them to a local bank account.

{{platforms payment=Payoneer limit=9}}

## Minimums differ by platform

These figures come from each platform's help pages:

| Platform | Payoneer minimum |
|---|---|
| Preply | $7 |
| Clickworker | €/$20 |
| Gengo | $20 |
| Microworkers | $20 |
| TeePublic | $20 |
| Freelancer.com | $50 |
| ProZ*Pay | $50 |
| Stepes | $50 |

Fiverr's own pages give different minimums, so check the figure in your account.

## Before you connect it

- Use the same legal name on Payoneer and on the platform.
- Compare the withdrawal fee with bank transfer or Wise when both exist.
- Withdraw larger amounts less often if the fee is fixed.
- Look at the exchange rate as well as the fee.

You can [filter the whole directory by Payoneer](/opportunities?payment=Payoneer), then add your country.`,
  },
  {
    slug: "remote-jobs-for-students", title: "Remote Jobs for Students: Flexible Work Around Classes", topic: "Remote work", cover: "typing",
    excerpt: "Work that fits a timetable, where to find it, and the visa and tax points students often miss.",
    body: `The best student work has flexible hours and teaches you something you can put on a CV.

## Fits around lectures

- **Tutoring.** Teach a subject you recently passed. You choose the hours.
- **Freelance projects.** One small client is easier to manage than daily shifts.
- **Research studies and testing.** Good for short gaps, though not dependable.

{{platforms category=online-tutoring limit=4}}

## Structured part-time roles

Look for support, moderation, community and content roles on [remote job boards](/category/remote-jobs). Use the entry-level and part-time filters, and read the country line in each advert. "Remote" often means remote within one country.

{{platforms category=remote-jobs limit=4}}

## Student-specific options

Internshala focuses on internships for students in India. MyTutor recruits university students in the UK. Handshake runs an AI training program for students and graduates in the United States.

## Two things to check

**Your visa.** International students often have limits on paid work, and online freelancing can count. Ask your university's international office.

**Your tax position.** Income from platforms is usually taxable even when no tax is taken out. Keep a record from the first payment. The [earning tracker](/dashboard/earnings) in a free Earnova account can help.

## What to avoid

Do not sell essays or sit tests for other students. It breaks university rules and can end your own studies.`,
  },
  {
    slug: "ways-to-earn-without-paypal", title: "Ways to Earn Online Without PayPal", topic: "Payments", cover: "tablet",
    excerpt: "PayPal is not available everywhere. These platforms list another way to pay you.",
    body: `PayPal does not operate in Pakistan, Turkey and several other countries, and in some places it only allows sending. You still have good options.

{{platforms nopaypal=1 limit=9}}

## The main alternatives

**Payoneer** is the most widely supported by freelance and AI training platforms. In Pakistan it can withdraw to a local bank account, and Payoneer describes a route to a JazzCash wallet.

**Bank transfer** is offered by many larger marketplaces, sometimes through Payoneer or Wise behind the scenes.

**Wise** is an option on Preply and on Mercor in regions where Stripe is unavailable.

**Airtm** appears on Outlier, CrowdGen and Clickworker.

**Crypto** is offered by some sites. Values move quickly and local rules differ, so convert only what you understand.

## What not to do

Do not open a PayPal account using a relative's address abroad or a purchased account. PayPal can hold the balance when it finds a mismatch, and you may lose the money.

## Find what works where you live

Open your [country page](/countries) to see which payout methods are blocked there, or use the [No PayPal needed filter](/opportunities?nopaypal=1).`,
  },
  {
    slug: "video-clipping-opportunities", title: "Video Clipping Opportunities: How Pay-Per-View Campaigns Work", topic: "Clipping", cover: "screen",
    excerpt: "Typical rates per 1,000 views, how budgets run out, and how to avoid rejected clips.",
    body: `Clipping campaigns pay you to cut long videos into short posts for TikTok, YouTube Shorts and Instagram Reels.

{{platforms category=video-clipping limit=4}}

## What campaigns pay

Content Rewards publishes a weekly index of its own campaigns. In the week of 8 December 2026 the median was $1.25 per 1,000 views, and it reported a median top rate of $1.50 on 14 December. The platform takes a 10% creator fee on pay-per-view campaigns, so $1.50 becomes about $1.35.

At that rate, 100,000 approved views earn about $135. Most clips get far fewer views.

## Why views do not always become money

- **The budget runs out.** A campaign can close before your views are counted.
- **There is a cap per clip.** A viral post may earn only up to the cap.
- **Views are reviewed.** Bought or bot traffic is rejected and can lead to a ban.
- **The rules were missed.** Wrong captions, tags or source footage are common reasons.

## Working method

1. Check the remaining budget before you edit.
2. Start with the strongest sentence in the video.
3. Add accurate captions.
4. Post several different clips rather than one repeated clip.
5. Label paid posts as adverts where your platform or country requires it.

## Copyright

Only use footage the campaign supplies or clearly permits. Clipping a creator without permission can cost you your account.

See [current campaigns](/campaigns), each with the date it was last checked.`,
  },
  {
    slug: "online-earning-platforms-by-country", title: "Online Earning Platforms by Country: What Changes and Why", topic: "Countries", cover: "team",
    excerpt: "Eligibility, payout routes and pay all depend on where you live. Here is how to check quickly.",
    body: `Two people can open the same website and get different answers. These are the reasons.

## Eligibility

Some platforms publish a list. Prolific accepts most OECD countries, with exceptions such as Turkey, Lithuania, Colombia and Costa Rica. Others open and close countries depending on demand, so an old review may be wrong.

## Payout routes

A platform may accept you but offer no way to pay you. Our country pages remove listings whose only known payout method does not work there.

## Pay

Some companies set rates by location. The same task can pay differently in Lagos, Manila and London.

## Start with your country page

- [Pakistan](/country/pakistan), where Payoneer and bank transfer matter because PayPal does not operate
- [India](/country/india)
- [United States](/country/united-states)
- [United Kingdom](/country/united-kingdom)
- [Canada](/country/canada)
- [United Arab Emirates](/country/united-arab-emirates)
- [Saudi Arabia](/country/saudi-arabia)
- [All countries](/countries)

## Widely available platforms

{{platforms q="freelancing" limit=6}}

## Please do not use a VPN to get around limits

Platforms check documents, IP addresses and payment details. A mismatch often appears at withdrawal, after the work is done.

If a listing is wrong for your country, use **Suggest a correction** on its page. Corrections go to our review queue.`,
  },
  {
    slug: "how-to-spot-online-earning-scams", title: "How to Spot Online Earning Scams Before You Lose Money", topic: "Safety", cover: "notes",
    excerpt: "The patterns behind fake task jobs, advance fees and copycat websites.",
    body: `Scams copy the look of real platforms. The behaviour gives them away.

## Money moves the wrong way

A genuine platform pays you. It does not ask for a deposit, a "tax" to release earnings, or a top-up to unlock better tasks. Task scams often pay a small amount first to build trust, then ask for larger deposits.

## Contact comes from nowhere

Unexpected messages on WhatsApp or Telegram offering easy work are a common opening. Real employers use their own domain and expect you to apply.

## The site is a copy

When Amazon Mechanical Turk closed on 30 September 2026, its name became useful to imitators. Type addresses yourself or use the official link on a listing, and look closely at the spelling.

## The numbers do not add up

Simple tasks pay small amounts. An offer of $300 a day for liking videos has no business behind it.

## Before you join anything

1. Find the payout rules, including the minimum.
2. Search the name with "payment proof" and "complaint", and read recent results.
3. Use a unique password.
4. Do not send identity documents by chat. Upload them only inside the official site.
5. Withdraw your first small balance as a test.

## If you have been caught

Stop paying, keep screenshots, contact your bank or card provider immediately and report it to your national fraud service. Be careful with anyone who promises to recover the money for a fee, because that is a second scam.

Found a suspicious listing here? Use **Report a problem** on the page.`,
  },
];
