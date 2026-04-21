const express = require('express');
const router = express.Router();
const pool = require('../db');

router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM course ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM course WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', async (req, res) => {
    const { course_name, instructor, credit_hours } = req.body;
    if (!course_name || !instructor || !credit_hours)
        return res.status(400).json({ error: 'All fields are required' });
    if (credit_hours <= 0)
        return res.status(400).json({ error: 'Credit hours must be positive' });
    try {
        const result = await pool.query(
            'INSERT INTO course (course_name, instructor, credit_hours) VALUES ($1, $2, $3) RETURNING *',
            [course_name, instructor, credit_hours]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.put('/:id', async (req, res) => {
    const { course_name, instructor, credit_hours } = req.body;
    if (!course_name || !instructor || !credit_hours)
        return res.status(400).json({ error: 'All fields are required' });
    try {
        const result = await pool.query(
            'UPDATE course SET course_name=$1, instructor=$2, credit_hours=$3 WHERE id=$4 RETURNING *',
            [course_name, instructor, credit_hours, req.params.id]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM course WHERE id=$1 RETURNING *', [req.params.id]);
        if (result.rows.length === 0) return res.status(404).json({ error: 'Course not found' });
        res.json({ message: 'Course deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;