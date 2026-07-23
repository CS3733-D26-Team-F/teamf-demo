export interface Employee {
    empid: number;
    username: string;
    password: string;
    persona: string | null;
    theme: number;
    isLoggedIn: boolean;
    first_name: string | null;
    last_name: string | null;
    created_at: Date;
    pfp_URL: string | null;
    widgets: string[];
    todo: string[];
}

export interface Admin {
    adid: number;
}

export interface ContentForm {
    id: number;
    name: string;
    url: string;
    owner: string | null;
    persona: string[];
    date_modified: Date;
    expiration_date: Date;
    content_type: string;
    status: string;
    empid: number | null;
    is_favorite: boolean;
    deleted_at: Date | null;
    is_deleted: boolean;
    checkout_username: string | null;
    checkout_date: Date | null;
    review_date: Date | null;
    folder_id: number | null;
    warning: boolean | null;
}

export interface Folder {
    id: number;
    name: string;
    owner_empid: number;
    persona: string[];
    created_at: Date;
    updated_at: Date;
    url: string | null;
    allowed_users: string[];
    deleted_at: Date | null;
    is_deleted: boolean;
    parent_folder_id: number | null;
}

export interface JoinedFavorite {
    empid: number;
    id: number;
}

export interface Notification {
    notid: number;
    title: string;
    message: string;
    send_date: Date;
    importance: number | null;
    sender: number | null;
}

export interface JoinedNotice {
    empid: number;
    notid: number;
    read: boolean;
}

export interface Metatag {
    metid: number;
    tag_name: string;
}

export interface Jointagscontent {
    id: number;
    metid: number;
}

export interface Change {
    chad: number;
    id: number | null;
    empid: number | null;
    change: string | null;
    date: Date | null;
}

let nextEmpid = 10;
let nextDocId = 100;
let nextFolderId = 20;
let nextNotid = 10;
let nextMetid = 5;
let nextChad = 50;

const employees: Employee[] = [
    { empid: 1, username: 'admin', password: 'admin', persona: 'Admin', theme: 0, isLoggedIn: false, first_name: 'Alice', last_name: 'Admin', created_at: new Date('2025-01-15'), pfp_URL: null, widgets: ['docstats', 'stats'], todo: ['Review pending documents', 'Update team policies'] },
    { empid: 2, username: 'junderwriter', password: 'pass123', persona: 'Underwriter', theme: 0, isLoggedIn: false, first_name: 'James', last_name: 'Underwood', created_at: new Date('2025-02-01'), pfp_URL: null, widgets: ['docstats', 'calendar'], todo: ['Complete risk assessment for Policy #4421'] },
    { empid: 3, username: 'mbusiness', password: 'pass123', persona: 'Business Analyst', theme: 0, isLoggedIn: false, first_name: 'Maria', last_name: 'Business', created_at: new Date('2025-02-10'), pfp_URL: null, widgets: ['stats', 'docstats', 'calendar'], todo: ['Prepare Q2 analysis report'] },
    { empid: 4, username: 'kactuary', password: 'pass123', persona: 'Actuarial Analyst', theme: 0, isLoggedIn: false, first_name: 'Kevin', last_name: 'Acton', created_at: new Date('2025-03-01'), pfp_URL: null, widgets: ['charts', 'transactions', 'stats'], todo: ['Recalculate loss ratios'] },
    { empid: 5, username: 'lexl', password: 'pass123', persona: 'EXL Operations', theme: 0, isLoggedIn: false, first_name: 'Lisa', last_name: 'Exley', created_at: new Date('2025-03-15'), pfp_URL: null, widgets: ['transactions', 'charts', 'calendar', 'stats'], todo: ['Process batch claims'] },
    { empid: 6, username: 'uw2', password: 'pass123', persona: 'Underwriter', theme: 0, isLoggedIn: false, first_name: 'Sarah', last_name: 'Winters', created_at: new Date('2025-04-01'), pfp_URL: null, widgets: ['docstats'], todo: [] },
];

const admins: Admin[] = [
    { adid: 1 },
];

const contentforms: ContentForm[] = [
    { id: 1, name: 'Q1 Risk Assessment Report', url: '/uploads/sample-report.pdf', owner: 'junderwriter', persona: ['Underwriter'], date_modified: new Date('2025-06-01'), expiration_date: new Date('2026-06-01'), content_type: 'Reference', status: 'Approved', empid: 2, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 1, warning: null },
    { id: 2, name: 'Commercial Lines Policy Template', url: '/uploads/policy-template.pdf', owner: 'junderwriter', persona: ['Underwriter'], date_modified: new Date('2025-05-15'), expiration_date: new Date('2025-12-31'), content_type: 'Workflow', status: 'In Progress', empid: 2, is_favorite: true, deleted_at: null, is_deleted: false, checkout_username: 'junderwriter', checkout_date: new Date('2025-07-01'), review_date: null, folder_id: 1, warning: null },
    { id: 3, name: 'Claims Analysis Dashboard', url: '/uploads/claims-dashboard.pdf', owner: 'mbusiness', persona: ['Business Analyst'], date_modified: new Date('2025-06-20'), expiration_date: new Date('2026-01-15'), content_type: 'Reference', status: 'Internal Review', empid: 3, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 2, warning: null },
    { id: 4, name: 'Customer Retention Strategy', url: '/uploads/retention-strategy.pdf', owner: 'mbusiness', persona: ['Business Analyst'], date_modified: new Date('2025-05-01'), expiration_date: new Date('2025-11-30'), content_type: 'Reference', status: 'Approved', empid: 3, is_favorite: true, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 2, warning: null },
    { id: 5, name: 'Actuarial Loss Model 2025', url: '/uploads/loss-model.pdf', owner: 'kactuary', persona: ['Actuarial Analyst'], date_modified: new Date('2025-06-10'), expiration_date: new Date('2026-03-01'), content_type: 'Reference', status: 'In Progress', empid: 4, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 3, warning: null },
    { id: 6, name: 'Premium Pricing Worksheet', url: '/uploads/pricing-worksheet.pdf', owner: 'kactuary', persona: ['Actuarial Analyst'], date_modified: new Date('2025-04-20'), expiration_date: new Date('2025-08-15'), content_type: 'Workflow', status: 'Client Review', empid: 4, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: 'kactuary', checkout_date: new Date('2025-07-10'), review_date: null, folder_id: 3, warning: null },
    { id: 7, name: 'EXL Batch Processing Guide', url: '/uploads/batch-guide.pdf', owner: 'lexl', persona: ['EXL Operations'], date_modified: new Date('2025-05-20'), expiration_date: new Date('2026-05-20'), content_type: 'Reference', status: 'Approved', empid: 5, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 4, warning: null },
    { id: 8, name: 'Claims Reconciliation Workflow', url: '/uploads/reconciliation.pdf', owner: 'lexl', persona: ['EXL Operations'], date_modified: new Date('2025-06-05'), expiration_date: new Date('2025-09-01'), content_type: 'Workflow', status: 'In Progress', empid: 5, is_favorite: true, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 4, warning: null },
    { id: 9, name: 'Underwriting Guidelines 2025', url: '/uploads/guidelines.pdf', owner: 'admin', persona: ['Underwriter', 'Business Analyst', 'Actuarial Analyst', 'EXL Operations'], date_modified: new Date('2025-01-01'), expiration_date: new Date('2026-01-01'), content_type: 'Reference', status: 'Approved', empid: 1, is_favorite: true, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: null, warning: null },
    { id: 10, name: 'Employee Onboarding Checklist', url: '/uploads/onboarding.pdf', owner: 'admin', persona: ['Admin'], date_modified: new Date('2025-03-10'), expiration_date: new Date('2026-03-10'), content_type: 'Reference', status: 'Approved', empid: 1, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 5, warning: null },
    { id: 11, name: 'Renewal Notice Template', url: '/uploads/renewal-template.pdf', owner: 'junderwriter', persona: ['Underwriter'], date_modified: new Date('2025-04-15'), expiration_date: new Date('2025-07-30'), content_type: 'Workflow', status: 'Expired', empid: 2, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 1, warning: true },
    { id: 12, name: 'Quarterly Financial Summary', url: '/uploads/financial-summary.pdf', owner: 'mbusiness', persona: ['Business Analyst'], date_modified: new Date('2025-02-28'), expiration_date: new Date('2025-05-30'), content_type: 'Reference', status: 'Archived', empid: 3, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 2, warning: null },
    { id: 13, name: 'Risk Appetite Framework', url: '/uploads/risk-framework.pdf', owner: 'kactuary', persona: ['Actuarial Analyst', 'Underwriter'], date_modified: new Date('2025-06-15'), expiration_date: new Date('2026-06-15'), content_type: 'Reference', status: 'Approved', empid: 4, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 3, warning: null },
    { id: 14, name: 'Legacy System Migration Plan', url: '/uploads/migration-plan.pdf', owner: 'admin', persona: ['Admin', 'EXL Operations'], date_modified: new Date('2025-05-10'), expiration_date: new Date('2025-06-01'), content_type: 'Workflow', status: 'Expired', empid: 1, is_favorite: false, deleted_at: null, is_deleted: false, checkout_username: null, checkout_date: null, review_date: null, folder_id: 5, warning: true },
    { id: 15, name: 'Old Draft Document', url: '/uploads/old-draft.pdf', owner: 'junderwriter', persona: ['Underwriter'], date_modified: new Date('2025-03-01'), expiration_date: new Date('2025-04-01'), content_type: 'Reference', status: 'Expired', empid: 2, is_favorite: false, deleted_at: new Date('2025-04-15'), is_deleted: true, checkout_username: null, checkout_date: null, review_date: null, folder_id: null, warning: null },
    { id: 16, name: 'Training Materials Draft', url: '/uploads/training-draft.pdf', owner: 'admin', persona: ['Admin'], date_modified: new Date('2025-02-01'), expiration_date: new Date('2025-03-01'), content_type: 'Reference', status: 'In Progress', empid: 1, is_favorite: false, deleted_at: new Date('2025-03-15'), is_deleted: true, checkout_username: null, checkout_date: null, review_date: null, folder_id: null, warning: null },
];

const folders: Folder[] = [
    { id: 1, name: 'Underwriting', owner_empid: 2, persona: ['Underwriter'], created_at: new Date('2025-01-20'), updated_at: new Date('2025-06-01'), url: null, allowed_users: [], deleted_at: null, is_deleted: false, parent_folder_id: null },
    { id: 2, name: 'Business Analysis', owner_empid: 3, persona: ['Business Analyst'], created_at: new Date('2025-02-15'), updated_at: new Date('2025-06-20'), url: null, allowed_users: [], deleted_at: null, is_deleted: false, parent_folder_id: null },
    { id: 3, name: 'Actuarial', owner_empid: 4, persona: ['Actuarial Analyst'], created_at: new Date('2025-03-05'), updated_at: new Date('2025-06-10'), url: null, allowed_users: [], deleted_at: null, is_deleted: false, parent_folder_id: null },
    { id: 4, name: 'EXL Operations', owner_empid: 5, persona: ['EXL Operations'], created_at: new Date('2025-03-20'), updated_at: new Date('2025-06-05'), url: null, allowed_users: [], deleted_at: null, is_deleted: false, parent_folder_id: null },
    { id: 5, name: 'Admin Documents', owner_empid: 1, persona: ['Admin'], created_at: new Date('2025-01-10'), updated_at: new Date('2025-05-10'), url: null, allowed_users: [], deleted_at: null, is_deleted: false, parent_folder_id: null },
];

const joinedFavorites: JoinedFavorite[] = [
    { empid: 2, id: 2 },
    { empid: 3, id: 4 },
    { empid: 5, id: 8 },
    { empid: 1, id: 9 },
    { empid: 2, id: 9 },
];

const notifications: Notification[] = [
    { notid: 1, title: 'Welcome', message: 'Welcome to the Hanover Insurance Portal!', send_date: new Date('2025-07-01'), importance: 1, sender: 1 },
    { notid: 2, title: 'Document Updated', message: 'Underwriting Guidelines 2025 has been updated.', send_date: new Date('2025-07-05'), importance: 1, sender: 1 },
    { notid: 3, title: 'Document Expiring Soon', message: 'Renewal Notice Template is going to expire at 7/30/2025 (less than 48 hours)', send_date: new Date('2025-07-28'), importance: 1, sender: 1 },
    { notid: 4, title: 'Policy Review Required', message: 'Commercial Lines Policy Template needs your review.', send_date: new Date('2025-07-10'), importance: 2, sender: 1 },
    { notid: 5, title: 'System Maintenance', message: 'The portal will undergo maintenance this weekend.', send_date: new Date('2025-07-15'), importance: 1, sender: 1 },
];

const joinedNotices: JoinedNotice[] = [
    { empid: 1, notid: 1, read: true },
    { empid: 2, notid: 1, read: true },
    { empid: 3, notid: 1, read: true },
    { empid: 1, notid: 2, read: true },
    { empid: 2, notid: 2, read: false },
    { empid: 1, notid: 3, read: false },
    { empid: 2, notid: 3, read: false },
    { empid: 1, notid: 4, read: true },
    { empid: 2, notid: 4, read: false },
    { empid: 1, notid: 5, read: false },
    { empid: 2, notid: 5, read: false },
    { empid: 3, notid: 5, read: false },
];

const metatags: Metatag[] = [
    { metid: 1, tag_name: 'policy' },
    { metid: 2, tag_name: 'claims' },
    { metid: 3, tag_name: 'pricing' },
    { metid: 4, tag_name: 'compliance' },
];

const jointagscontents: Jointagscontent[] = [
    { id: 1, metid: 1 },
    { id: 2, metid: 1 },
    { id: 6, metid: 3 },
    { id: 3, metid: 2 },
];

const changes: Change[] = [
    { chad: 1, id: 1, empid: 2, change: 'Added Document', date: new Date('2025-06-01') },
    { chad: 2, id: 9, empid: 1, change: 'Added Document', date: new Date('2025-01-01') },
    { chad: 3, id: 3, empid: 3, change: 'Added Document', date: new Date('2025-06-20') },
];

export const db = {
    employee: {
        findUnique(args: { where: { empid?: number; username?: string; auth0Id?: string } }): Employee | undefined {
            if (args.where.empid !== undefined) return employees.find(e => e.empid === args.where.empid);
            if (args.where.username !== undefined) return employees.find(e => e.username === args.where.username);
            return undefined;
        },
        findMany(args?: { where?: any; select?: any; take?: number }): Employee[] {
            let result = [...employees];
            if (args?.where) {
                if (args.where.username) {
                    const u = args.where.username;
                    if (typeof u === 'string') result = result.filter(e => e.username === u);
                    else if (u.contains) result = result.filter(e => e.username.toLowerCase().includes(u.contains.toLowerCase()));
                }
                if (args.where.persona) {
                    const p = args.where.persona;
                    if (typeof p === 'string') result = result.filter(e => e.persona === p);
                    else if (p.contains) result = result.filter(e => e.persona?.toLowerCase().includes(p.contains.toLowerCase()));
                    else if (p.in) result = result.filter(e => e.persona && p.in.includes(e.persona));
                }
                if (args.where.OR) {
                    result = result.filter(e => {
                        return args.where.OR.some((condition: any) => {
                            if (condition.first_name?.contains) {
                                return e.first_name?.toLowerCase().includes(condition.first_name.contains.toLowerCase());
                            }
                            if (condition.last_name?.contains) {
                                return e.last_name?.toLowerCase().includes(condition.last_name.contains.toLowerCase());
                            }
                            return false;
                        });
                    });
                }
            }
            if (args?.take) result = result.slice(0, args.take);
            return result;
        },
        create(args: { data: any }): Employee {
            const emp: Employee = {
                empid: nextEmpid++,
                username: args.data.username,
                password: args.data.password || '',
                persona: args.data.persona || null,
                theme: args.data.theme ?? 0,
                isLoggedIn: args.data.isLoggedIn ?? false,
                first_name: args.data.first_name || null,
                last_name: args.data.last_name || null,
                created_at: args.data.created_at || new Date(),
                pfp_URL: args.data.pfp_URL || null,
                widgets: args.data.widgets || [],
                todo: args.data.todo || [],
            };
            employees.push(emp);
            if (args.data.admin) {
                admins.push({ adid: emp.empid });
            }
            return emp;
        },
        update(args: { where: { empid?: number; username?: string }; data: any }): Employee {
            const emp = args.where.empid !== undefined
                ? employees.find(e => e.empid === args.where.empid)
                : employees.find(e => e.username === args.where.username);
            if (!emp) throw new Error('Employee not found');
            Object.assign(emp, args.data);
            return emp;
        },
        delete(args: { where: { username: string } }): Employee {
            const idx = employees.findIndex(e => e.username === args.where.username);
            if (idx === -1) throw new Error('Employee not found');
            const [removed] = employees.splice(idx, 1);
            const adminIdx = admins.findIndex(a => a.adid === removed.empid);
            if (adminIdx !== -1) admins.splice(adminIdx, 1);
            return removed;
        },
        count(): number {
            return employees.length;
        },
    },

    admin: {
        findMany(args?: { where?: any; select?: any }): Admin[] {
            let result = [...admins];
            if (args?.where?.adid !== undefined) {
                result = result.filter(a => a.adid === args.where.adid);
            }
            return result;
        },
        create(args: { data: { adid: number } }): Admin {
            const existing = admins.find(a => a.adid === args.data.adid);
            if (!existing) admins.push({ adid: args.data.adid });
            return { adid: args.data.adid };
        },
        deleteMany(args: { where: { adid: number } }): { count: number } {
            const idx = admins.findIndex(a => a.adid === args.where.adid);
            if (idx !== -1) { admins.splice(idx, 1); return { count: 1 }; }
            return { count: 0 };
        },
    },

    contentform: {
        findUnique(args: { where: { id?: number; name?: string } }): ContentForm | undefined {
            if (args.where.id !== undefined) return contentforms.find(c => c.id === args.where.id);
            if (args.where.name !== undefined) return contentforms.find(c => c.name === args.where.name);
            return undefined;
        },
        findFirst(args: { where: any }): ContentForm | undefined {
            return contentforms.find(c => matchContentWhere(c, args.where));
        },
        findMany(args?: { where?: any; select?: any; include?: any; orderBy?: any; take?: number }): any[] {
            let result = [...contentforms];
            if (args?.where) {
                result = result.filter(c => matchContentWhere(c, args.where));
            }
            if (args?.orderBy?.expiration_date === 'asc') {
                result.sort((a, b) => a.expiration_date.getTime() - b.expiration_date.getTime());
            }
            if (args?.take) result = result.slice(0, args.take);
            if (args?.include?.folder) {
                return result.map(c => ({
                    ...c,
                    folder: c.folder_id ? folders.find(f => f.id === c.folder_id) : null,
                }));
            }
            return result;
        },
        create(args: { data: any; include?: any }): ContentForm {
            const doc: ContentForm = {
                id: nextDocId++,
                name: args.data.name,
                url: args.data.url,
                owner: args.data.owner || null,
                persona: args.data.persona || [],
                date_modified: args.data.date_modified instanceof Date ? args.data.date_modified : new Date(args.data.date_modified),
                expiration_date: args.data.expiration_date instanceof Date ? args.data.expiration_date : new Date(args.data.expiration_date),
                content_type: args.data.content_type,
                status: args.data.status,
                empid: args.data.empid ?? null,
                is_favorite: args.data.is_favorite ?? false,
                deleted_at: args.data.deleted_at || null,
                is_deleted: args.data.is_deleted ?? false,
                checkout_username: args.data.checkout_username || null,
                checkout_date: args.data.checkout_date || null,
                review_date: args.data.review_date || null,
                folder_id: args.data.folder_id ?? null,
                warning: args.data.warning ?? null,
            };
            contentforms.push(doc);
            if (args.include?.folder) {
                return { ...doc, folder: doc.folder_id ? folders.find(f => f.id === doc.folder_id) : null } as any;
            }
            return doc;
        },
        update(args: { where: { id?: number; name?: string }; data: any }): ContentForm {
            const doc = contentforms.find(c => {
                if (args.where.id !== undefined) return c.id === args.where.id;
                if (args.where.name !== undefined) return c.name === args.where.name;
                return false;
            });
            if (!doc) throw new Error('ContentForm not found');
            for (const [key, value] of Object.entries(args.data)) {
                if (key === 'employee' || key === 'folder') continue;
                (doc as any)[key] = value;
            }
            return doc;
        },
        delete(args: { where: { id: number } }): ContentForm {
            const idx = contentforms.findIndex(c => c.id === args.where.id);
            if (idx === -1) throw new Error('ContentForm not found');
            const [removed] = contentforms.splice(idx, 1);
            return removed;
        },
        count(args?: { where?: any }): number {
            if (!args?.where) return contentforms.length;
            return contentforms.filter(c => matchContentWhere(c, args.where)).length;
        },
    },

    folders: {
        findUnique(args: { where: { id: number } }): Folder | undefined {
            return folders.find(f => f.id === args.where.id);
        },
        findMany(args?: { where?: any; include?: any; orderBy?: any }): any[] {
            let result = [...folders];
            if (args?.where) {
                if (args.where.owner_empid !== undefined) result = result.filter(f => f.owner_empid === args.where.owner_empid);
                if (args.where.is_deleted !== undefined) result = result.filter(f => f.is_deleted === args.where.is_deleted);
                if (args.where.parent_folder_id !== undefined) {
                    if (args.where.parent_folder_id === null) result = result.filter(f => f.parent_folder_id === null);
                    else result = result.filter(f => f.parent_folder_id === args.where.parent_folder_id);
                }
            }
            if (args?.include?.employee || args?.include?.contentform) {
                result = result.map(f => ({
                    ...f,
                    employee: { username: employees.find(e => e.empid === f.owner_empid)?.username || 'unknown' },
                    contentform: contentforms.filter(c => c.folder_id === f.id),
                }));
            }
            return result;
        },
        create(args: { data: any }): Folder {
            const folder: Folder = {
                id: nextFolderId++,
                name: args.data.name,
                owner_empid: args.data.owner_empid,
                persona: args.data.persona || [],
                created_at: new Date(),
                updated_at: new Date(),
                url: args.data.url || null,
                allowed_users: args.data.allowed_users || [],
                deleted_at: null,
                is_deleted: false,
                parent_folder_id: args.data.parent_folder_id ?? null,
            };
            folders.push(folder);
            return folder;
        },
        update(args: { where: { id: number }; data: any }): Folder {
            const folder = folders.find(f => f.id === args.where.id);
            if (!folder) throw new Error('Folder not found');
            for (const [key, value] of Object.entries(args.data)) {
                if (key === 'employee' || key === 'contentform') continue;
                (folder as any)[key] = value;
            }
            folder.updated_at = new Date();
            return folder;
        },
        delete(args: { where: { id: number } }): Folder {
            const idx = folders.findIndex(f => f.id === args.where.id);
            if (idx === -1) throw new Error('Folder not found');
            const [removed] = folders.splice(idx, 1);
            return removed;
        },
    },

    joinedfavorites: {
        findUnique(args: { where: { empid_id: { empid: number; id: number } } }): JoinedFavorite | undefined {
            return joinedFavorites.find(jf => jf.empid === args.where.empid_id.empid && jf.id === args.where.empid_id.id);
        },
        create(args: { data: JoinedFavorite }): JoinedFavorite {
            const existing = joinedFavorites.find(jf => jf.empid === args.data.empid && jf.id === args.data.id);
            if (!existing) joinedFavorites.push({ ...args.data });
            return args.data;
        },
        deleteMany(args: { where: { empid: number; id: number } }): { count: number } {
            const before = joinedFavorites.length;
            const filtered = joinedFavorites.filter(jf => !(jf.empid === args.where.empid && jf.id === args.where.id));
            const removed = before - filtered.length;
            joinedFavorites.length = 0;
            joinedFavorites.push(...filtered);
            return { count: removed };
        },
        findMany(args?: { where?: { empid?: number; id?: number } }): JoinedFavorite[] {
            let result = [...joinedFavorites];
            if (args?.where?.empid !== undefined) result = result.filter(jf => jf.empid === args.where!.empid);
            if (args?.where?.id !== undefined) result = result.filter(jf => jf.id === args.where!.id);
            return result;
        },
    },

    notifications: {
        create(args: { data: any }): Notification {
            const notif: Notification = {
                notid: nextNotid++,
                title: args.data.title,
                message: args.data.message,
                send_date: args.data.send_date instanceof Date ? args.data.send_date : new Date(args.data.send_date),
                importance: args.data.importance ?? null,
                sender: args.data.sender ?? null,
            };
            notifications.push(notif);
            return notif;
        },
    },

    joinednotice: {
        createMany(args: { data: Array<{ empid: number; notid: number; read: boolean }> }): { count: number } {
            for (const item of args.data) {
                const exists = joinedNotices.find(jn => jn.empid === item.empid && jn.notid === item.notid);
                if (!exists) joinedNotices.push({ ...item });
            }
            return { count: args.data.length };
        },
        findMany(args?: { where?: any; include?: any; orderBy?: any }): any[] {
            let result = [...joinedNotices];
            if (args?.where?.empid !== undefined) {
                result = result.filter(jn => jn.empid === args.where.empid);
            }
            if (args?.include?.notifications) {
                return result.map(jn => ({
                    ...jn,
                    notifications: notifications.find(n => n.notid === jn.notid),
                })).filter(jn => jn.notifications);
            }
            return result;
        },
        findUnique(args: { where: { empid_notid: { empid: number; notid: number } } }): JoinedNotice | undefined {
            return joinedNotices.find(jn => jn.empid === args.where.empid_notid.empid && jn.notid === args.where.empid_notid.notid);
        },
        update(args: { where: { empid_notid: { empid: number; notid: number } }; data: any }): JoinedNotice {
            const jn = joinedNotices.find(j => j.empid === args.where.empid_notid.empid && j.notid === args.where.empid_notid.notid);
            if (!jn) throw new Error('JoinedNotice not found');
            if (args.data.read !== undefined) jn.read = args.data.read;
            return jn;
        },
        delete(args: { where: { empid_notid: { empid: number; notid: number } } }): void {
            const idx = joinedNotices.findIndex(j => j.empid === args.where.empid_notid.empid && j.notid === args.where.empid_notid.notid);
            if (idx !== -1) joinedNotices.splice(idx, 1);
        },
    },

    metatags: {
        findMany(): Metatag[] { return [...metatags]; },
    },

    jointagscontent: {
        findMany(args?: { where?: any }): Jointagscontent[] {
            if (!args?.where) return [...jointagscontents];
            let result = [...jointagscontents];
            if (args.where.id !== undefined) result = result.filter(j => j.id === args.where.id);
            if (args.where.metid !== undefined) result = result.filter(j => j.metid === args.where.metid);
            return result;
        },
        deleteMany(args: { where: any }): { count: number } {
            const before = jointagscontents.length;
            const filtered = jointagscontents.filter(j => {
                if (args.where.id !== undefined && j.id !== args.where.id) return true;
                if (args.where.metid !== undefined && j.metid !== args.where.metid) return true;
                return false;
            });
            const removed = before - filtered.length;
            jointagscontents.length = 0;
            jointagscontents.push(...filtered);
            return { count: removed };
        },
        createMany(args: { data: Array<{ id: number; metid: number }> }): { count: number } {
            for (const item of args.data) {
                const exists = jointagscontents.find(j => j.id === item.id && j.metid === item.metid);
                if (!exists) jointagscontents.push({ ...item });
            }
            return { count: args.data.length };
        },
    },

    changes: {
        create(args: { data: any }): Change {
            const change: Change = {
                chad: nextChad++,
                id: args.data.id ?? null,
                empid: args.data.empid ?? null,
                change: args.data.change ?? null,
                date: args.data.date ?? null,
            };
            changes.push(change);
            return change;
        },
        findMany(args?: { where?: any; orderBy?: any; take?: number }): Change[] {
            let result = [...changes];
            if (args?.where?.id !== undefined) result = result.filter(c => c.id === args.where.id);
            if (args?.take) result = result.slice(-args.take);
            return result;
        },
    },
};

function matchContentWhere(doc: ContentForm, where: any): boolean {
    if (where.is_deleted !== undefined && doc.is_deleted !== where.is_deleted) return false;

    if (where.name) {
        if (typeof where.name === 'string') {
            if (doc.name !== where.name) return false;
        } else if (where.name.contains) {
            if (!doc.name.toLowerCase().includes(where.name.contains.toLowerCase())) return false;
        } else if (where.name.equals) {
            if (where.name.mode === 'insensitive') {
                if (doc.name.toLowerCase() !== where.name.equals.toLowerCase()) return false;
            } else {
                if (doc.name !== where.name.equals) return false;
            }
        }
    }

    if (where.owner) {
        if (typeof where.owner === 'string') {
            if (doc.owner !== where.owner) return false;
        } else if (where.owner.contains) {
            if (!doc.owner?.toLowerCase().includes(where.owner.contains.toLowerCase())) return false;
        }
    }

    if (where.persona) {
        if (typeof where.persona === 'string') {
            if (!doc.persona.includes(where.persona)) return false;
        } else if (where.persona.has) {
            if (!doc.persona.includes(where.persona.has)) return false;
        } else if (where.persona.hasSome) {
            if (!where.persona.hasSome.some((p: string) => doc.persona.includes(p))) return false;
        } else if (where.persona.has) {
            if (!doc.persona.includes(where.persona.has)) return false;
        }
    }

    if (where.status) {
        if (typeof where.status === 'string') {
            if (doc.status !== where.status) return false;
        } else if (where.status.in) {
            if (!where.status.in.includes(doc.status)) return false;
        } else if (where.status.notIn) {
            if (where.status.notIn.includes(doc.status)) return false;
        } else if (where.status.not) {
            if (doc.status === where.status.not) return false;
        }
    }

    if (where.id !== undefined) {
        if (typeof where.id === 'object' && where.id.in) {
            if (!where.id.in.includes(doc.id)) return false;
        } else if (doc.id !== where.id) {
            return false;
        }
    }

    if (where.checkout_username) {
        if (where.checkout_username.not !== undefined) {
            if (where.checkout_username.not === null && doc.checkout_username !== null) return false;
            if (where.checkout_username.not !== null && doc.checkout_username === where.checkout_username.not) return false;
        }
    }

    if (where.OR) {
        const match = where.OR.some((condition: any) => {
            if (condition.warning !== undefined) {
                if (condition.warning === false) return doc.warning === false || doc.warning === null;
                if (condition.warning === null) return doc.warning === null;
                return doc.warning === condition.warning;
            }
            return false;
        });
        if (!match) return false;
    }

    if (where.expiration_date) {
        if (where.expiration_date.lte) {
            if (doc.expiration_date > new Date(where.expiration_date.lte)) return false;
        }
        if (where.expiration_date.gte) {
            if (doc.expiration_date < new Date(where.expiration_date.gte)) return false;
        }
    }

    if (where.folder_id !== undefined) {
        if (where.folder_id === null) {
            if (doc.folder_id !== null) return false;
        } else if (doc.folder_id !== where.folder_id) return false;
    }

    return true;
}
