import express from 'express';
import morgan from 'morgan';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

import employeeRoutes from './routes/employees.js';
import contentRoutes from './routes/contentforms.js';
import loginRoutes from './routes/login.js';
import chatRoutes from './routes/chat.js';
import notificationRoutes from './routes/notifications.js';
import searchRouter from './routes/search.js';

const rawDomain = process.env.DOMAIN?.trim();
if (!rawDomain) {
    console.error('DOMAIN is required in .env (e.g. DOMAIN=example.com). Refusing to start.');
    process.exit(1);
}

let domain: string;
try {
    domain = new URL(rawDomain.includes('://') ? rawDomain : `https://${rawDomain}`).origin;
} catch {
    console.error(`Invalid DOMAIN value: ${rawDomain}`);
    process.exit(1);
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const port = process.env.PORT || 3001;

const distPath = path.resolve(__dirname, "../frontend/dist");
const staticPath = path.join(distPath);
const indexHtmlPath = path.join(distPath, "index.html");
const domainScript = `<script>window.__DOMAIN__ = ${JSON.stringify(domain).replace(/</g, '\\u003c')};</script>`;

app.use(cors({
    origin: [
        "http://localhost:5173",
        "http://localhost:5175",
        domain,
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
    credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(express.static(staticPath, { index: false }));
app.use(morgan('dev'));

app.use(searchRouter);
app.use('/', employeeRoutes);
app.use('/', chatRoutes);
app.use('/', notificationRoutes);
app.use('/', loginRoutes);
app.use('/', contentRoutes);

app.use((req, res) => {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    res.type('html').send(
        html.includes('</head>')
            ? html.replace('</head>', `${domainScript}</head>`)
            : `${domainScript}${html}`
    );
});

app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
});

export default app;
