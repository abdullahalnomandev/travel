/** Helpers for the Bokun checkout question payload. */

export function flattenBokunQuestions(groups) {
  if (!groups) return [];

  const list = [
    ...(groups.extra_contact || []),
    ...(groups.booking || []),
    ...(groups.pickup || []),
    ...(groups.dropoff || []),
  ];

  (groups.passengers || []).forEach((passenger) => {
    list.push(...(passenger.details || []), ...(passenger.questions || []));
  });

  return list;
}

export function missingBokunAnswers(groups, answers) {
  return flattenBokunQuestions(groups)
    .filter((question) => question.required)
    .filter((question) => {
      const value = answers?.[question.key];
      return value === undefined || value === null || String(value).trim() === '';
    })
    .map((question) => question.label);
}
