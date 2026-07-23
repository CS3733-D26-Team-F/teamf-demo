import { Router } from 'express';
import { db } from '../data/store.js';
import { upload } from '../setup/upload.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = Router();

router.get('/employees', async (_req, res) => {
    const employees = db.employee.findMany();
    res.json(employees);
});

router.post('/getEmployee', async (req, res) => {
    const { username } = req.body;
    if (!username) return res.status(400).send('Missing field required');

    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'User not Found' });

    return res.status(200).json({ message: 'Employee found', data: employee });
});

router.get('/employeenames/:empid', async (req, res) => {
    try {
        const empid = parseInt(req.params.empid);
        const employee = db.employee.findUnique({ where: { empid } });
        if (!employee) return res.status(404).json({ error: 'Not found' });
        res.json(employee.first_name + ' ' + employee.last_name);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.patch('/updateEmployee', async (req, res) => {
    const { username, newUsername, password, persona, first_name, last_name, pfp_URL } = req.body;

    if (!username) return res.status(400).send('Current username is required');

    const updateData: any = {};
    if (newUsername) updateData.username = newUsername;
    if (password) updateData.password = password;
    if (persona) updateData.persona = persona;
    if (first_name) updateData.first_name = first_name;
    if (last_name) updateData.last_name = last_name;
    if (pfp_URL) updateData.pfp_URL = pfp_URL;

    if (Object.keys(updateData).length === 0) return res.status(400).send('No fields to update');

    try {
        const employee = db.employee.update({ where: { username }, data: updateData });

        if (persona === 'Admin') {
            db.admin.create({ data: { adid: employee.empid } });
        } else {
            db.admin.deleteMany({ where: { adid: employee.empid } });
        }

        return res.status(200).json({ message: 'Employee updated', data: employee });
    } catch (error) {
        console.error('updateEmployee error:', error);
        res.status(500).json({ error: 'Something went wrong updating employee' });
    }
});

router.post('/addEmployee', async (req, res) => {
    const { username, password, persona, first_name, last_name, pfp_URL } = req.body;

    if (!username || !password || !first_name || !last_name) {
        return res.status(400).send('Missing field required');
    }

    try {
        const existing = db.employee.findUnique({ where: { username } });
        if (existing) return res.status(409).json({ error: 'Username already taken' });

        if (persona === 'Admin') {
            const newEmp = db.employee.create({
                data: {
                    username, password, persona, first_name, last_name,
                    pfp_URL: pfp_URL || null,
                    admin: { create: {} },
                },
            });
            return res.status(200).json({ message: 'new admin added', data: newEmp });
        } else {
            const newEmp = db.employee.create({
                data: { username, password, persona, first_name, last_name, pfp_URL: pfp_URL || null },
            });
            return res.status(200).json({ message: 'new employee added', data: newEmp });
        }
    } catch (error) {
        console.error('Add employee error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

router.delete('/deleteEmployee/:name', async (req, res) => {
    try {
        const { name } = req.params;
        const user = db.employee.findUnique({ where: { username: name } });
        if (!user) return res.status(404).send('Not Found');

        const deletedEmp = db.employee.delete({ where: { username: name } });
        return res.status(200).json({ message: 'Employee removed', data: deletedEmp });
    } catch (error) {
        res.status(500).json({ error: 'Server error' });
    }
});

router.post('/employees/:empid/profile-picture', upload.single('file'), async (req, res) => {
    try {
        const empid = Number(req.params.empid);
        const file = req.file;
        if (!empid || !file) return res.status(400).json({ error: 'empid and file are required' });
        if (!file.mimetype.startsWith('image/')) return res.status(400).json({ error: 'Only image uploads are allowed' });

        const employee = db.employee.findUnique({ where: { empid } });
        if (!employee) return res.status(404).json({ error: 'Employee not found' });

        const pfpUrl = `/uploads/${file.filename}`;
        const updated = db.employee.update({ where: { empid }, data: { pfp_URL: pfpUrl } });

        return res.status(200).json({ message: 'Profile picture uploaded', data: updated });
    } catch (e) {
        return res.status(500).json({ error: 'Unexpected error' });
    }
});

router.post('/updateTheme', async (req, res) => {
    const { empid, theme } = req.body;
    if (!empid || theme === undefined) return res.status(400).send('Missing field required');

    try {
        const employee = db.employee.update({ where: { empid }, data: { theme } });
        return res.status(200).json({ message: 'Theme updated', data: employee });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

router.get('/getWidgets', async (req, res) => {
    const username = req.query.username as string;
    if (!username) return res.status(400).json({ error: 'Username query parameter is required' });

    const empl = db.employee.findUnique({ where: { username } });
    if (!empl) return res.status(404).json('Employee Not Found');

    res.json(empl.widgets);
});

router.post('/addWidgets', async (req, res) => {
    const { username, widgets } = req.body || {};
    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const newWidgets = [...employee.widgets, ...widgets];
    const updated = db.employee.update({ where: { username }, data: { widgets: newWidgets } });
    res.json(updated.widgets);
});

router.post('/removeWidgets', async (req, res) => {
    const { username, widgets } = req.body || {};
    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const newWidgets = employee.widgets.filter(w => !widgets.includes(w));
    const updated = db.employee.update({ where: { username }, data: { widgets: newWidgets } });
    res.json(updated.widgets);
});

router.get('/getToDo', async (req, res) => {
    const username = req.query.username as string;
    if (!username) return res.status(400).json({ error: 'Username query parameter is required' });

    const empl = db.employee.findUnique({ where: { username } });
    if (!empl) return res.status(404).json('Employee Not Found');

    res.json(empl.todo);
});

router.post('/addToDo', async (req, res) => {
    const { username, todo } = req.body || {};
    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const newtodos = [...employee.todo, ...todo];
    const updated = db.employee.update({ where: { username }, data: { todo: newtodos } });
    res.json(updated.todo);
});

router.post('/removeToDo', async (req, res) => {
    const { username, todo } = req.body || {};
    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    const newtodos = employee.todo.filter(t => !todo.includes(t));
    const updated = db.employee.update({ where: { username }, data: { todo: newtodos } });
    res.json(updated.todo);
});

router.post('/updateToDo', async (req, res) => {
    const { username, todo } = req.body || {};
    const employee = db.employee.findUnique({ where: { username } });
    if (!employee) return res.status(404).json({ error: 'Employee not found' });

    try {
        const updated = db.employee.update({ where: { username }, data: { todo } });
        res.json(updated.todo);
    } catch (error) {
        res.status(500).json({ error: 'Could not update tasks' });
    }
});

export default router;
