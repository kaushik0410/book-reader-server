const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../model/User');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { username, password } = req.body;
  // console.log('username: ', username)
  // console.log('password: ', password)
  
  const userExists = await User.findOne({ username });
  // console.log('userExists: ', userExists)
  if (userExists) return res.status(400).json({ message: 'User already exists' });
  
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = new User({ username, password: hashedPassword });
  await newUser.save();

  res.status(200).json({ message: 'User registered successfully' });
});

// Login
router.post('/login', async (req, res) => {
  const { username, password } = req.body;
  // console.log('username: ', username)
  // console.log('password: ', password)
  
  const user = await User.findOne({ username });
  // console.log('user: ', user)
  if (!user) return res.status(400).json({ message: 'User not found' });
  
  const isMatch = await bcrypt.compare(password, user.password);
  // console.log('isMatch: ', isMatch)
  if (!isMatch) return res.status(401).json({ message: 'Invalid credentials' });

  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, {
    expiresIn: '1d',
  });

  res.json({ token });
});

module.exports = router;
