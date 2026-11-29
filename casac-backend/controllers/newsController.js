const RSS_FEEDS = {
  mercados: 'https://news.google.com/rss/search?q=mercados+financieros+bolsa+wall+street&hl=es-419&gl=CO&ceid=CO:es-419',
  colombia: 'https://news.google.com/rss/search?q=economia+colombia+dolar+banrep+bvc&hl=es-419&gl=CO&ceid=CO:es-419',
  cripto: 'https://news.google.com/rss/search?q=bitcoin+criptomonedas+etf+mercado&hl=es-419&gl=CO&ceid=CO:es-419',
  tecnologia: 'https://news.google.com/rss/search?q=acciones+tecnologia+ia+nvidia+nasdaq&hl=es-419&gl=CO&ceid=CO:es-419'
};

function decodeEntities(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}

function parseRssItems(xml, category) {
  const items = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xml)) !== null && items.length < 12) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const sourceMatch = block.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    const rawTitle = titleMatch ? decodeEntities(titleMatch[1]) : 'Noticia financiera';
    const cleanTitle = rawTitle.replace(/\s-\s[^-]+$/, '').trim();

    items.push({
      id: `${category}-${items.length}-${Date.now()}`,
      title: cleanTitle,
      source: sourceMatch ? decodeEntities(sourceMatch[1]) : 'Mercado Global',
      url: linkMatch ? linkMatch[1].trim() : '#',
      publishedAt: pubDateMatch ? new Date(pubDateMatch[1].trim()).toISOString() : new Date().toISOString(),
      category
    });
  }

  return items;
}

exports.getFinancialNews = async (req, res) => {
  try {
    const category = (req.query.category || 'mercados').toLowerCase();
    const query = (req.query.q || '').trim();

    let feedUrl = RSS_FEEDS[category] || RSS_FEEDS.mercados;
    if (query) {
      feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query + ' finanzas mercado')}&hl=es-419&gl=CO&ceid=CO:es-419`;
    }

    const response = await fetch(feedUrl, {
      headers: { 'User-Agent': 'CasaC-MarketIntelligence/1.0' }
    });

    if (!response.ok) {
      return res.status(502).json({ error: 'No se pudo conectar con la fuente de noticias.' });
    }

    const xml = await response.text();
    const articles = parseRssItems(xml, query ? 'busqueda' : category);

    return res.status(200).json({
      category: query ? `Búsqueda: ${query}` : category,
      total: articles.length,
      articles
    });
  } catch (error) {
    console.error('Error en getFinancialNews:', error);
    return res.status(500).json({ error: 'Error interno al obtener noticias financieras.' });
  }
};