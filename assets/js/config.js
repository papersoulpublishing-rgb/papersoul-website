/* Site-wide settings. Edit these values; every page reads them.
   Anything left as an empty string is hidden on the site, so no link ever leads nowhere. */
window.PS_CONFIG = {
  siteName: "PaperSoul",

  // Public email shown on the Contact page and footer. Leave "" to hide.
  email: "papersoulpublishing@gmail.com",

  // Web3Forms access key (free, from web3forms.com). Sends the "Publish yours" form straight to the email above.
  // While this is "", the form opens the visitor's own email app instead.
  web3formsKey: "5df67517-b747-49d8-81d7-8bcecb145eee",

  // Buttondown username (free, from buttondown.com). Turns on the newsletter sign-up above every footer.
  // While this is "", the sign-up box is hidden. The subscriber count is in your Buttondown dashboard.
  newsletter: "",

  // GoatCounter code (free, from goatcounter.com): "papersoul" for papersoul.goatcounter.com.
  // Counts visits, plus newsletter sign-ups, sent forms and finished quizzes. While "", nothing is counted.
  goatcounter: "papersoul",

  // Supabase (free, from supabase.com): turns on sign-in, profiles, ratings, reviews and heart counts.
  // Paste the Project URL and the publishable (anon) key from Project Settings → API. Both are safe to be public.
  // While either is "", nothing about accounts appears on the site. Setup steps: SETUP-ACCOUNTS.md.
  supabaseUrl: "https://nfyfbmbfuydrsfrkllzu.supabase.co",
  supabaseKey: "sb_publishable_0pbqC6gse3GTQOFM62k5Hg_xiel6qqY",

  // Google Books API key (optional, free, from console.cloud.google.com). Book search uses Open Library without it;
  // with it, Google Books is asked first, which finds more Hindi books. Restrict the key to papersoul.biz.
  googleBooksKey: "",

  // Any other form service (optional, advanced). Leave "".
  formEndpoint: "",

  // Social and community links. Leave "" to hide a link.
  social: {
    reddit: "https://www.reddit.com/r/PaperSoul/", // PLACEHOLDER: confirm the exact subreddit address
    instagram: "",
    x: "",
    linkedin: "",
    youtube: "",
    discord: "https://discord.gg/NYpnNGkHZ",
    telegram: "https://t.me/papersoulpublishing"
  }
};
