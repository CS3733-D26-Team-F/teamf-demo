import { Router } from "express";
import { db } from '../data/store.js';

const router = Router();

router.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Username and password are required' });
        }

        const employee = db.employee.findUnique({ where: { username } });

        if (!employee || employee.password !== password) {
            return res.status(401).json({ error: 'Invalid username or password' });
        }

        db.employee.update({
            where: { username },
            data: { isLoggedIn: true },
        });

        res.json({
            employee: {
                empid: employee.empid,
                username: employee.username,
                persona: employee.persona,
                first_name: employee.first_name,
                last_name: employee.last_name,
                pfp_URL: employee.pfp_URL,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Login failed' });
    }
});

router.get('/api/auth/me', async (req, res) => {
    try {
        const username = req.query.username as string || req.headers['x-username'] as string;
        if (!username) return res.status(400).json({ error: 'Username required' });

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) return res.status(404).json({ error: 'Employee not found' });

        res.json({
            employee: {
                empid: employee.empid,
                username: employee.username,
                persona: employee.persona,
                first_name: employee.first_name,
                last_name: employee.last_name,
                pfp_URL: employee.pfp_URL,
                theme: employee.theme,
                widgets: employee.widgets,
                todo: employee.todo,
            }
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to get profile' });
    }
});

router.post('/api/auth/logout', async (_req, res) => {
    res.json({ message: 'Logged out' });
});

export default router;
