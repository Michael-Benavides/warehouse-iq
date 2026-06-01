require('dotenv').config();
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const methodOverride = require('method-override');
const expressLayouts = require('express-ejs-layouts');

const pool = require('./config/database');
const { attachUser, requireAuth, requireAdmin } = require('./middleware/auth');
const { auditLogger } = require('./middleware/logger');

const app = express();
const PORT = process.env.PORT || 3000;

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://cdnjs.cloudflare.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://cdnjs.cloudflare.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'https://cdnjs.cloudflare.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", 'https://api.groq.com'],
      },
    },
  })
);
app.use(morgan('dev'));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(cookieParser(process.env.SESSION_SECRET));
app.use(methodOverride('_method'));

const sessionStore = new pgSession({
  pool,
  tableName: 'session',
  createTableIfMissing: true,
});

app.use(
  session({
    store: sessionStore,
    secret: process.env.SESSION_SECRET || 'warehouse-iq-dev',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 8 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
    },
  })
);

app.use(attachUser);

app.use(async (req, res, next) => {
  try {
    const configModel = require('./models/configModel');
    const map = await configModel.map();
    res.locals.systemName = map.system_name || process.env.SYSTEM_NAME || 'WarehouseIQ';
  } catch {
    res.locals.systemName = process.env.SYSTEM_NAME || 'WarehouseIQ';
  }
  res.locals.user = req.user;
  res.locals.currentPath = req.path;
  res.locals.systemUrl = (process.env.SYSTEM_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
  res.locals.qs = (obj) => {
    const p = new URLSearchParams();
    Object.entries(obj || {}).forEach(([k, v]) => {
      if (v != null && v !== '') p.set(k, String(v));
    });
    return p.toString();
  };
  res.locals.alertCount = 0;
  if (req.user) {
    try {
      const alertModel = require('./models/alertModel');
      res.locals.alertCount = await alertModel.countPendientes();
    } catch {
      /* sin BD aún */
    }
  }
  next();
});

app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');
app.use(expressLayouts);
app.set('layout', 'layouts/main');
app.set('layout extractScripts', true);

app.use(express.static(path.join(__dirname, 'public')));

app.use(auditLogger);

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const productRoutes = require('./routes/productRoutes');
const movementRoutes = require('./routes/movementRoutes');
const supplierRoutes = require('./routes/supplierRoutes');
const clientRoutes = require('./routes/clientRoutes');
const locationRoutes = require('./routes/locationRoutes');
const reportRoutes = require('./routes/reportRoutes');
const userRoutes = require('./routes/userRoutes');
const profileRoutes = require('./routes/profileRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const loyaltyRoutes = require('./routes/loyaltyRoutes');
const auditRoutes = require('./routes/auditRoutes');

app.use('/auth', authRoutes);

app.get('/', (req, res) => {
  if (req.user) return res.redirect('/dashboard');
  res.redirect('/auth/login');
});

app.use('/dashboard', requireAuth, dashboardRoutes);
app.use('/products', requireAuth, productRoutes);
app.use('/movements', requireAuth, movementRoutes);
app.use('/suppliers', requireAuth, supplierRoutes);
app.use('/clients', requireAuth, clientRoutes);
app.use('/locations', requireAuth, locationRoutes);
app.use('/reports', requireAuth, reportRoutes);
app.use('/profile', requireAuth, profileRoutes);
app.use('/users', requireAuth, requireAdmin, userRoutes);
app.use('/settings', requireAuth, requireAdmin, (req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
}, settingsRoutes);
app.use('/chatbot', requireAuth, chatbotRoutes);
app.use('/loyalty', requireAuth, loyaltyRoutes);
app.use('/audit', requireAuth, requireAdmin, auditRoutes);

app.use((req, res) => {
  res.status(404).render('errors/404', { layout: false, title: 'No encontrado' });
});

app.use((err, req, res, next) => {
  console.error(err);
  const message =
    process.env.NODE_ENV === 'production'
      ? 'Ha ocurrido un problema inesperado.'
      : err.message;
  if (req.user) {
    return res.status(500).render('errors/500-app', { title: 'Error', message });
  }
  res.status(500).render('errors/500', { layout: false, title: 'Error', message });
});

app.listen(PORT, () => {
  console.log(`WarehouseIQ en http://localhost:${PORT}`);
});

module.exports = app;
