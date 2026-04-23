const {
  getUniqueTaskIds,
  getTaskChatId,
  sendTaskNotifications
} = require('../src/task-notifications');

describe('getUniqueTaskIds', () => {
  test('extracts unique task IDs from commit suffixes', () => {
    const commits = [
      { message: 'feat(TECH-123): add feature' },
      { message: 'fix(TECH-123): fix same task' },
      { message: 'docs(DOC-7): update docs' },
      { message: 'chore: no task' },
      { message: 'TECH-999 appears in body only' }
    ];

    expect(getUniqueTaskIds(commits)).toEqual(['TECH-123', 'DOC-7']);
  });

  test('returns empty array for invalid input', () => {
    expect(getUniqueTaskIds(null)).toEqual([]);
    expect(getUniqueTaskIds(undefined)).toEqual([]);
  });
});

describe('getTaskChatId', () => {
  test('prefers explicit task chatId', () => {
    expect(getTaskChatId({ id: 'task-id', chatId: 'chat-id' })).toBe('chat-id');
  });

  test('uses nested chat id before task id fallback', () => {
    expect(getTaskChatId({ id: 'task-id', chat: { id: 'nested-chat-id' } })).toBe('nested-chat-id');
  });

  test('falls back to task id', () => {
    expect(getTaskChatId({ id: 'task-id' })).toBe('task-id');
  });
});

describe('sendTaskNotifications', () => {
  test('sends deployment notification to each unique task chat', async () => {
    const yogile = {
      getTask: jest.fn().mockResolvedValue({ id: 'task-chat-id' }),
      sendMessage: jest.fn().mockResolvedValue({ id: 1 })
    };

    const result = await sendTaskNotifications(
      [
        { message: 'feat(TECH-123): add feature' },
        { message: 'fix(TECH-123): fix feature' }
      ],
      yogile
    );

    expect(result).toEqual({ sent: 1, failed: 0, skipped: 0 });
    expect(yogile.getTask).toHaveBeenCalledTimes(1);
    expect(yogile.getTask).toHaveBeenCalledWith('TECH-123');
    expect(yogile.sendMessage).toHaveBeenCalledWith({
      chatId: 'task-chat-id',
      text: 'Залито на боевой',
      label: 'Релиз'
    });
  });

  test('continues when one task notification fails', async () => {
    const core = { warning: jest.fn() };
    const yogile = {
      getTask: jest.fn()
        .mockRejectedValueOnce(new Error('API Error'))
        .mockResolvedValueOnce({ id: 'task-chat-id' }),
      sendMessage: jest.fn().mockResolvedValue({ id: 1 })
    };

    const result = await sendTaskNotifications(
      [
        { message: 'feat(TECH-1): first' },
        { message: 'feat(TECH-2): second' }
      ],
      yogile,
      core
    );

    expect(result).toEqual({ sent: 1, failed: 1, skipped: 0 });
    expect(core.warning).toHaveBeenCalledWith(
      'Failed to send YouGile deployment notification for TECH-1: API Error'
    );
    expect(yogile.sendMessage).toHaveBeenCalledTimes(1);
  });

  test('skips tasks without chat id', async () => {
    const core = { warning: jest.fn() };
    const yogile = {
      getTask: jest.fn().mockResolvedValue({ title: 'No chat' }),
      sendMessage: jest.fn()
    };

    const result = await sendTaskNotifications(
      [{ message: 'feat(TECH-123): add feature' }],
      yogile,
      core
    );

    expect(result).toEqual({ sent: 0, failed: 0, skipped: 1 });
    expect(yogile.sendMessage).not.toHaveBeenCalled();
    expect(core.warning).toHaveBeenCalledWith(
      'Task TECH-123 has no YouGile chat ID, skipping deployment notification'
    );
  });
});
