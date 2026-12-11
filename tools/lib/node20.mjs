// Node 20 has no Map.groupBy or Object.groupBy. The test runner's failure report calls Map.groupBy,
// so without this a failing test prints a crash of the reporter in place of the failure.
// Loaded before the test runner by `npm test`. It adds nothing on a Node that already has them.
if (typeof Map.groupBy !== 'function') {
  Map.groupBy = (items, keyOf) => {
    const groups = new Map();
    let index = 0;
    for (const item of items) {
      const key = keyOf(item, index);
      index += 1;
      const group = groups.get(key);
      if (group) group.push(item);
      else groups.set(key, [item]);
    }
    return groups;
  };
}
if (typeof Object.groupBy !== 'function') {
  Object.groupBy = (items, keyOf) => {
    const groups = Object.create(null);
    let index = 0;
    for (const item of items) {
      const key = keyOf(item, index);
      index += 1;
      (groups[key] ??= []).push(item);
    }
    return groups;
  };
}
