import { Router } from 'express';
import { db } from '../data/store.js';

const router = Router();

export async function sendNotificationToUsers(title: string, message: string, recipientEmpids: number[], senderEmpId: number) {
    if (!recipientEmpids || recipientEmpids.length === 0) return;

    const notification = db.notifications.create({
        data: { title, message, send_date: new Date(), importance: 1, sender: senderEmpId }
    });

    db.joinednotice.createMany({
        data: recipientEmpids.map(empid => ({ empid, notid: notification.notid, read: false })),
    });
}

export async function checkExpiringDocuments(_senderEmpId: number) {
    return 0;
}

router.get('/notifications', async (req, res) => {
    try {
        const username = req.query.username as string || req.headers['x-username'] as string;
        if (!username) return res.status(400).json({ error: 'Username required' });

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) return res.status(404).json({ error: 'Employee not found' });

        const notifications = db.joinednotice.findMany({
            where: { empid: employee.empid },
            include: { notifications: { select: { notid: true, title: true, message: true, send_date: true, importance: true } } },
        });

        const result = notifications
            .filter((jn: any) => jn.notifications)
            .map((jn: any) => ({
                notid: jn.notifications.notid,
                title: jn.notifications.title,
                message: jn.notifications.message,
                send_date: jn.notifications.send_date,
                importance: jn.notifications.importance,
                read: jn.read,
            }));

        res.json(result);
    } catch (error) {
        console.error('Error fetching notifications:', error);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.post('/notifications', async (req, res) => {
    try {
        const { username, title, message, importance, recipientEmpids } = req.body;
        if (!username) return res.status(400).json({ error: 'Username required' });

        const sender = db.employee.findUnique({ where: { username } });
        if (!sender) return res.status(404).json({ error: 'Sender not found' });

        if (!title || !message) return res.status(400).json({ error: 'Title and message are required' });

        const notification = db.notifications.create({
            data: { title, message, send_date: new Date(), importance: importance ?? null, sender: sender.empid }
        });

        if (recipientEmpids && Array.isArray(recipientEmpids) && recipientEmpids.length > 0) {
            db.joinednotice.createMany({
                data: recipientEmpids.map((empid: number) => ({ empid, notid: notification.notid, read: false })),
            });
        }

        res.status(201).json({
            message: 'Notification created',
            notification: {
                notid: notification.notid,
                title: notification.title,
                message: notification.message,
                send_date: notification.send_date,
                importance: notification.importance,
                read: false,
            }
        });
    } catch (error) {
        console.error('Error creating notification:', error);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.get('/notifications/check-expiring', async (_req, res) => {
    res.json({ message: 'No expiring documents found', count: 0 });
});

router.patch('/notifications/:notid/read', async (req, res) => {
    try {
        const { notid } = req.params;
        const { read } = req.body;
        const username = req.body.username || req.headers['x-username'] as string;

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) return res.status(404).json({ error: 'Employee not found' });

        const updated = db.joinednotice.update({
            where: { empid_notid: { empid: employee.empid, notid: parseInt(notid) } },
            data: { read }
        });

        res.json({ message: 'Notification read status updated', read: updated.read });
    } catch (error) {
        console.error('Error updating notification read status:', error);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.delete('/notifications/:notid', async (req, res) => {
    try {
        const { notid } = req.params;
        const username = req.body?.username || req.headers['x-username'] as string;

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) return res.status(404).json({ error: 'Employee not found' });

        db.joinednotice.delete({
            where: { empid_notid: { empid: employee.empid, notid: parseInt(notid) } },
        });

        res.json({ message: 'Notification deleted' });
    } catch (error) {
        console.error('Error deleting notification:', error);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

export default router;
