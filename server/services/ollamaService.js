    async function callGemini(messages) {
    const apiKey = process.env.GEMINI_API_KEY;
    const model =
        process.env.GEMINI_MODEL ||
        (process.env.AI_MODEL && process.env.AI_MODEL.startsWith('gemini')
            ? process.env.AI_MODEL
            : 'gemini-2.5-flash');

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

    const systemMessages = messages
        .filter((m) => m.role === 'system')
        .map((m) => m.content)
        .join('\n\n');

    const contents = messages
        .filter((m) => m.role !== 'system')
        .map((m) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }]
        }));

    const payload = {
        contents,
        generationConfig: {
            temperature: 0.1,
            topP: 0.9
        }
    };

    if (systemMessages) {
        payload.systemInstruction = {
            parts: [{ text: systemMessages }]
        };
    }

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        const errText = await response.text().catch(() => '');
        throw new Error(`Gemini API error: ${response.status} ${errText}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || '')
        .join('')
        .trim();

    if (!text) {
        throw new Error('Gemini API không trả về nội dung.');
    }

    return text;
}

async function callOllama(messages) {
    // Tự động dùng Google Gemini API nếu đã cấu hình GEMINI_API_KEY
    if (process.env.GEMINI_API_KEY && process.env.AI_PROVIDER !== 'ollama') {
        return await callGemini(messages);
    }

    const apiUrl = `${process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434'}/api/chat`;

    const payload = {
        model: process.env.AI_MODEL || 'gpt-oss:120b-cloud',
        messages,
        stream: false,
        options: {
            temperature: 0.1,
            top_p: 0.9
        }
    };

    const headers = {
        'Content-Type': 'application/json'
    };
    if (process.env.OLLAMA_API_KEY) {
        headers.Authorization = `Bearer ${process.env.OLLAMA_API_KEY}`;
    }

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload)
    });

    if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
    }

    const data = await response.json();
    return data.message ? data.message.content : data.response;
}

module.exports = { callOllama, callGemini };