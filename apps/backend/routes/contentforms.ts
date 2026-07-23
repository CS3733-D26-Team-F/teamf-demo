import { Router } from 'express';
import { db, ContentForm } from '../data/store.js';
import { upload } from '../setup/upload.js';
import { sendNotificationToUsers } from './notifications.js';
import dayjs from 'dayjs';

const router = Router();

function isAdminPersona(persona: string | null | undefined) {
    return (persona ?? '').toLowerCase() === 'admin';
}

function getSingleParam(value: string | string[] | undefined): string {
    return Array.isArray(value) ? (value[0] ?? '') : (value ?? '');
}

function parseIntegerParam(value: string | string[] | undefined): number {
    return Number.parseInt(getSingleParam(value), 10);
}

function hasFolderAccess(
    employee: { empid: number; persona: string | null; username: string },
    folder: { owner_empid: number; persona: string[]; allowed_users: string[] }
) {
    const hasPersonaAccess = !!employee.persona && folder.persona.includes(employee.persona);
    const hasUserAccess = folder.allowed_users.includes(employee.username);
    return isAdminPersona(employee.persona) || folder.owner_empid === employee.empid || hasPersonaAccess || hasUserAccess;
}

function canSeeFolder(
    employee: { empid: number; persona: string | null; username: string },
    folder: { owner_empid: number; persona: string[]; allowed_users: string[] }
) {
    const hasPersonaAccess = !!employee.persona && folder.persona.includes(employee.persona);
    const hasUserAccess = folder.allowed_users.includes(employee.username);
    return folder.owner_empid === employee.empid || hasPersonaAccess || hasUserAccess;
}

function formatFolder(f: {
    id: number;
    name: string;
    parent_folder_id?: number | null;
    persona: string[];
    allowed_users: string[];
    url: string | null;
    updated_at: Date;
    employee?: { username: string };
    contentform?: Array<{ id: number }>;
}) {
    return {
        id: f.id,
        name: f.name,
        parent_folder_id: f.parent_folder_id ?? null,
        owner: f.employee?.username ?? 'unknown',
        persona: f.persona,
        allowed_users: f.allowed_users,
        associated_docsIDs: (f.contentform ?? []).map(d => d.id),
        date_modified: f.updated_at.toISOString(),
        url: f.url ?? '',
    };
}

function formatContentFormWithFolder(
    contentForm: ContentForm
) {
    const folder = contentForm.folder_id ? db.folders.findUnique({ where: { id: contentForm.folder_id } }) : null;
    return {
        ...contentForm,
        folder: folder?.name ?? '',
    };
}

function resolveRequestUsername(req: any): string | null {
    const bodyUsername = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
    if (bodyUsername && bodyUsername !== 'null' && bodyUsername !== 'undefined') return bodyUsername;

    const queryUsername = typeof req.query?.username === 'string' ? req.query.username.trim() : '';
    if (queryUsername && queryUsername !== 'null' && queryUsername !== 'undefined') return queryUsername;

    const headerUsername = typeof req.headers?.['x-username'] === 'string' ? (req.headers['x-username'] as string).trim() : '';
    if (headerUsername && headerUsername !== 'null' && headerUsername !== 'undefined') return headerUsername;

    return null;
}

// GET /contentforms - list all non-deleted contentforms with folder info
router.get('/contentforms', async (_req, res) => {
    try {
        const contentForms = db.contentform.findMany({
            where: { is_deleted: false },
            include: { folder: true },
        });
        res.json(contentForms.map(formatContentFormWithFolder));
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// POST /updateContentForm - update a contentform by name
router.post('/updateContentForm', async (req, res) => {
    const {
        name,
        newName,
        url,
        owner,
        persona,
        date_modified,
        expiration_date,
        content_type,
        status,
        review_date,
        username,
    } = req.body;

    const expiration = new Date(expiration_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!name) {
        return res.status(400).send({ error: 'Name of content is required' });
    }

    if (!newName || !owner || !persona || !date_modified || !expiration_date || !content_type || !status) {
        return res.status(406).send({ error: 'Make sure all fields are filled in' });
    }

    if (status !== 'Expired' && expiration < today) {
        return res.status(409).send({ error: 'Expiration date should be in the future' });
    }

    if (status === 'Expired' && expiration > today) {
        return res.status(409).send({ error: 'Expiration date or Status should be edited' });
    }

    const updateData: Record<string, any> = {};
    if (newName) updateData.name = newName;
    if (url) updateData.url = url;
    if (owner) updateData.owner = owner;
    if (persona) updateData.persona = persona;
    if (date_modified) updateData.date_modified = date_modified;
    if (expiration_date) updateData.expiration_date = expiration_date;
    if (content_type) updateData.content_type = content_type;
    if (status) updateData.status = status;

    if (Object.keys(updateData).length === 0) {
        return res.status(400).send('No fields to update');
    }

    try {
        const contentForm = db.contentform.update({ where: { name }, data: updateData });

        const senderUsername = resolveRequestUsername(req);
        const sender = senderUsername ? db.employee.findUnique({ where: { username: senderUsername } }) : null;

        if (sender && contentForm.persona && contentForm.persona.length > 0) {
            const recipients = db.employee.findMany({
                where: { persona: { in: contentForm.persona } },
            });
            const recipientEmpids = recipients.map(e => e.empid);
            if (recipientEmpids.length > 0) {
                await sendNotificationToUsers(
                    'Document Updated',
                    `Document "${contentForm.name}" has been updated.`,
                    recipientEmpids,
                    sender.empid,
                );
            }
        }

        if (username) {
            const employee1 = db.employee.findUnique({ where: { username } });
            if (employee1) {
                db.changes.create({
                    data: {
                        id: contentForm.id,
                        empid: employee1.empid,
                        change: 'Updated Document',
                        date: dayjs().subtract(4, 'hour').toDate(),
                    },
                });
            }
        }

        return res.status(200).json({
            message: 'Content form updated successfully',
            data: contentForm,
        });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// POST /addFileToBucket - upload file to local /uploads/
router.post('/addFileToBucket', upload.single('file'), async (req, res) => {
    try {
        const { empid } = req.body;
        const file = req.file;

        if (!file || !empid) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        const employee = db.employee.findUnique({ where: { empid: parseInt(empid) } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found this should be the current user' });
        }

        const persona = employee.persona;
        if (!persona) {
            return res.status(400).json({ error: 'Employee persona is required to determine a storage bucket' });
        }

        const fileUrl = `/uploads/${file.filename}`;

        return res.status(200).json({
            message: 'File uploaded successfully',
            url: fileUrl,
            bucket: persona,
            filename: file.originalname,
        });
    } catch (error) {
        return res.status(500).json({ error: 'Something went wrong with the upload' });
    }
});

// POST /contentforms - create new contentform (with optional file upload)
router.post('/contentforms', upload.single('file'), async (req, res) => {
    try {
        const {
            name,
            ownerUsername,
            date_modified,
            expiration_date,
            content_type,
            status,
            username,
        } = req.body;
        const rawFolderId = req.body.folder_id ?? req.body.folderId;
        const folderId = rawFolderId !== undefined && rawFolderId !== null && rawFolderId !== '' ? Number(rawFolderId) : null;
        const file = req.file;
        const rawUrl = req.body.url;

        if (folderId !== null && Number.isNaN(folderId)) {
            return res.status(400).json({ error: 'Invalid folder id' });
        }

        if (!file && !rawUrl) {
            return res.status(400).json({ error: 'File or URL is required' });
        }

        if (!name || !ownerUsername || !date_modified || !expiration_date || !content_type || !status) {
            return res.status(406).send({ error: 'Make sure all fields are filled in' });
        }

        const persona = JSON.parse(req.body.persona ?? '[]');

        if (!Array.isArray(persona) || persona.length === 0) {
            return res.status(406).json({ error: 'At least one job position is required' });
        }

        const expiration = new Date(expiration_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (expiration < today && status !== 'Expired') {
            return res.status(409).json({ error: 'Document is expired' });
        }

        const employee = db.employee.findUnique({ where: { username: ownerUsername } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found this should be the current user' });
        }

        let contentUrl: string = '';

        if (file) {
            contentUrl = `/uploads/${file.filename}`;
        } else {
            try {
                new URL(rawUrl);
            } catch {
                return res.status(400).json({ error: 'Invalid URL' });
            }
            contentUrl = rawUrl;
        }

        const content = db.contentform.create({
            data: {
                name,
                url: contentUrl,
                owner: ownerUsername,
                persona,
                date_modified: new Date(date_modified),
                expiration_date: new Date(expiration_date),
                content_type,
                status,
                empid: employee.empid,
                folder_id: folderId,
            },
            include: { folder: true },
        });

        db.changes.create({
            data: {
                id: content.id,
                empid: employee.empid,
                change: 'Added Document',
                date: dayjs().subtract(4, 'hour').toDate(),
            },
        });

        return res.status(200).json({
            message: 'Content form created successfully',
            data: formatContentFormWithFolder(content),
            url: contentUrl,
        });
    } catch (error) {
        console.error('contentform create error:', error);
        res.status(500).send('Error creating content');
    }
});

// DELETE /deleteContentForm/:id - hard delete
router.delete('/deleteContentForm/:id', async (req, res) => {
    const id = parseIntegerParam(req.params.id);
    const contentform1 = db.contentform.findUnique({ where: { id } });

    if (!contentform1) {
        return res.status(400).send('No content form of this name');
    }

    try {
        const contentForm = db.contentform.delete({ where: { id } });
        return res.status(200).json({
            message: 'Content form deleted successfully',
            data: contentForm,
        });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/persona/:persona - filter by persona
router.get('/contentforms/persona/:persona', async (req, res) => {
    const persona = getSingleParam(req.params.persona);
    try {
        const contentForms = db.contentform.findMany({
            where: { persona: { has: persona } },
        });
        res.json(contentForms);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/admin - get all forms grouped by persona
router.get('/contentforms/admin', async (_req, res) => {
    try {
        const underwriterForms = db.contentform.findMany({ where: { persona: { has: 'Underwriter' } } });
        const businessAnalystForms = db.contentform.findMany({ where: { persona: { has: 'Business Analyst' } } });
        const actuarialAnalystForms = db.contentform.findMany({ where: { persona: { has: 'Actuarial Analyst' } } });
        const exlOperationsForms = db.contentform.findMany({ where: { persona: { has: 'EXL Operations' } } });
        res.json({
            Underwriter: underwriterForms,
            BusinessAnalyst: businessAnalystForms,
            ActuarialAnalyst: actuarialAnalystForms,
            EXLOperations: exlOperationsForms,
        });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/persona/:persona/:field - get specific field
router.get('/contentforms/persona/:persona/:field', async (req, res) => {
    const persona = getSingleParam(req.params.persona);
    const field = getSingleParam(req.params.field);

    if (!field) {
        return res.status(400).json({ error: 'Field is required' });
    }

    try {
        if (persona === 'Admin') {
            const contentForm = db.contentform.findMany({
                where: { persona: { hasSome: ['Underwriter', 'Business Analyst', 'Actuarial Analyst', 'EXL Operations'] } },
            });
            const links = contentForm.map(item => (item as Record<string, unknown>)[field]);
            res.json(links);
        } else {
            const contentForms = db.contentform.findMany({
                where: { persona: { has: persona } },
            });
            const links = contentForms.map(item => (item as Record<string, unknown>)[field]);
            res.json(links);
        }
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/filter/:persona/:file_type - filter by persona and file type
router.get('/contentforms/filter/:persona/:file_type', async (req, res) => {
    const { persona, file_type } = req.params;
    try {
        const where: any = {};
        if (persona === 'Admin') {
            where.persona = { hasSome: ['Underwriter', 'Business Analyst', 'Actuarial Analyst', 'EXL Operations'] };
        } else {
            where.persona = persona;
        }
        const contentForm = db.contentform.findMany({ where });
        const filtered = contentForm.filter(form => {
            const ext = form.url.split('.').pop();
            return ext === file_type;
        });
        res.json(filtered);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/trash - get deleted documents and folders
router.get('/contentforms/trash', async (req, res) => {
    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const trashedDocuments = db.contentform.findMany({ where: { is_deleted: true } });

        const trashedFolders = db.folders.findMany({
            where: {
                is_deleted: true,
                ...(isAdminPersona(employee.persona)
                    ? {}
                    : {
                        OR: [
                            { owner_empid: employee.empid },
                            { persona: { has: employee.persona ?? '' } },
                            { allowed_users: { has: employee.username } },
                        ],
                    }),
            },
            include: { employee: true, contentform: true },
        });

        res.json({
            documents: trashedDocuments,
            folders: trashedFolders
                .filter(folder => canSeeFolder(employee, folder))
                .map(folder => ({
                    ...formatFolder(folder),
                    is_deleted: folder.is_deleted,
                    deleted_at: folder.deleted_at,
                    documents: (folder.contentform ?? [])
                        .filter((d: any) => d.is_deleted)
                        .map((d: any) => formatContentFormWithFolder(d)),
                })),
        });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// PATCH /contentforms/:id/:username/softdelete - soft delete
router.patch('/contentforms/:id/:username/softdelete', async (req, res) => {
    const usernameParam = getSingleParam(req.params.username);
    try {
        const id = parseIntegerParam(req.params.id);
        const updated = db.contentform.update({
            where: { id },
            data: { is_deleted: true, deleted_at: new Date() },
        });

        const senderUsername = resolveRequestUsername(req);
        const sender = senderUsername ? db.employee.findUnique({ where: { username: senderUsername } }) : null;

        if (sender && updated.persona && updated.persona.length > 0) {
            const allRecipients = [];
            for (const p of updated.persona) {
                const recipients = db.employee.findMany({ where: { persona: p } });
                allRecipients.push(...recipients);
            }

            const adminEmpids = db.admin.findMany().map(a => a.adid);
            const recipientEmpids = [...new Set([...allRecipients.map(e => e.empid), ...adminEmpids])];

            if (recipientEmpids.length > 0) {
                await sendNotificationToUsers(
                    'Document Deleted',
                    `Document "${updated.name}" has been deleted.`,
                    recipientEmpids,
                    sender.empid,
                );
            }
        }

        if (usernameParam) {
            const employee1 = db.employee.findUnique({ where: { username: usernameParam } });
            if (employee1) {
                db.changes.create({
                    data: {
                        id: updated.id,
                        empid: employee1.empid,
                        change: 'Deleted Document',
                        date: dayjs().subtract(4, 'hour').toDate(),
                    },
                });
            }
        }

        res.json(updated);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// PATCH /contentforms/:id/restore - restore from trash
router.patch('/contentforms/:id/restore', async (_req, res) => {
    try {
        const id = parseIntegerParam(_req.params.id);
        const existing = db.contentform.findUnique({ where: { id } });

        if (!existing) {
            return res.status(404).json({ error: 'Document not found' });
        }

        let folderIdForRestore: number | null = existing.folder_id;
        if (existing.folder_id !== null) {
            const parentFolder = db.folders.findUnique({ where: { id: existing.folder_id } });
            if (parentFolder?.is_deleted) {
                folderIdForRestore = null;
            }
        }

        const restored = db.contentform.update({
            where: { id },
            data: { is_deleted: false, deleted_at: null, folder_id: folderIdForRestore },
        });
        res.json(restored);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// DELETE /contentforms/:id/permanent - permanent delete
router.delete('/contentforms/:id/permanent', async (req, res) => {
    try {
        const id = parseIntegerParam(req.params.id);
        const deleted = db.contentform.delete({ where: { id } });
        res.json(deleted);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// PATCH /contentforms/autoexpire - auto-expire old documents
// NOTE: this must stay above GET /contentforms/:id or Express will treat "autoexpire" as an id
router.patch('/contentforms/autoexpire', async (_req, res) => {
    try {
        const now = new Date();
        const updated = db.contentform.findMany({
            where: {
                expiration_date: { lte: now },
                status: { not: 'Expired' },
                is_deleted: false,
            },
        });

        let count = 0;
        for (const doc of updated) {
            db.contentform.update({
                where: { id: doc.id },
                data: { status: 'Expired' },
            });
            count++;
        }

        res.json({ message: `${count} documents expired` });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/archived - archived documents
// NOTE: must stay above GET /contentforms/:id
router.get('/contentforms/archived', async (_req, res) => {
    try {
        const archived = db.contentform.findMany({
            where: { status: 'Archived', is_deleted: false },
            include: { folder: true },
        });
        res.json(archived.map(formatContentFormWithFolder));
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/expired - expired documents
// NOTE: must stay above GET /contentforms/:id
router.get('/contentforms/expired', async (_req, res) => {
    try {
        const expired = db.contentform.findMany({
            where: { status: 'Expired', is_deleted: false },
            include: { folder: true },
        });
        res.json(expired.map(formatContentFormWithFolder));
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// PATCH /contentforms/:id/status - update status
router.patch('/contentforms/:id/status', async (req, res) => {
    try {
        const id = parseIntegerParam(req.params.id);
        const { status } = req.body;
        if (!status) return res.status(400).json({ error: 'status is required' });
        const updated = db.contentform.update({
            where: { id },
            data: { status, expiration_date: new Date() },
            include: { folder: true },
        } as any);
        res.json(formatContentFormWithFolder(updated));
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /folders - list folders for user
router.get('/folders', async (req, res) => {
    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const folders = db.folders.findMany({
            where: {
                is_deleted: false,
                ...(isAdminPersona(employee.persona)
                    ? {}
                    : {
                        OR: [
                            { owner_empid: employee.empid },
                            { persona: { has: employee.persona ?? '' } },
                            { allowed_users: { has: employee.username } },
                        ],
                    }),
            },
            include: { employee: true, contentform: true },
        });

        return res.json(folders.filter(folder => canSeeFolder(employee, folder)).map(formatFolder));
    } catch (error) {
        console.error('folders fetch error:', error);
        return res.status(500).json({ error: 'Could not fetch folders' });
    }
});

// POST /folders - create folder
router.post('/folders', async (req, res) => {
    const { name, persona, allowedUsers, parentFolderId } = req.body as {
        name?: string;
        persona?: string[];
        allowedUsers?: string[];
        parentFolderId?: number | null;
    };

    if (!name || !name.trim()) {
        return res.status(400).json({ error: 'Folder name is required' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const normalizedParentFolderId = parentFolderId === null || parentFolderId === undefined
            ? null
            : Number(parentFolderId);

        if (normalizedParentFolderId !== null && Number.isNaN(normalizedParentFolderId)) {
            return res.status(400).json({ error: 'Invalid parent folder id' });
        }

        if (normalizedParentFolderId !== null) {
            const parentFolder = db.folders.findUnique({ where: { id: normalizedParentFolderId } });
            if (!parentFolder) {
                return res.status(404).json({ error: 'Parent folder not found' });
            }
            if (parentFolder.is_deleted) {
                return res.status(409).json({ error: 'Parent folder is in trash' });
            }
            if (!hasFolderAccess(employee, parentFolder)) {
                return res.status(403).json({ error: 'Not allowed to create inside this parent folder' });
            }
        }

        const folder = db.folders.create({
            data: {
                name: name.trim(),
                owner_empid: employee.empid,
                parent_folder_id: normalizedParentFolderId,
                persona: Array.isArray(persona) && persona.length > 0
                    ? persona
                    : [employee.persona ?? ''].filter(Boolean),
                allowed_users: Array.isArray(allowedUsers)
                    ? Array.from(new Set(allowedUsers.filter(Boolean)))
                    : [],
                updated_at: new Date(),
            },
        });

        const folderWithRelations = {
            ...folder,
            employee: { username: employee.username },
            contentform: [] as Array<{ id: number }>,
        };

        return res.status(201).json(formatFolder(folderWithRelations));
    } catch (error) {
        console.error('folders create error:', error);
        return res.status(500).json({ error: 'Could not create folder' });
    }
});

// PATCH /folders/:id - update folder
router.patch('/folders/:id', async (req, res) => {
    const id = parseIntegerParam(req.params.id);
    const { name, persona, allowedUsers, parentFolderId } = req.body as {
        name?: string;
        persona?: string[];
        allowedUsers?: string[];
        parentFolderId?: number | null;
    };

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const existingFolder = db.folders.findUnique({ where: { id } });
        if (!existingFolder) {
            return res.status(404).json({ error: 'Folder not found' });
        }

        if (!isAdminPersona(employee.persona) && existingFolder.owner_empid !== employee.empid) {
            return res.status(403).json({ error: 'Not allowed to edit this folder' });
        }

        const updateData: Record<string, any> = {};

        if (name !== undefined) {
            const trimmedName = name.trim();
            if (!trimmedName) {
                return res.status(400).json({ error: 'Folder name is required' });
            }
            updateData.name = trimmedName;
        }

        if (Array.isArray(persona)) {
            updateData.persona = persona.filter(Boolean);
        }

        if (Array.isArray(allowedUsers)) {
            updateData.allowed_users = Array.from(new Set(allowedUsers.filter(Boolean)));
        }

        if (parentFolderId !== undefined) {
            const normalizedParentFolderId = parentFolderId === null ? null : Number(parentFolderId);

            if (normalizedParentFolderId !== null && Number.isNaN(normalizedParentFolderId)) {
                return res.status(400).json({ error: 'Invalid parent folder id' });
            }

            if (normalizedParentFolderId === id) {
                return res.status(400).json({ error: 'Folder cannot be its own parent' });
            }

            if (normalizedParentFolderId !== null) {
                const parentFolder = db.folders.findUnique({ where: { id: normalizedParentFolderId } });
                if (!parentFolder) {
                    return res.status(404).json({ error: 'Parent folder not found' });
                }
                if (parentFolder.is_deleted) {
                    return res.status(409).json({ error: 'Parent folder is in trash' });
                }
                if (!hasFolderAccess(employee, parentFolder)) {
                    return res.status(403).json({ error: 'Not allowed to move folder into this parent' });
                }

                let cursor: number | null = parentFolder.id;
                while (cursor !== null) {
                    if (cursor === id) {
                        return res.status(400).json({ error: 'Cannot move folder into its own descendant' });
                    }
                    const nextFolder = db.folders.findUnique({ where: { id: cursor } });
                    cursor = nextFolder?.parent_folder_id ?? null;
                }
            }

            updateData.parent_folder_id = normalizedParentFolderId;
        }

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({ error: 'No changes provided' });
        }

        const updatedFolder = db.folders.update({ where: { id }, data: updateData });

        const folderWithRelations = {
            ...updatedFolder,
            employee: { username: employee.username },
            contentform: db.contentform.findMany({ where: { folder_id: updatedFolder.id } }).map(d => ({ id: d.id })),
        };

        return res.json(formatFolder(folderWithRelations));
    } catch (error) {
        console.error('folders update error:', error);
        return res.status(500).json({ error: 'Could not update folder' });
    }
});

// DELETE /folders/:id - soft delete folder (and its documents)
router.delete('/folders/:id', async (req, res) => {
    const id = parseIntegerParam(req.params.id);

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const folder = db.folders.findUnique({ where: { id } });
        if (!folder) {
            return res.status(404).json({ error: 'Folder not found' });
        }

        if (folder.is_deleted) {
            return res.status(409).json({ error: 'Folder is already in trash' });
        }

        if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid) {
            return res.status(403).json({ error: 'Not allowed to delete this folder' });
        }

        const docsInFolder = db.contentform.findMany({
            where: { folder_id: id, is_deleted: false },
        });

        let softDeletedCount = 0;
        for (const doc of docsInFolder) {
            db.contentform.update({
                where: { id: doc.id },
                data: { is_deleted: true, deleted_at: new Date() },
            });
            softDeletedCount++;
        }

        db.folders.update({
            where: { id },
            data: { is_deleted: true, deleted_at: new Date(), updated_at: new Date() },
        });

        return res.json({
            message: 'Folder deleted and contents moved to trash',
            softDeletedCount,
            folderName: folder.name,
        });
    } catch (error) {
        console.error('folders delete error:', error);
        return res.status(500).json({ error: 'Could not delete folder' });
    }
});

// PATCH /folders/:id/restore - restore folder from trash
router.patch('/folders/:id/restore', async (req, res) => {
    const id = parseIntegerParam(req.params.id);

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const folder = db.folders.findUnique({ where: { id } });
        if (!folder) {
            return res.status(404).json({ error: 'Folder not found' });
        }

        if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid) {
            return res.status(403).json({ error: 'Not allowed to restore this folder' });
        }

        if (!folder.is_deleted) {
            return res.status(409).json({ error: 'Folder is not in trash' });
        }

        db.folders.update({
            where: { id },
            data: { is_deleted: false, deleted_at: null, updated_at: new Date() },
        });

        const docsInFolder = db.contentform.findMany({
            where: { folder_id: id, is_deleted: true },
        });

        let restoredDocsCount = 0;
        for (const doc of docsInFolder) {
            db.contentform.update({
                where: { id: doc.id },
                data: { is_deleted: false, deleted_at: null },
            });
            restoredDocsCount++;
        }

        return res.json({ message: 'Folder restored', restoredDocsCount });
    } catch (error) {
        return res.status(500).json({ error: 'Could not restore folder' });
    }
});

// DELETE /folders/:id/permanent - permanently delete folder
router.delete('/folders/:id/permanent', async (req, res) => {
    const id = parseIntegerParam(req.params.id);

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const folder = db.folders.findUnique({ where: { id } });
        if (!folder) {
            return res.status(404).json({ error: 'Folder not found' });
        }

        if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid) {
            return res.status(403).json({ error: 'Not allowed to permanently delete this folder' });
        }

        if (!folder.is_deleted) {
            return res.status(409).json({ error: 'Folder must be in trash before permanent delete' });
        }

        const docsInFolder = db.contentform.findMany({ where: { folder_id: id } });
        let deletedDocsCount = 0;
        for (const doc of docsInFolder) {
            db.contentform.delete({ where: { id: doc.id } });
            deletedDocsCount++;
        }

        db.folders.delete({ where: { id } });

        return res.json({ message: 'Folder permanently deleted', deletedDocsCount });
    } catch (error) {
        return res.status(500).json({ error: 'Could not permanently delete folder' });
    }
});

// POST /folders/:id - copy folder
router.post('/folders/:id', async (req, res) => {
    const id = parseIntegerParam(req.params.id);

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const folderToCopy = db.folders.findUnique({ where: { id } });
        if (!folderToCopy) {
            return res.status(404).json({ error: 'Folder to copy not found' });
        }

        if (folderToCopy.is_deleted) {
            return res.status(409).json({ error: 'Cannot duplicate a folder in trash' });
        }

        const hasPersonaAccess = !!employee.persona && folderToCopy.persona.includes(employee.persona);
        const hasUserAccess = folderToCopy.allowed_users.includes(employee.username);

        if (!isAdminPersona(employee.persona) && folderToCopy.owner_empid !== employee.empid && !hasPersonaAccess && !hasUserAccess) {
            return res.status(403).json({ error: 'Not allowed to duplicate this folder' });
        }

        const buildCopyFolderName = () => {
            const baseName = folderToCopy.name;
            let counter = 1;
            let candidate = `${baseName} (Copy)`;

            while (db.folders.findMany({ where: { owner_empid: employee.empid } }).some(f => f.name === candidate)) {
                counter++;
                candidate = `${baseName} (Copy ${counter})`;
            }

            return candidate;
        };

        const buildCopyContentName = (baseName: string) => {
            let counter = 1;
            let candidate = `${baseName} (Copy)`;

            while (db.contentform.findUnique({ where: { name: candidate } })) {
                counter++;
                candidate = `${baseName} (Copy ${counter})`;
            }

            return candidate;
        };

        const buildCopyUrl = (sourceUrl: string) => {
            let counter = 1;
            let candidate = sourceUrl;

            while (db.contentform.findFirst({ where: { url: candidate } })) {
                const separator = sourceUrl.includes('?') ? '&' : '?';
                candidate = `${sourceUrl}${separator}copy=${counter}`;
                counter++;
            }

            return candidate;
        };

        const newFolderName = buildCopyFolderName();

        const newFolder = db.folders.create({
            data: {
                name: newFolderName,
                owner_empid: employee.empid,
                parent_folder_id: folderToCopy.parent_folder_id ?? null,
                persona: folderToCopy.persona,
                allowed_users: folderToCopy.allowed_users,
                updated_at: new Date(),
            },
        });

        const docsInFolder = db.contentform.findMany({ where: { folder_id: folderToCopy.id } });

        const copiedContentForms = docsInFolder.map(content => {
            const copiedName = buildCopyContentName(content.name);
            const copiedUrl = buildCopyUrl(content.url);

            return db.contentform.create({
                data: {
                    name: copiedName,
                    url: copiedUrl,
                    owner: content.owner,
                    persona: content.persona,
                    date_modified: content.date_modified,
                    expiration_date: content.expiration_date,
                    content_type: content.content_type,
                    status: content.status,
                    review_date: content.review_date,
                    empid: content.empid,
                    folder_id: newFolder.id,
                },
            });
        });

        return res.json({
            message: 'Folder copied successfully',
            folder: formatFolder({
                ...newFolder,
                employee: { username: employee.username },
                contentform: copiedContentForms.map(c => ({ id: c.id })),
            }),
            contentForms: copiedContentForms.map(formatContentFormWithFolder),
        });
    } catch (error) {
        console.error('folders copy error:', error);
        return res.status(500).json({ error: 'Could not copy folder' });
    }
});

// PATCH /contentforms/folder/bulk - bulk move docs to folder
router.patch('/contentforms/folder/bulk', async (req, res) => {
    const { ids, folderId } = req.body as { ids?: number[]; folderId?: number | null };

    if (!Array.isArray(ids) || ids.length === 0) {
        return res.status(400).json({ error: 'Document ids are required' });
    }

    if (folderId !== null && folderId !== undefined && Number.isNaN(Number(folderId))) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const normalizedFolderId = folderId === null || folderId === undefined ? null : Number(folderId);

        if (normalizedFolderId !== null) {
            const folder = db.folders.findUnique({ where: { id: normalizedFolderId } });
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const hasPersonaAccess = !!employee.persona && folder.persona.includes(employee.persona);
            const hasUserAccess = folder.allowed_users.includes(employee.username);

            if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid && !hasPersonaAccess && !hasUserAccess) {
                return res.status(403).json({ error: 'Not allowed to use this folder' });
            }
        }

        let count = 0;
        for (const docId of ids) {
            const doc = db.contentform.findUnique({ where: { id: docId } });
            if (doc) {
                db.contentform.update({ where: { id: docId }, data: { folder_id: normalizedFolderId } });
                count++;
            }
        }

        return res.json({ updated: count });
    } catch (error) {
        return res.status(500).json({ error: 'Could not move documents' });
    }
});

// PATCH /contentforms/:id/folder - move doc to folder
router.patch('/contentforms/:id/folder', async (req, res) => {
    const id = parseIntegerParam(req.params.id);
    const { folderId } = req.body as { folderId?: number | null };

    if (Number.isNaN(id)) {
        return res.status(400).json({ error: 'Invalid document id' });
    }

    if (folderId !== null && folderId !== undefined && Number.isNaN(Number(folderId))) {
        return res.status(400).json({ error: 'Invalid folder id' });
    }

    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) {
            return res.status(404).json({ error: 'Employee not found' });
        }

        const normalizedFolderId = folderId === null || folderId === undefined ? null : Number(folderId);

        if (normalizedFolderId !== null) {
            const folder = db.folders.findUnique({ where: { id: normalizedFolderId } });
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const hasPersonaAccess = !!employee.persona && folder.persona.includes(employee.persona);
            const hasUserAccess = folder.allowed_users.includes(employee.username);

            if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid && !hasPersonaAccess && !hasUserAccess) {
                return res.status(403).json({ error: 'Not allowed to use this folder' });
            }
        }

        const updated = db.contentform.update({ where: { id }, data: { folder_id: normalizedFolderId } });

        return res.json(formatContentFormWithFolder(updated));
    } catch (error) {
        return res.status(500).json({ error: 'Could not move document' });
    }
});

// GET /contentforms/:id - get single contentform
router.get('/contentforms/:id', async (req, res) => {
    try {
        const id = parseIntegerParam(req.params.id);
        const doc = db.contentform.findUnique({ where: { id } });
        if (!doc) return res.status(404).json({ error: 'Not found' });
        const folder = doc.folder_id ? db.folders.findUnique({ where: { id: doc.folder_id } }) : null;
        res.json(formatContentFormWithFolder(doc));
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// POST /contentforms/:id/checkout - checkout document
router.post('/contentforms/:id/checkout', async (req, res) => {
    const id = parseIntegerParam(req.params.id);
    const username = resolveRequestUsername(req);

    if (!username) {
        return res.status(400).json({ error: 'Requires username' });
    }

    try {
        const user = db.employee.findUnique({ where: { username } });
        const isAdmin = user?.persona === 'Admin';
        const userPersona = user?.persona || '';

        const current = db.contentform.findUnique({ where: { id } });

        if (!current) {
            return res.status(404).send('Document not found');
        }

        if (!isAdmin && !current.persona.includes(userPersona)) {
            return res.status(403).json({ error: 'Your role does not have permission to checkout or modify this document.' });
        }

        if (current.checkout_username && current.checkout_username !== username) {
            if (!isAdmin) {
                return res.status(423).json({
                    error: `Document is already checked out by ${current.checkout_username} since ${current.checkout_date}`,
                });
            }
        }

        try {
            const updated = db.contentform.update({
                where: { id },
                data: { checkout_username: username, checkout_date: new Date() },
            });

            const employee1 = db.employee.findUnique({ where: { username } });
            if (employee1) {
                db.changes.create({
                    data: {
                        id: updated.id,
                        empid: employee1.empid,
                        change: 'Checked Out Document',
                        date: dayjs().subtract(4, 'hour').toDate(),
                    },
                });
            }

            return res.status(200).json({
                message: 'Document checked out successfully',
                checkedOutBy: username,
                checkedOutAt: updated.checkout_date,
            });
        } catch (error) {
            res.status(500).json({ error: 'Something went wrong writing the checkout to the database' });
        }
    } catch (error) {
        console.error('Checkout route error:', error);
        res.status(500).json({ error: 'Something went wrong processing the checkout' });
    }
});

// POST /contentforms/:id/checkin - checkin document
router.post('/contentforms/:id/checkin', async (req, res) => {
    const id = parseIntegerParam(req.params.id);
    const username = resolveRequestUsername(req);

    if (!username) {
        return res.status(400).json({ error: 'Requires username' });
    }

    try {
        const user = db.employee.findUnique({ where: { username } });
        const isAdmin = user?.persona === 'Admin';
        const userPersona = user?.persona || '';

        const current = db.contentform.findUnique({ where: { id } });

        if (!current) {
            return res.status(404).send('Document not found');
        }

        if (!isAdmin && !current.persona.includes(userPersona)) {
            return res.status(403).json({ error: 'Your role does not have permission to modify this document.' });
        }

        const { checkout_username: takenBy } = current;

        if (!takenBy) {
            return res.status(400).send('Document is not currently checked out');
        }

        if (takenBy !== username && !isAdmin) {
            return res.status(401).json({ error: 'You can only check in documents that you have checked out' });
        }

        try {
            const updated = db.contentform.update({
                where: { id },
                data: { checkout_username: null, checkout_date: null },
            });

            const employee1 = db.employee.findUnique({ where: { username } });
            if (employee1) {
                db.changes.create({
                    data: {
                        id: updated.id,
                        empid: employee1.empid,
                        change: 'Checked In Document',
                        date: dayjs().subtract(4, 'hour').toDate(),
                    },
                });
            }

            return res.status(200).json({
                message: 'Document checked in successfully',
                checkedInBy: username,
            });
        } catch (error) {
            res.status(500).json({ error: 'Something went wrong writing the checkin to the database' });
        }
    } catch (error) {
        console.error('Checkin route error:', error);
        res.status(500).json({ error: 'Something went wrong processing the checkin' });
    }
});

// GET /contentforms/:id/checkout_status - get checkout status
router.get('/contentforms/:id/checkout_status', async (req, res) => {
    const id = parseIntegerParam(req.params.id);

    try {
        const current = db.contentform.findUnique({ where: { id } });

        if (!current) return res.status(404).json({ error: 'Document not found' });

        const { checkout_username: takenBy, checkout_date } = current;

        if (!takenBy) {
            return res.status(200).json({ isCheckedOut: false });
        }
        return res.status(200).json({
            isCheckedOut: true,
            checkedOutBy: takenBy,
            checkedOutAt: checkout_date,
        });
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/checkout/all - get all checked out docs
router.get('/contentforms/checkout/all', async (_req, res) => {
    try {
        const forms = db.contentform.findMany({
            where: { checkout_username: { not: null } },
        });

        const result = forms.map(form => ({
            id: form.id,
            checkedOutBy: form.checkout_username,
            checkedOutAt: form.checkout_date,
        }));

        return res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ error: 'Something is Wrong' });
    }
});

// PUT /contentforms/:id - update contentform with file upload
router.put('/contentforms/:id', upload.single('file'), async (req, res) => {
    try {
        const id = parseIntegerParam(req.params.id);
        const {
            name,
            ownerUsername,
            owner,
            date_modified,
            expiration_date,
            review_date,
            content_type,
            status,
            username,
        } = req.body;
        const resolvedOwner = ownerUsername ?? owner;
        const rawPersona = req.body.persona;
        const persona = typeof rawPersona === 'string' ? JSON.parse(rawPersona) : (rawPersona ?? []);
        const rawFolderId = req.body.folder_id ?? req.body.folderId;
        const folderId = rawFolderId !== undefined && rawFolderId !== null && rawFolderId !== '' ? Number(rawFolderId) : null;

        if (folderId !== null && Number.isNaN(folderId)) {
            return res.status(400).json({ error: 'Invalid folder id' });
        }

        if (!name || !resolvedOwner || !date_modified || !expiration_date || !content_type || !status) {
            return res.status(406).json({ error: 'Make sure all fields are filled in' });
        }

        if (!Array.isArray(persona) || persona.length === 0) {
            return res.status(406).json({ error: 'At least one job position is required' });
        }

        if (folderId !== null) {
            const employee = db.employee.findUnique({ where: { username: resolvedOwner } });
            if (!employee) {
                return res.status(404).json({ error: 'Employee not found' });
            }

            const folder = db.folders.findUnique({ where: { id: folderId } });
            if (!folder) {
                return res.status(404).json({ error: 'Folder not found' });
            }

            const hasPersonaAccess = !!employee.persona && folder.persona.includes(employee.persona);
            const hasUserAccess = folder.allowed_users.includes(employee.username);

            if (!isAdminPersona(employee.persona) && folder.owner_empid !== employee.empid && !hasPersonaAccess && !hasUserAccess) {
                return res.status(403).json({ error: 'Not allowed to use this folder' });
            }
        }

        const expiration = new Date(expiration_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        if (expiration < today && status !== 'Expired') {
            return res.status(409).json({ error: 'Document is expired' });
        }

        const updateData: Record<string, any> = {
            name,
            owner: resolvedOwner,
            persona,
            date_modified: today,
            expiration_date: expiration_date ? new Date(expiration_date) : null,
            content_type,
            status,
            review_date: null,
        };

        if (folderId !== null || rawFolderId === '' || rawFolderId === null) {
            updateData.folder_id = folderId;
        }

        if (req.file) {
            updateData.url = `/uploads/${req.file.filename}`;
        } else if (req.body.url) {
            try {
                new URL(req.body.url);
            } catch {
                return res.status(400).json({ error: 'Invalid URL' });
            }
            updateData.url = req.body.url;
        }

        const updated = db.contentform.update({ where: { id }, data: updateData });

        const senderUsername = resolveRequestUsername(req);
        const sender = senderUsername ? db.employee.findUnique({ where: { username: senderUsername } }) : null;

        if (sender && updated.persona && updated.persona.length > 0) {
            const allRecipients = [];
            for (const p of updated.persona) {
                const recipients = db.employee.findMany({ where: { persona: p } });
                allRecipients.push(...recipients);
            }

            const adminEmpids = db.admin.findMany().map(a => a.adid);
            const recipientEmpids = [...new Set([...allRecipients.map(e => e.empid), ...adminEmpids])];

            if (recipientEmpids.length > 0) {
                await sendNotificationToUsers(
                    'Document Updated',
                    `Document "${updated.name}" has been updated.`,
                    recipientEmpids,
                    sender.empid,
                );
            }
        }

        if (username) {
            const employee1 = db.employee.findUnique({ where: { username } });
            if (employee1) {
                db.changes.create({
                    data: {
                        id: updated.id,
                        empid: employee1.empid,
                        change: 'Updated Document',
                        date: dayjs().subtract(4, 'hour').toDate(),
                    },
                });
            }
        }

        res.json(updated);
    } catch (error) {
        console.error('Error updating document:', error);
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentnames/:id - get document name by id
router.get('/contentnames/:id', async (req, res) => {
    try {
        const id = parseIntegerParam(req.params.id);
        const contentForm = db.contentform.findUnique({ where: { id } });
        if (!contentForm) return res.status(404).json({ error: 'Not found' });
        res.json(contentForm.name);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// GET /contentforms/employee/:empid - get docs by employee
router.get('/contentforms/employee/:empid', async (req, res) => {
    try {
        const empid = parseIntegerParam(req.params.empid);
        const contentForms = db.contentform.findMany({ where: { empid } });
        res.json(contentForms);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// POST /newtag - create tag
router.post('/newtag', async (req, res) => {
    const { name } = req.body;
    if (!name) {
        return res.status(400).json({ error: 'Must name the tag' });
    }

    try {
        const tags = db.metatags.findMany();
        const maxMetid = tags.reduce((max, t) => Math.max(max, t.metid), 0);
        const newTag = { metid: maxMetid + 1, tag_name: name };
        tags.push(newTag);

        return res.status(200).json({
            message: 'new tag added',
            data: newTag,
        });
    } catch (error) {
        res.status(500).json({ error: 'Cannot add a tag' });
    }
});

// POST /assigntag - assign tag to doc
router.post('/assigntag', async (req, res) => {
    const idInt = Number(req.body.id);
    const metidInt = Number(req.body.metid);

    const form = db.contentform.findUnique({ where: { id: idInt } });
    const tags = db.metatags.findMany();
    const tag = tags.find(t => t.metid === metidInt);

    if (!form) {
        return res.status(400).json({ error: 'Form not found' });
    }

    if (!tag) {
        return res.status(400).json({ error: 'Tag not found' });
    }

    try {
        db.jointagscontent.createMany({ data: [{ id: form.id, metid: tag.metid }] });
        return res.status(200).json('Tag assigned');
    } catch (error) {
        return res.status(500).json({ error });
    }
});

// GET /grabtaggedforms/:name - get docs with tag
router.get('/grabtaggedforms/:name', async (req, res) => {
    const name = getSingleParam(req.params.name);

    const tags = db.metatags.findMany();
    const tag = tags.find(t => t.tag_name === name);

    if (!tag) {
        return res.status(200).json({ data: [] });
    }

    try {
        const join = db.jointagscontent.findMany({ where: { metid: tag.metid } });
        const tagged = join.map(formid => formid.id);
        const forms = db.contentform.findMany({ where: { id: { in: tagged } } });
        return res.status(200).json({ data: forms });
    } catch (error) {
        res.status(500).json({ error: 'Cannot find forms with this tag' });
    }
});

// GET /grabformtags/:name - get tags for doc
router.get('/grabformtags/:name', async (req, res) => {
    const name = getSingleParam(req.params.name);

    const form = db.contentform.findFirst({ where: { name } });

    if (!form) {
        return res.status(200).json({ data: [] });
    }

    try {
        const join = db.jointagscontent.findMany({ where: { id: form.id } });
        const tagged = join.map(tagid => tagid.metid);
        const allTags = db.metatags.findMany();
        const tags = allTags.filter(t => tagged.includes(t.metid));
        return res.status(200).json({ data: tags });
    } catch (error) {
        res.status(500).json({ error: 'Cannot find tags for this form' });
    }
});

// DELETE /unassigntag - unassign tag
router.delete('/unassigntag', async (req, res) => {
    const idInt = Number(req.body.id);
    const metidInt = Number(req.body.metid);

    try {
        const removeTag = db.jointagscontent.deleteMany({
            where: { id: idInt, metid: metidInt },
        });

        if (removeTag) {
            return res.status(200).json({ message: 'Tag removed', data: removeTag });
        }
    } catch (error) {
        return res.status(500).json({ error: 'Cannot remove a tag' });
    }
});

// DELETE /deletetag - delete tag
router.delete('/deletetag', async (req, res) => {
    const { name } = req.body;

    if (!name) {
        return res.status(400).json({ error: 'Must include the tag' });
    }

    try {
        const allTags = db.metatags.findMany();
        const tagIdx = allTags.findIndex(t => t.tag_name === name);
        if (tagIdx === -1) {
            return res.status(404).json({ error: 'Tag not found' });
        }
        const deletedTag = allTags[tagIdx];

        return res.status(200).json({
            message: 'tag deleted',
            data: deletedTag,
        });
    } catch (error) {
        res.status(500).json({ error: 'Cannot remove a tag' });
    }
});

// GET /getTags - list all tags
router.get('/getTags', async (_req, res) => {
    const tags = db.metatags.findMany();
    return res.json({ data: tags });
});

// GET /favorites - get favorite docs for user
router.get('/favorites', async (req, res) => {
    try {
        const username = resolveRequestUsername(req);
        if (!username) {
            return res.status(400).json({ error: 'Username required' });
        }

        const employee = db.employee.findUnique({ where: { username } });
        if (!employee) return res.status(404).json({ error: 'No employee found' });

        const favRows = db.joinedfavorites.findMany({ where: { empid: employee.empid } });
        const ids = favRows.map(r => r.id);
        const forms = db.contentform.findMany({ where: { id: { in: ids } } });
        return res.json(forms);
    } catch (err) {
        res.status(500).json({ error: 'No favorite documents found' });
    }
});

// POST /addFavorite - add favorite
router.post('/addFavorite', async (req, res) => {
    const { username, formname } = req.body;

    const employee = db.employee.findUnique({ where: { username } });
    const document = db.contentform.findUnique({ where: { name: formname } });

    if (!document || !employee) {
        return res.status(404).json({ error: 'No document/employee found with this name' });
    }

    try {
        const addFavorite = db.joinedfavorites.create({
            data: { empid: employee.empid, id: document.id },
        });
        return res.json(addFavorite);
    } catch (error) {
        return res.status(500).json({ error: 'Could not add document to favorites' });
    }
});

// DELETE /removeFavorite - remove favorite
router.delete('/removeFavorite', async (req, res) => {
    const { username, formname } = req.body;

    const employee = db.employee.findUnique({ where: { username } });
    const document = db.contentform.findUnique({ where: { name: formname } });

    if (!document || !employee) {
        return res.status(404).json({ error: 'No document/employee found with this name' });
    }

    try {
        const removed = db.joinedfavorites.deleteMany({
            where: { empid: employee.empid, id: document.id },
        });
        return res.json(removed);
    } catch (error) {
        return res.status(500).json({ error: 'Could not remove document from favorites' });
    }
});

// POST /transactionDates - get transactions for today
router.post('/transactionDates', async (_req, res) => {
    try {
        const start = new Date();
        start.setUTCHours(0, 0, 0, 0);

        const end = new Date();
        end.setUTCHours(23, 59, 59, 999);

        const allChanges = db.changes.findMany();
        const transactions = allChanges.filter(c => {
            if (!c.date) return false;
            return c.date >= start && c.date <= end;
        });

        return res.json(transactions);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

// POST /changes - get change history
router.post('/changes', async (req, res) => {
    const username = resolveRequestUsername(req);

    if (!username) {
        return res.json([]);
    }

    try {
        const emp1 = db.employee.findUnique({ where: { username } });

        if (!emp1) {
            return res.json([]);
        }

        if (emp1.persona === 'Admin') {
            const changes = db.changes.findMany();
            return res.json(changes);
        }

        const changes = db.changes.findMany({ where: { empid: emp1.empid } });
        res.json(changes);
    } catch (error) {
        res.status(500).json({ error: 'Something went wrong' });
    }
});

export default router;
