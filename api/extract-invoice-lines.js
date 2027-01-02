// Vercel Serverless Function: /api/extract-invoice-lines
// Extracts ONLY plain Arabic item names from a photographed supplier invoice.
// Strictly NO quantities, NO prices, NO totals, NO phone numbers, NO stamps.
// Requires GEMINI_API_KEY configured in Vercel Environment Variables.

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'لم يتم إضافة مفتاح الذكاء الاصطناعي (GEMINI_API_KEY) في إعدادات Vercel بعد. يمكنك كتابة أسماء البنود يدوياً الآن مباشرةً.',
      needsKey: true,
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    let imageData = String(body.image || '').trim();
    if (!imageData) {
      return res.status(400).json({ error: 'لا توجد صورة فاتورة لإرسالها للقراءة.' });
    }

    let mimeType = 'image/jpeg';
    let base64 = imageData;

    if (/^data:image\//i.test(imageData)) {
      const m = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s);
      if (!m) return res.status(400).json({ error: 'صيغة الصورة غير صالحة.' });
      mimeType = m[1];
      base64 = m[2];
    } else if (/^https?:\/\//i.test(imageData)) {
      const imgRes = await fetch(imageData);
      if (!imgRes.ok) return res.status(400).json({ error: 'تعذر تحميل صورة الفاتورة.' });
      mimeType = imgRes.headers.get('content-type') || 'image/jpeg';
      const buf = Buffer.from(await imgRes.arrayBuffer());
      base64 = buf.toString('base64');
    } else {
      return res.status(400).json({ error: 'رابط أو بيانات الصورة غير مدعومة.' });
    }

    const prompt = [
      'أنت مساعد لاستخراج أسماء الأصناف فقط من صورة فاتورة مورد عربية (قد تكون مكتوبة بخط اليد أو مائلة/مدوّرة 90 درجة).',
      'اقرأ جدول الأصناف فقط وأرجع أسماء الأصناف (الوصف/اسم الصنف) فقط.',
      'ممنوع تماماً إرجاع أي كمية أو عدد أو سعر أو إجمالي أو تاريخ أو رقم فاتورة أو اسم مورد أو ختم أو ملاحظات.',
      'إذا كان جزء من اسم الصنف غير واضح، اكتب أقرب قراءة منطقية له.',
      'أرجع النتيجة بصيغة JSON فقط بدون أي نص إضافي: {"lines": ["اسم الصنف الأول", "اسم الصنف الثاني"]}',
    ].join('\n');

    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const gemRes = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: base64 } },
          ],
        }],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json',
        },
      }),
    });

    if (!gemRes.ok) {
      const errTxt = await gemRes.text();
      return res.status(502).json({ error: `تعذر قراءة الصورة من خدمة الذكاء الاصطناعي (${gemRes.status}).`, detail: errTxt.slice(0, 240) });
    }

    const data = await gemRes.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const jm = rawText.match(/\{[\s\S]*\}/);
      parsed = jm ? JSON.parse(jm[0]) : { lines: [] };
    }

    const seen = new Set();
    const lines = [];
    for (const ln of (Array.isArray(parsed.lines) ? parsed.lines : [])) {
      const clean = String(ln || '')
        .replace(/^\s*[\d٠-٩]+[\s\-.)،:]+/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (clean && clean.length >= 2 && !seen.has(clean)) {
        seen.add(clean);
        lines.push(clean);
      }
    }

    return res.status(200).json({ lines });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'حدث خطأ غير متوقع أثناء قراءة الفاتورة.' });
  }
}
