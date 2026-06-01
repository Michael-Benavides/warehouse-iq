const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { body } = require('express-validator');
const ctrl = require('../controllers/userController');

const router = express.Router();

const uploadDir = path.join(__dirname, '..', 'public', 'uploads', 'avatars');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `u${req.user.id}-${Date.now()}${ext}`);
  },
});
const upload = multer({ storage, limits: { fileSize: 2 * 1024 * 1024 } });

router.get('/', ctrl.profileGet);
router.post(
  '/password',
  body('current_password').notEmpty(),
  body('password').isLength({ min: 8 }),
  body('password2').custom((v, { req }) => v === req.body.password),
  ctrl.profilePasswordPost
);
router.post('/avatar', upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.redirect('/profile');
  const rel = `/uploads/avatars/${req.file.filename}`;
  await require('../models/userModel').updateUser(req.user.id, { avatar: rel });
  res.redirect('/profile');
});

module.exports = router;
