const githubApi = require('./githubApi.service');
const contributionModel = require('../../models/contribution.model');

const WEEKDAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// Fetches the last year of daily contribution counts from GitHub's
// GraphQL API and upserts one Contribution row per day. Note: GitHub's
// "contributions" figure counts commits, merged PRs, opened issues, and
// PR reviews together - it is a broader measure of activity than commits
// alone, which is why the dashboard labels this "contributions" rather
// than "commits" even though the project brief refers to the underlying
// concept as commit activity.
async function syncContributions(githubAccountId, accessToken) {
  const calendar = await githubApi.fetchContributionCalendar(accessToken);
  await contributionModel.upsertMany(githubAccountId, calendar);
  return calendar;
}

// --- Pure analytics functions below - no I/O, easy to unit test in isolation ---

function totalContributions(daily) {
  return daily.reduce((sum, d) => sum + d.count, 0);
}

function monthlyBreakdown(daily) {
  const byMonth = {};
  for (const { date, count } of daily) {
    const month = date.slice(0, 7); // "YYYY-MM"
    byMonth[month] = (byMonth[month] || 0) + count;
  }
  return Object.entries(byMonth)
    .map(([month, count]) => ({ month, count }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

// ISO week number (Monday-start), so "weekly commits" lines up with how
// GitHub's own contribution graph groups weeks.
function isoWeekKey(dateStr) {
  const date = new Date(dateStr);
  const target = new Date(date.valueOf());
  const dayNumber = (date.getUTCDay() + 6) % 7; // Mon=0 ... Sun=6
  target.setUTCDate(target.getUTCDate() - dayNumber + 3);
  const firstThursday = new Date(Date.UTC(target.getUTCFullYear(), 0, 4));
  const week =
    1 +
    Math.round(
      ((target.getTime() - firstThursday.getTime()) / 86400000 -
        3 +
        ((firstThursday.getUTCDay() + 6) % 7)) /
        7
    );
  return `${target.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

function weeklyBreakdown(daily) {
  const byWeek = {};
  for (const { date, count } of daily) {
    const week = isoWeekKey(date);
    byWeek[week] = (byWeek[week] || 0) + count;
  }
  return Object.entries(byWeek)
    .map(([week, count]) => ({ week, count }))
    .sort((a, b) => a.week.localeCompare(b.week));
}

// Current streak: consecutive days with count > 0, counting backward from
// today (or from yesterday if today has no contributions yet, since
// today isn't "broken" until the day actually ends).
function currentStreak(daily) {
  const byDate = new Map(daily.map((d) => [d.date, d.count]));
  const today = new Date();
  let cursor = new Date(today);
  let streak = 0;

  // If today has zero contributions so far, start counting from
  // yesterday instead - the streak isn't broken until the day is over.
  const todayKey = cursor.toISOString().slice(0, 10);
  if (!byDate.get(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    const count = byDate.get(key);
    if (!count) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

function longestStreak(daily) {
  let longest = 0;
  let running = 0;
  for (const { count } of daily) {
    if (count > 0) {
      running += 1;
      longest = Math.max(longest, running);
    } else {
      running = 0;
    }
  }
  return longest;
}

// Which weekdays this account is typically active on, e.g. for a "you're
// most active on Tuesdays" insight. Returns total contributions per
// weekday, not just a count of active days, so it reflects volume, not
// just presence.
function activeWeekdays(daily) {
  const totals = new Array(7).fill(0);
  for (const { date, count } of daily) {
    const weekday = new Date(date).getUTCDay();
    totals[weekday] += count;
  }
  return WEEKDAY_NAMES.map((name, index) => ({ weekday: name, total: totals[index] }));
}

// "Active hours" cannot be derived from the contribution calendar at all
// (GitHub's calendar is day-granularity only) - it's computed from a
// sample of actual commit timestamps gathered during repositorySync.js
// (the `recentCommitDates` it returns), which include full ISO
// timestamps. This is necessarily an approximation based on recent
// activity across the account's repos, not an exhaustive history.
function activeHours(commitTimestamps) {
  const totals = new Array(24).fill(0);
  for (const ts of commitTimestamps) {
    const hour = new Date(ts).getUTCHours();
    totals[hour] += 1;
  }
  const peakHour = totals.indexOf(Math.max(...totals));
  return {
    byHour: totals.map((count, hour) => ({ hour, count })),
    peakHour: commitTimestamps.length > 0 ? peakHour : null,
  };
}

function computeContributionAnalytics(daily, recentCommitTimestamps) {
  return {
    total: totalContributions(daily),
    monthly: monthlyBreakdown(daily),
    weekly: weeklyBreakdown(daily),
    currentStreak: currentStreak(daily),
    longestStreak: longestStreak(daily),
    activeWeekdays: activeWeekdays(daily),
    activeHours: activeHours(recentCommitTimestamps),
    heatmap: daily, // already exactly the { date, count }[] shape a calendar heatmap needs
  };
}

module.exports = {
  syncContributions,
  computeContributionAnalytics,
  // exported individually for potential reuse/unit testing:
  totalContributions,
  monthlyBreakdown,
  weeklyBreakdown,
  currentStreak,
  longestStreak,
  activeWeekdays,
  activeHours,
};