// ==========================================================================
// Developer Score algorithm
// ==========================================================================
// Produces a 0-100 score from eight weighted categories that sum to
// exactly 100:
//
//   Contributions   20   Repo quality   12   Stars       15   Pull requests 15
//   Issue activity  10   Open source     8   Consistency 10   Diversity     10
//
// Every sub-score is computed by a small, independently-testable function
// below. Stars, PRs, and issues all use LOGARITHMIC scaling rather than
// linear: developer activity metrics like these follow a power-law
// distribution in the real world (a handful of repos or people have
// enormous numbers, everyone else has much smaller ones), so a linear
// scale would make the score meaningless for the vast majority of
// developers who aren't outliers - under linear scaling, someone would
// need literally hundreds of stars just to move the needle at all, while
// log scaling gives fair, meaningful credit across the whole realistic
// range and only flattens out for truly extreme values.
// ==========================================================================

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

// Logarithmic scale: `value` of `ceilingValue` or more scores the full
// `maxScore`; 0 scores 0; everything between follows log10 growth.
function logScale(value, ceilingValue, maxScore) {
  if (value <= 0) return 0;
  const score = (Math.log10(value + 1) / Math.log10(ceilingValue + 1)) * maxScore;
  return clamp(Math.round(score), 0, maxScore);
}

// Contributions: linear up to a generous ceiling (1500/year is roughly a
// commit-a-day pace with normal review/PR activity mixed in), since total
// contribution volume doesn't have the same extreme power-law skew that
// stars/PRs/issues do across a single account's own activity.
function computeContributionsScore(totalContributions) {
  const CEILING = 1500;
  return clamp(Math.round((totalContributions / CEILING) * 20), 0, 20);
}

// Repo quality: the fraction of the account's own, non-fork, non-archived
// repositories that look "maintained" - has a description AND has
// attracted at least one star. A portfolio of many empty/abandoned forks
// shouldn't score as well as a smaller set of cared-for projects.
function computeRepoQualityScore(repositories) {
  const ownRepos = repositories.filter((r) => !r.isFork && !r.isArchived);
  if (ownRepos.length === 0) return 0;

  const qualityCount = ownRepos.filter(
    (r) => r.description && r.description.trim().length > 0 && r.stargazersCount > 0
  ).length;

  return clamp(Math.round((qualityCount / ownRepos.length) * 12), 0, 12);
}

function computeStarsScore(totalStars) {
  return logScale(totalStars, 1000, 15); // 1000+ total stars across all repos = full marks
}

function computePullRequestScore(pullRequestCount) {
  return logScale(pullRequestCount, 200, 15); // 200+ PRs authored = full marks
}

function computeIssueScore(issueCount) {
  return logScale(issueCount, 150, 10); // 150+ issues authored = full marks
}

// Open source activity: approximated from organization membership (a
// reasonable proxy for collaborating outside one's own personal repos)
// plus whether the account has any externally-recognized work (stars on
// non-fork repos). A fully precise "contributed to N repositories you
// don't own" figure would require an additional, more expensive GraphQL
// query per account; this proxy is intentionally cheap and is documented
// here as an approximation rather than an exact count.
function computeOpenSourceScore(orgsCount, hasExternalRecognition) {
  const orgsPortion = clamp(orgsCount * 2, 0, 5); // up to 5 points for org membership
  const recognitionPortion = hasExternalRecognition ? 3 : 0; // up to 3 points for any starred non-fork work
  return clamp(orgsPortion + recognitionPortion, 0, 8);
}

// Consistency: rewards showing up regularly (fraction of the last 52
// weeks with any contribution at all) more than raw volume, plus a small
// bonus for an active current streak - two developers with the same
// total contributions but very different rhythms (steady vs. bursty)
// should not score identically here.
function computeConsistencyScore(weeklyBreakdown, currentStreakDays) {
  const last52Weeks = weeklyBreakdown.slice(-52);
  const activeWeeks = last52Weeks.filter((w) => w.count > 0).length;
  const activeRatio = last52Weeks.length > 0 ? activeWeeks / last52Weeks.length : 0;

  const rhythmPortion = Math.round(activeRatio * 8); // up to 8 points for showing up most weeks
  const streakBonus = clamp(Math.floor(currentStreakDays / 14), 0, 2); // up to 2 bonus points for an active streak
  return clamp(rhythmPortion + streakBonus, 0, 10);
}

// Diversity: distinct primary languages across the account's own,
// non-fork repositories. Five or more distinct languages is treated as
// full marks - beyond that point, more languages don't meaningfully add
// to a developer's demonstrated range.
function computeDiversityScore(repositories) {
  const languages = new Set(
    repositories.filter((r) => !r.isFork && r.primaryLanguage).map((r) => r.primaryLanguage)
  );
  return clamp(Math.round((languages.size / 5) * 10), 0, 10);
}

// Top-level entry point. `input` fields:
//   totalContributions, currentStreak  - from contributions.service.js
//   weeklyBreakdown                     - from contributions.service.js
//   repositories                        - Repository rows (with primaryLanguage, isFork, etc.)
//   totalStars                          - sum of stargazersCount across all repos
//   pullRequestCount, issueCount         - from githubApi.service.js search calls
//   orgsCount                           - number of organizations the account belongs to
function computeDeveloperScore(input) {
  const {
    totalContributions,
    currentStreak,
    weeklyBreakdown,
    repositories,
    totalStars,
    pullRequestCount,
    issueCount,
    orgsCount,
  } = input;

  const hasExternalRecognition = repositories.some((r) => !r.isFork && r.stargazersCount > 0);

  const breakdown = {
    contributionsScore: computeContributionsScore(totalContributions),
    repoQualityScore: computeRepoQualityScore(repositories),
    starsScore: computeStarsScore(totalStars),
    pullRequestScore: computePullRequestScore(pullRequestCount),
    issueScore: computeIssueScore(issueCount),
    openSourceScore: computeOpenSourceScore(orgsCount, hasExternalRecognition),
    consistencyScore: computeConsistencyScore(weeklyBreakdown, currentStreak),
    diversityScore: computeDiversityScore(repositories),
  };

  const totalScore = Object.values(breakdown).reduce((sum, v) => sum + v, 0);

  return { totalScore: clamp(totalScore, 0, 100), ...breakdown };
}

module.exports = {
  computeDeveloperScore,
  computeContributionsScore,
  computeRepoQualityScore,
  computeStarsScore,
  computePullRequestScore,
  computeIssueScore,
  computeOpenSourceScore,
  computeConsistencyScore,
  computeDiversityScore,
};