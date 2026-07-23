import { Router } from 'express';
import { db } from '../data/store.js';

const router = Router();

router.get('/search/semantic', async (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!query || query.length < 2) return res.json({ results: [] });

    const results = db.contentform.findMany({ where: { is_deleted: false } })
        .filter(c => c.name.toLowerCase().includes(query.toLowerCase()))
        .slice(0, 8)
        .map(doc => ({
            contentformId: doc.id,
            docName: doc.name,
            docUrl: doc.url,
            snippet: { before: `Found match in document title: ${doc.name}`, match: '', after: '' },
            similarity: 1
        }));

    return res.json({ results });
});

router.post('/api/admin/reindex', async (_req, res) => {
    res.json({ message: 'Reindexing not available in demo mode.' });
});

export default router;
