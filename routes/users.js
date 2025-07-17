const express = require('express');
const USER = require('../models/user');

const router = express.Router();

router.get('/', async (req, res) => {
    try {
        const allUsers = await USER.find();
        res.json(allUsers);

    } catch (err) {
        res.status(500).send('Internal Server Error');
        console.log(err);
    }
});

router.put('/roles', async (req, res) => {
  try {
    const { email, role } = req.body;

    if (!email || !role) {
      return res.status(400).json({ error: 'Email and role are required' });
    }

    const validRoles = ['Read', 'Write', 'Delete', 'Admin'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Invalid role' });
    }

    const updatedUser = await USER.findOneAndUpdate(
      { email },
      { role },
      { new: true }
    );

    console.log('Updated User:', updatedUser);

    if (!updatedUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'Role updated', user: updatedUser });
  } catch (err) {
    console.error(err);
    res.status(500).send('Internal Server Error');
  }
});

router.delete('/:email', async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email);

    const deleted = await USER.findOneAndDelete({ email });

    if (!deleted) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ message: 'User deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).send('Internal Server Error');
  }
});

module.exports = router;