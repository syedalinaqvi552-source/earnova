/** The owner's own invite links, loaded with the starter directory. After launch, manage them in Admin > Monetization > Referral Management. */
export const REFERRAL_LINKS: { platform: string; url: string }[] = [
  { platform: "micro1", url: "https://refer.micro1.ai/referral/jobs?referralCode=5470c1df-8f0c-48ac-86bc-8a7dbca4c34f&utm_source=referral&utm_medium=share&utm_campaign=job_referral" },
  { platform: "claru", url: "https://app.claru.ai/signup?ref=qp39pnkk" },
  { platform: "braintrust", url: "https://app.usebraintrust.com/r/14d954f6ae4501f7836f841390832a31/" },
  { platform: "adwa", url: "https://adwadatasolutions.com/signup?ref=WJUHZTFC" },
  { platform: "atlas-capture", url: "https://atlascapture.onelink.me/8ihw/pofrpoa1" },
  { platform: "clickworker", url: "https://www.clickworker.com/clickworker?customer=false&utm_source=28461043&utm_campaign=CW4CW&utm_medium=email" },
  { platform: "timebucks", url: "https://timebucks.com/?refID=224574160" },
  { platform: "content-rewards", url: "https://contentrewards.com/r/chaneesa" },
  { platform: "vyro", url: "https://app.vyro.com/login?ref=x6axk42m" },
  { platform: "whop", url: "https://whop.com/start/?code=QKNKMU" },
  { platform: "openclip", url: "https://openclip.cello.so/SZeJtipO0kg" },
];
/** The listing the owner wants first in a category, labelled "Our pick". Change it later in Admin > Categories. */
export const TOP_PICKS: Record<string, string> = { "ai-training-jobs": "micro1", "video-clipping": "content-rewards", "microtasks": "clickworker" };
/** The listings that follow the first one in a category, in order. */
export const NEXT_PICKS: Record<string, string[]> = { "ai-training-jobs": ["atlas-capture", "claru", "adwa", "braintrust"], "video-clipping": ["vyro", "whop", "openclip"], "microtasks": ["timebucks"] };
/** Listings the owner wants first under "Trending platforms" on the home page, in order. Change them later on each platform in Admin. */
export const TRENDING_PINS = ["micro1", "atlas-capture"];
