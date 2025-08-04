const express = require('express');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const authMiddleware = require('../middleware/authMiddleware');
const path = require('path');
const fs = require('fs');
const User = require('../model/User');

const router = express.Router();

// ✅ Set up multer to store uploaded PDFs in 'uploads/' directory
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '..', 'uploads');
    if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, file.originalname);
  }
});
const upload = multer({ storage });

// ✅ Upload a book
router.post('/upload', authMiddleware, upload.single('file'), async (req, res) => {
  const file = req.file;
  if (!file) return res.status(400).json({ message: 'No file uploaded' });

  try {
    const filePath = path.join(__dirname, '..', 'uploads', file.originalname);
    const data = await pdfParse(fs.readFileSync(filePath));
    const title = file.originalname.replace('.pdf', '');
    const pages = data.numpages || 0;
    const content = data.text;

    req.user.books.push({
      title,
      pages,
      content,
      fileName: file.originalname
    });

    await req.user.save();
    res.status(200).json({ message: 'Book uploaded successfully' });
  } catch (error) {
    console.error('PDF parse error:', error);
    res.status(500).json({ message: 'Error parsing PDF' });
  }
});

// ✅ Get all uploaded books
router.get('/books', authMiddleware, async (req, res) => {
  res.json(req.user.books);
});

// ✅ Play book audio (as raw text)
router.get('/books/:id/audio', authMiddleware, async (req, res) => {
  const book = req.user.books.id(req.params.id);
  if (!book) return res.status(404).json({ message: 'Book not found' });

  res.setHeader('Content-Type', 'text/plain');
  res.send(book.content);
});

// ✅ Delete a book
router.delete('/books/:id', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    const bookIndex = user.books.findIndex(b => b._id.toString() === req.params.id);
    if (bookIndex === -1) return res.status(404).json({ message: 'Book not found' });

    const [removedBook] = user.books.splice(bookIndex, 1);
    await user.save();

    // Delete file from disk
    const filePath = path.join(__dirname, '..', 'uploads', removedBook.fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    res.json({ message: 'Book deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ message: 'Error deleting book' });
  }
});

module.exports = router;
