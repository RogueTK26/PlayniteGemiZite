
function formatPlaytime(seconds, useDays = false) {
  if (!seconds || seconds <= 0) {
    return "Not Played";
  }
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 60) {
    return `${totalMinutes}m`;
  }
  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  if (useDays && totalHours >= 24) {
    const days = Math.floor(totalHours / 24);
    const hours = totalHours % 24;
    return `${days}d ${hours}h ${remainingMinutes}m`;
  }
  return remainingMinutes > 0 ? `${totalHours}h ${remainingMinutes}m` : `${totalHours}h`;
}
function formatBytes(bytes) {
  if (!bytes || bytes <= 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex >= 3 ? 2 : 0)} ${units[unitIndex]}`;
}
function formatLastActivity(isoDate) {
  if (!isoDate) {
    return "Never";
  }
  const todayStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
  if (isoDate === todayStr) {
    return "Today";
  }
  return isoDate;
}
function getScoreColorClass(score) {
  if (score === null || score === void 0) {
    return "text-[#a3a3a3]";
  }
  if (score >= 75) {
    return "text-[#78ffa0]";
  }
  if (score >= 50) {
    return "text-[#fffca1]";
  }
  return "text-[#ff6b6b]";
}

export { formatPlaytime, formatBytes, formatLastActivity, getScoreColorClass };
