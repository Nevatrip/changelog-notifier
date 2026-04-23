/**
 * YouGile task chat notifications.
 */

const locale = require('../locale.json');
const { extractTaskId, getFirstLine } = require('./parsing');

function getUniqueTaskIds(commits) {
  if (!Array.isArray(commits)) {
    return [];
  }

  const seen = new Set();
  const taskIds = [];

  for (const commit of commits) {
    const taskId = extractTaskId(getFirstLine(commit?.message));
    if (taskId && !seen.has(taskId)) {
      seen.add(taskId);
      taskIds.push(taskId);
    }
  }

  return taskIds;
}

function getTaskChatId(task) {
  return task?.chatId || task?.chat?.id || task?.id || null;
}

async function sendTaskNotifications(commits, yogileInstance, core = null) {
  const summary = {
    sent: 0,
    failed: 0,
    skipped: 0
  };

  if (!yogileInstance) {
    return summary;
  }

  const taskIds = getUniqueTaskIds(commits);
  if (taskIds.length === 0) {
    return summary;
  }

  for (const taskId of taskIds) {
    try {
      const task = await yogileInstance.getTask(taskId);
      const chatId = getTaskChatId(task);

      if (!chatId) {
        summary.skipped += 1;
        core?.warning(`Task ${taskId} has no YouGile chat ID, skipping deployment notification`);
        continue;
      }

      await yogileInstance.sendMessage({
        chatId,
        text: locale.taskDeploymentSuccessMessage,
        label: locale.taskDeploymentSuccessLabel
      });
      summary.sent += 1;
    } catch (error) {
      summary.failed += 1;
      core?.warning(`Failed to send YouGile deployment notification for ${taskId}: ${error.message}`);
    }
  }

  return summary;
}

module.exports = {
  getUniqueTaskIds,
  getTaskChatId,
  sendTaskNotifications
};
