/** The questions of one sort. */
export const moneyTasks = (rows, task) => rows.of("moneyTask").flatMap(({ x }) => (x.task === task ? [x] : []));
