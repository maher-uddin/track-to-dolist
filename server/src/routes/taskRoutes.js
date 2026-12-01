import { Router } from "express";
import mongoose from "mongoose";
import Task from "../models/Task.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status === "active") filter.completed = false;
    if (status === "completed") filter.completed = true;
    if (search?.trim()) filter.title = { $regex: search.trim(), $options: "i" };
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
});

router.post("/", async (req, res, next) => {
  try {
    const { title, description = "", priority = "Medium", dueDate = null } = req.body;
    if (!title?.trim()) return res.status(400).json({ message: "Task title is required." });
    const task = await Task.create({ title: title.trim(), description, priority, dueDate: dueDate || null });
    res.status(201).json(task);
  } catch (error) { next(error); }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const updates = {};
    for (const key of ["title", "description", "completed", "priority", "dueDate"]) {
      if (key in req.body) updates[key] = req.body[key];
    }
    if (typeof updates.title === "string") {
      updates.title = updates.title.trim();
      if (!updates.title) return res.status(400).json({ message: "Task title cannot be empty." });
    }
    if (updates.dueDate === "") updates.dueDate = null;
    const task = await Task.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json(task);
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: "Invalid task ID." });
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found." });
    res.json({ message: "Task deleted." });
  } catch (error) { next(error); }
});

export default router;
