export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { prompt } = req.body || {};
  if (!prompt) return res.status(400).json({ error: '缺少 prompt 参数' });

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) return res.status(500).json({ error: '服务端未配置 API Key，请联系管理员' });

  let response;
  try {
    response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          {
            role: 'system',
            content: '你是一位非常了解中国高考志愿填报、城市选择和大学生涯规划的导师，同时也是一个在抖音做高考志愿内容的创作者，自己经历过18岁时的迷茫和多次试错。回答要直接、真实、有温度，不要用"当然""好的"等客套话开头。',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.7,
        max_tokens: 2048,
      }),
    });
  } catch (e) {
    return res.status(502).json({ error: '无法连接 AI 服务，请稍后重试' });
  }

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    const msg = err?.error?.message || `HTTP ${response.status}`;
    if (response.status === 401) return res.status(401).json({ error: 'API Key 无效' });
    if (response.status === 402) return res.status(402).json({ error: '额度不足，请联系管理员' });
    if (response.status === 429) return res.status(429).json({ error: '请求太频繁，请稍等 30 秒后重试' });
    return res.status(response.status).json({ error: msg });
  }

  const data = await response.json();
  const text = data?.choices?.[0]?.message?.content || '';
  return res.status(200).json({ text });
}
