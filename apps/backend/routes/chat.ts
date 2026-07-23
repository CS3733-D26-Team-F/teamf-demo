import { Router } from 'express';
import { db } from '../data/store.js';
import { upload } from '../setup/upload.js';

const router = Router();

const MOCK_RESPONSES: Record<string, string> = {
    'hello': "Hello! I'm the Hanover AI Assistant. How can I help you today?",
    'help': "I can help you with:\n- **Document management** — search, view, and organize documents\n- **Employee directory** — find team members and their roles\n- **Portal navigation** — guide you to different sections\n- **Status updates** — check document statuses and statistics\n\nJust ask me anything about the portal!",
    'documents': "Here's a summary of the document library. You can view all documents on the [Documents page](/documents).",
    'employees': "You can view all employees on the [Employees page](/manageemployees). This shows the full team directory with roles and contact information.",
    'summary': "Here's your portal activity summary:\n\n- **Total Documents:** 16\n- **Active:** 12\n- **Expired:** 2\n- **Archived:** 1\n- **In Trash:** 2\n\nVisit the [Dashboard](/dashboard) for detailed statistics.",
    'stats': "Document library statistics:\n\n| Status | Count |\n|--------|-------|\n| Approved | 5 |\n| In Progress | 4 |\n| Internal Review | 1 |\n| Client Review | 1 |\n| Expired | 2 |\n| Archived | 1 |\n\nFor more details, check the [Dashboard](/dashboard).",
    'expiring': "There are **2 documents** expiring soon:\n\n1. Renewal Notice Template (expires 7/30/2025)\n2. Claims Reconciliation Workflow (expires 9/1/2025)\n\nYou can view all documents on the [Documents page](/documents).",
    'favorite': "You can favorite documents by clicking the star icon on any document card. Favorited documents are pinned to the top for quick access.",
    'checkout': "Documents can be checked out for exclusive editing. When a document is checked out, other users cannot edit it until it's checked back in. Use the checkout button on any document to get started.",
    'trash': "The Trash page shows soft-deleted documents. Admins can restore or permanently delete items from the [Archive page](/archive).",
    'archive': "The Archive page contains expired and archived documents. You can restore documents to the active library from there.",
    'navigation': "Here's a quick guide to the portal:\n\n1. **Dashboard** — Overview with customizable widgets\n2. **Documents** — Main document management\n3. **Archive** — Expired and archived documents\n4. **Employees** — Team directory (Admin only)\n5. **Notifications** — System notifications\n\nUse **Ctrl+K** to open the command palette for quick navigation!",
    'theme': "You can change the portal theme from the profile menu in the top-right corner, or ask me to switch to a high-visibility theme for better accessibility.",
    'notification': "Check the [Notifications page](/notifications) to view and manage your system notifications. You can mark them as read or delete them.",
    'folder': "Documents can be organized into folders. Use the folder controls on the Documents page to create, rename, or move documents between folders.",
};

function findBestResponse(input: string): string {
    const lower = input.toLowerCase();

    for (const [key, response] of Object.entries(MOCK_RESPONSES)) {
        if (lower.includes(key)) return response;
    }

    if (lower.match(/\b(show|find|search|get|list|see)\b.*\b(doc|file|document)/)) {
        return "You can browse all documents on the [Documents page](/documents). Use the search bar to filter by name, or browse by folder.";
    }

    if (lower.match(/\b(show|find|search|get|list|see)\b.*\b(emp|person|team|member|staff)/)) {
        return "You can view the full employee directory on the [Employees page](/manageemployees). Use the search bar to filter by name or role.";
    }

    if (lower.match(/\b(hi|hey|good morning|good afternoon|good evening|howdy|greetings)\b/)) {
        return MOCK_RESPONSES['hello'];
    }

    if (lower.match(/\b(thank|thanks|appreciate)\b/)) {
        return "You're welcome! Is there anything else I can help you with?";
    }

    if (lower.match(/\b(bye|goodbye|see you|later)\b/)) {
        return "Goodbye! Feel free to come back if you need any help with the portal.";
    }

    return "I'm the Hanover AI Assistant. I can help you navigate the portal, find documents, and manage your workflow. What would you like to know?";
}

router.post('/api/chat', async (req, res) => {
    const { messages, username, displayName } = req.body;
    if (!messages) return res.status(400).send('Messages required');

    try {
        const lastUserMsg = [...messages]
            .reverse()
            .find((m: any) => m.role === 'user');

        const userText = lastUserMsg?.content
            ? (typeof lastUserMsg.content === 'string' ? lastUserMsg.content : lastUserMsg.parts?.[0]?.text || '')
            : '';

        const responseText = findBestResponse(userText);

        const mockAssistantMessage = {
            id: 'mock-' + Date.now(),
            role: 'assistant' as const,
            content: responseText,
            parts: [{ type: 'text' as const, text: responseText }],
        };

        res.json(mockAssistantMessage);
    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({ error: 'Chat service unavailable' });
    }
});

router.post('/api/chat/upload', upload.single('file'), async (req, res) => {
    try {
        const file = req.file;
        if (!file) return res.status(400).json({ error: 'No file provided' });

        const fileUrl = `/uploads/${file.filename}`;
        return res.status(200).json({
            message: 'File uploaded successfully',
            url: fileUrl,
        });
    } catch (error) {
        return res.status(500).json({ error: 'Upload failed' });
    }
});

export default router;
