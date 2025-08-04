const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
  title: String,
  pages: Number,
  content: String,
  fileName: String,
  uploadDate: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  books: [bookSchema]
});

module.exports = mongoose.model('User', userSchema);
