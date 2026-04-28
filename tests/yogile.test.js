const Yogile = require('../src/yogile');

// Mock global fetch
global.fetch = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Yogile', () => {
  const apiKey = 'test-api-key';
  let yogile;

  beforeEach(() => {
    yogile = new Yogile(apiKey);
  });

  describe('constructor', () => {
    test('sets baseUrl and apiKey', () => {
      expect(yogile.baseUrl).toBe('https://ru.yougile.com/api-v2');
      expect(yogile.apiKey).toBe(apiKey);
    });
  });

  describe('getTask', () => {
    test('fetches task successfully', async () => {
      const mockTask = {
        id: 'task-123',
        title: 'Test Task',
        timestamp: '2024-01-15T10:00:00Z'
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockTask)
      });

      const result = await yogile.getTask('TECH-123');

      expect(global.fetch).toHaveBeenCalledWith(
        'https://ru.yougile.com/api-v2/tasks/TECH-123',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          }
        }
      );
      expect(result).toEqual(mockTask);
    });

    test('throws error on API failure', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        statusText: 'Not Found'
      });

      await expect(yogile.getTask('INVALID-ID'))
        .rejects.toThrow('Error fetching task: Not Found');
    });
  });

  describe('getTaskChat', () => {
    test('fetches task chat successfully', async () => {
      const mockMessages = [
        { id: 1, text: 'First message' },
        { id: 2, text: 'Second message' }
      ];

      global.fetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({ content: mockMessages })
      });

      const result = await yogile.getTaskChat('task-123', 0, 10);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://ru.yougile.com/api-v2/chats/task-123/messages?offset=0&limit=10',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          }
        }
      );
      expect(result).toEqual(mockMessages);
    });

    test('throws error on API failure', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        statusText: 'Internal Server Error'
      });

      await expect(yogile.getTaskChat('task-123', 0, 10))
        .rejects.toThrow('Error fetching task chat: Internal Server Error');
    });

    test('handles pagination parameters', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({ content: [] })
      });

      await yogile.getTaskChat('task-123', 20, 5);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://ru.yougile.com/api-v2/chats/task-123/messages?offset=20&limit=5',
        expect.any(Object)
      );
    });
  });

  describe('sendMessage', () => {
    test('sends message successfully', async () => {
      const mockResponse = {
        id: 1653028146646
      };

      global.fetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue(mockResponse)
      });

      const result = await yogile.sendMessage({
        chatId: 'chat-123',
        text: 'Залито на боевой',
        textHtml: '<p>Залито на боевой</p>',
        label: 'Релиз'
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://ru.yougile.com/api-v2/chats/chat-123/messages',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify({
            text: 'Залито на боевой',
            textHtml: '<p>Залито на боевой</p>',
            label: 'Релиз'
          })
        }
      );
      expect(result).toEqual(mockResponse);
    });

    test('uses default HTML paragraph and label', async () => {
      global.fetch.mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({ id: 1 })
      });

      await yogile.sendMessage({
        chatId: 'chat-123',
        text: 'Hello <World>\nSecond line'
      });

      expect(global.fetch).toHaveBeenCalledWith(
        'https://ru.yougile.com/api-v2/chats/chat-123/messages',
        expect.objectContaining({
          body: JSON.stringify({
            text: 'Hello <World>\nSecond line',
            textHtml: '<p>Hello &lt;World&gt;<br>Second line</p>',
            label: 'Релиз'
          })
        })
      );
    });

    test('throws error when API key is missing', async () => {
      const yogileWithoutApiKey = new Yogile();

      await expect(yogileWithoutApiKey.sendMessage({
        chatId: 'chat-123',
        text: 'Hello'
      })).rejects.toThrow('YouGile API key is required');
    });

    test('throws error when chatId is missing', async () => {
      await expect(yogile.sendMessage({
        text: 'Hello'
      })).rejects.toThrow('Chat ID is required');
    });

    test('throws error when text is missing', async () => {
      await expect(yogile.sendMessage({
        chatId: 'chat-123'
      })).rejects.toThrow('Message text is required');
    });

    test('throws error when label is empty', async () => {
      await expect(yogile.sendMessage({
        chatId: 'chat-123',
        text: 'Hello',
        label: ''
      })).rejects.toThrow('Message label is required');
    });

    test('throws error on API failure', async () => {
      global.fetch.mockResolvedValue({
        ok: false,
        statusText: 'Bad Request'
      });

      await expect(yogile.sendMessage({
        chatId: 'chat-123',
        text: 'Hello'
      })).rejects.toThrow('Error sending YouGile message: Bad Request');
    });
  });
});
