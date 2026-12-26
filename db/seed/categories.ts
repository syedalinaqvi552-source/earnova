type C = { slug: string; name: string; icon: string; image: string; method: string; tagline: string; description: string; how: string; process: string };
const c = (slug: string, name: string, icon: string, image: string, method: string, tagline: string, description: string, how: string, process: string): C =>
  ({ slug, name, icon, image, method, tagline, description, how, process });

export const CATEGORIES: C[] = [
  c("ai-training-jobs", "AI Training Jobs", "BrainCircuit", "ai", "Paid per hour or per task for improving AI answers", "Rate, write, label and record for AI", "AI companies pay people to write prompts, compare chatbot answers, check facts, label data and record speech. General projects suit careful beginners, while coding, science, law and medicine projects pay more.", "You join a contributor platform, pass an assessment and work on projects when they open. Work comes in waves, so most people use more than one platform.", "Register, complete the skills or language assessment, verify your identity, then accept projects from your dashboard."),
  c("video-clipping", "Video Clipping", "Clapperboard", "screen", "Paid per 1,000 verified views", "Turn long videos into short clips", "Creators and brands pay clippers to cut streams, podcasts and videos into short posts. Pay follows verified views, usually with a budget and a cap per clip.", "Pick a campaign, follow its rules on source footage and captions, post from your own account and submit the link. Payment depends on views passing review before the budget runs out.", "Connect your TikTok, YouTube or Instagram account, join a campaign, post clips and submit the links."),
  c("remote-jobs", "Remote Jobs", "Globe", "study", "Salary, contract or project pay", "Jobs and freelance work from anywhere", "Salaried roles, contracts and freelance projects you can do from home, including translation, transcription and voice work. Always check country, time-zone and work-permit limits before applying.", "On job boards you apply to the employer. On freelance marketplaces you publish a profile, agree the price, and the platform holds payment until delivery. Genuine employers never charge for an interview, equipment or training.", "Create a profile or CV, filter by country, apply or send a proposal, then complete any skills test or interview."),
  c("microtasks", "Microtasks", "ListChecks", "tablet", "Paid per small task", "Short tasks, tests, surveys and studies", "Small paid jobs such as checking a search result, testing a website, answering a survey or joining a research study. They are easy to start, and most pay little per task.", "Tasks appear in a feed and pay a fixed amount once approved. Surveys and tests often screen you first, so expect to qualify for only some. Check the payout minimum before you invest time.", "Sign up, complete any qualification or profile questions, then start with short tasks to learn how approval works."),
  c("content-creation", "Content Creation", "PenTool", "dev", "Ad revenue, subscriptions, tips or sales", "Build an audience that pays", "Video, writing, streaming, podcasts and games can earn from adverts, memberships, sales and supporters once you meet each platform's rules.", "Most platforms set eligibility rules for followers, views and country. Income usually starts slowly and grows with consistency.", "Publish original work, reach the program threshold, then apply for monetization."),
  c("ugc", "UGC Opportunities", "Video", "imac", "Paid per video or photo set", "Make content for brands, no audience needed", "Brands buy user-generated content to run in their own adverts. You are paid for the footage, not for your follower count.", "You apply to a brief, film to the instructions and deliver files. Agree usage rights and revisions before filming.", "Build a small portfolio, create a profile and apply to open briefs."),
  c("influencer-campaigns", "Influencer Campaigns", "Megaphone", "meeting", "Paid per post or campaign", "Get paid to feature brands you like", "Influencer platforms match creators who have an audience with brands that want sponsored posts.", "You connect your accounts, set rates and accept campaigns. Sponsored posts must be labelled as advertising.", "Connect your social accounts, complete a media profile and apply to campaigns."),
  c("online-tutoring", "Online Tutoring", "GraduationCap", "teach", "Paid per lesson, per hour or per minute", "Teach what you know", "Tutoring platforms cover languages, school subjects, music and professional skills. Some need a degree, while many accept strong subject knowledge.", "Marketplaces let you set a price and take commission. Tutoring schools pay a fixed rate and send you students.", "Record an introduction video, submit proof of knowledge and open your calendar."),
  c("virtual-assistant", "Virtual Assistant Jobs", "CalendarCheck", "typing2", "Paid per hour or monthly retainer", "Keep a business running remotely", "Virtual assistants manage inboxes, calendars, customer messages and research for businesses.", "Agencies match you with clients and handle billing. Working directly with clients pays more but you do the selling.", "Submit a CV, complete a skills test and interview, then get matched with a client."),
  c("passive-income", "Passive Opportunities", "Sprout", "hero", "Royalties, commission, sales or small ongoing rewards", "Set up once, earn over time", "Digital products, print on demand, affiliate links, referrals, stock media and apps can keep earning after the initial work. Truly hands-off options usually pay very little.", "Expect effort first and income later. You must disclose affiliate links. Be wary of anything that promises guaranteed returns or asks for a deposit.", "Upload your work, join the program or install the app, connect a payout method and check results monthly."),
];

/**
 * Finer kinds of work used in the starter data. Each one is filed under a category above, but keeps its own
 * payment description and stays searchable by name. `skill` is added to listings that do not already mention it.
 */
export const KINDS: Record<string, { into: string; name: string; method: string; skill?: string }> = {
  "data-annotation": { into: "ai-training-jobs", name: "Data Annotation", method: "Paid per task, per label or per hour", skill: "Data annotation" },
  "freelancing": { into: "remote-jobs", name: "Freelancing", method: "Paid per project or per hour by clients" },
  "audio-call-reviewing": { into: "microtasks", name: "Audio and Call Reviewing", method: "Paid per call, per track or per audio minute", skill: "Listening" },
  "transcription": { into: "remote-jobs", name: "Transcription", method: "Paid per audio minute", skill: "Transcription" },
  "translation": { into: "remote-jobs", name: "Translation", method: "Paid per word, per hour or per project", skill: "Translation" },
  "voice-recording": { into: "remote-jobs", name: "Voice Recording", method: "Paid per recording, per finished hour or per project", skill: "Voice-over" },
  "website-app-testing": { into: "microtasks", name: "Website and App Testing", method: "Paid per test or per accepted bug" },
  "paid-surveys": { into: "microtasks", name: "Paid Online Surveys", method: "Points or cash per completed survey" },
  "digital-products": { into: "passive-income", name: "Digital Products", method: "Revenue per sale, minus platform fees" },
  "affiliate-marketing": { into: "passive-income", name: "Affiliate Marketing", method: "Commission per sale or lead" },
  "referral-programs": { into: "passive-income", name: "Referral Programs", method: "Reward per qualified referral" },
  "research-studies": { into: "microtasks", name: "Online Research Studies", method: "Paid per study or interview" },
  "game-development": { into: "content-creation", name: "Game Development & Monetization", method: "Sales, in-game purchases or ad revenue", skill: "Game development" },
  "print-on-demand": { into: "passive-income", name: "Print on Demand", method: "Royalty or profit margin per item" },
};
/** Files a listing's kinds of work under the site's categories. Specialist work goes to remote jobs rather than microtasks. */
export function fileUnder(kinds: string[], o: { x?: string } = {}) {
  const speechData = kinds[0] === "voice-recording" && kinds.some((k) => k === "data-annotation" || k === "ai-training-jobs");
  const to = kinds.map((k) => (speechData && k === "voice-recording" ? "ai-training-jobs" : o.x === "p" && (k === "website-app-testing" || k === "research-studies") ? "remote-jobs" : KINDS[k]?.into ?? k));
  return [...new Set(to)];
}
