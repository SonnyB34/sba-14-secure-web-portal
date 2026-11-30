import express from 'express';
import mongoose from 'mongoose';
import Bookmark from '../models/Bookmark.js';
import { authMiddleware } from '../utils/auth.js';

const router = express.Router();

// The guard stands in front of EVERY route in this file
router.use(authMiddleware);

// Helper: find a bookmark and check it belongs to the logged-in user
const getOwnedBookmark = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid bookmark id.' });
    return null;
  }

  const bookmark = await Bookmark.findById(req.params.id);
  if (!bookmark) {
    res.status(404).json({ message: 'Bookmark not found.' });
    return null;
  }

  // AUTHORIZATION: is the name sticker YOUR id?
  if (bookmark.user.toString() !== req.user._id) {
    res
      .status(403)
      .json({ message: 'You can only access your own bookmarks.' });
    return null;
  }

  return bookmark;
};

// POST /api/bookmarks  (create)
router.post('/', async (req, res) => {
  try {
    const { title, url, description } = req.body;
    const bookmark = await Bookmark.create({
      title,
      url,
      description,
      user: req.user._id,
    });
    res.status(201).json(bookmark);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// GET /api/bookmarks  (get all MINE)
router.get('/', async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id });
    res.json(bookmarks);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// GET /api/bookmarks/:id  (get one)
router.get('/:id', async (req, res) => {
  try {
    const bookmark = await getOwnedBookmark(req, res);
    if (!bookmark) return;
    res.json(bookmark);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// PUT /api/bookmarks/:id  (update)
router.put('/:id', async (req, res) => {
  try {
    const bookmark = await getOwnedBookmark(req, res);
    if (!bookmark) return;

    const { title, url, description } = req.body;
    if (title !== undefined) bookmark.title = title;
    if (url !== undefined) bookmark.url = url;
    if (description !== undefined) bookmark.description = description;

    await bookmark.save();
    res.json(bookmark);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// DELETE /api/bookmarks/:id
router.delete('/:id', async (req, res) => {
  try {
    const bookmark = await getOwnedBookmark(req, res);
    if (!bookmark) return;

    await bookmark.deleteOne();
    res.json({ message: 'Bookmark deleted.' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
