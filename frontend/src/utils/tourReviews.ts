const AVATAR_COLORS = ['#F0653C', '#4EA3E8', '#7BB661', '#9B59B6', '#E67E22', '#4d40ca'];

export function reviewAvatar(name = '') {
  const trimmed = name.trim() || 'Guest';
  const initial = trimmed.charAt(0).toUpperCase();
  const color = AVATAR_COLORS[trimmed.charCodeAt(0) % AVATAR_COLORS.length];

  return { initial, avatarColor: color };
}

export function ratingLabel(avg) {
  if (avg >= 4.5) return 'Excellent';
  if (avg >= 4) return 'Wonderful';
  if (avg >= 3.5) return 'Very good';
  if (avg >= 3) return 'Good';
  if (avg > 0) return 'Average';
  return 'No ratings yet';
}

const SCORE_LABELS = ['Location', 'Amenities', 'Services', 'Price', 'Rooms'];

export function buildScoreSummary(reviews = []) {
  const totals = Object.fromEntries(SCORE_LABELS.map((label) => [label, { sum: 0, count: 0 }]));

  reviews.forEach((review) => {
    const scores = review.scores && Object.keys(review.scores).length
      ? review.scores
      : SCORE_LABELS.reduce((acc, label) => ({ ...acc, [label]: review.rating }), {});

    SCORE_LABELS.forEach((label) => {
      const value = Number(scores[label]);
      if (value > 0) {
        totals[label].sum += value;
        totals[label].count += 1;
      }
    });
  });

  return SCORE_LABELS.map((name) => {
    const { sum, count } = totals[name];
    const avg = count ? sum / count : 0;

    return {
      name,
      score: count ? `${avg.toFixed(2)}/5` : '—',
      percent: count ? Math.round((avg / 5) * 100) : 0,
    };
  });
}
