const DEFAULT_MESSAGE_LABEL = 'Релиз';

function escapeHtml(text) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function toHtmlParagraph(text) {
    return `<p>${escapeHtml(text).replace(/\r?\n/g, '<br>')}</p>`;
}

class yogile {
    constructor(apiKey) {
        this.baseUrl = 'https://ru.yougile.com/api-v2';
        this.apiKey = apiKey;
    }

    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
        };
    }

    async getTask(taskID) {
        const response = await fetch(`${this.baseUrl}/tasks/${taskID}`, {
            method: 'GET',
            headers: this.getHeaders(),
        });

        if (!response.ok) {
            throw new Error(`Error fetching task: ${response.statusText}`);
        }

        return response.json();
    }

    async getTaskChat(taskID, offset, limit) {
        const response = await fetch(`${this.baseUrl}/chats/${taskID}/messages?offset=${offset}&limit=${limit}`, {
            method: 'GET',
            headers: this.getHeaders(),
        });

        if (!response.ok) {
            throw new Error(`Error fetching task chat: ${response.statusText}`);
        }

        return (await response.json()).content;
    }

    async sendMessage({ chatId, text, textHtml, label = DEFAULT_MESSAGE_LABEL }) {
        if (!this.apiKey) {
            throw new Error('YouGile API key is required');
        }
        if (!chatId) {
            throw new Error('Chat ID is required');
        }
        if (!text) {
            throw new Error('Message text is required');
        }
        if (!label) {
            throw new Error('Message label is required');
        }

        const response = await fetch(`${this.baseUrl}/chats/${chatId}/messages`, {
            method: 'POST',
            headers: this.getHeaders(),
            body: JSON.stringify({
                text,
                textHtml: textHtml || toHtmlParagraph(text),
                label,
            }),
        });

        if (!response.ok) {
            throw new Error(`Error sending YouGile message: ${response.statusText}`);
        }

        return response.json();
    }
}

module.exports = yogile;
