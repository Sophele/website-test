// Which domain is this build for? (Testreif P2, plan section 3.2)
//
// SITE_HOST comes from the workflow (.github/workflows/pages.yml, step
// "Pages domain"): the custom domain in the repo's Pages settings, or the
// host of a manual dress rehearsal. Locally and in PR builds it is empty.
//
//   deploy.host       "www.sarischorr.com", "saritest.backofnode.com" or ""
//   deploy.origin     "https://<host>", or "http://localhost:8080" without a host
//   deploy.indexable  true ONLY for sarischorr.com and www.sarischorr.com.
//                     Everything else (test address, PR, local) gets
//                     <meta name="robots" content="noindex, nofollow"> on
//                     every page, no canonical link and no Sitemap line in
//                     robots.txt.
const PRODUCTION = new Set(["sarischorr.com", "www.sarischorr.com"]);

export default function () {
  const host = String(process.env.SITE_HOST || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
  return {
    host,
    origin: host ? `https://${host}` : "http://localhost:8080",
    indexable: PRODUCTION.has(host),
  };
}
