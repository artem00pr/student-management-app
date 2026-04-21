const express = require('express');
const router = express.Router();
const pool = require('../db');

function calculateFinalGrade(e) {
    const a1 = parseFloat(e.assignment1) || 0;
    const a2 = parseFloat(e.assignment2) || 0;
    const mid = parseFloat(e.midterm_exam) || 0;
    const fin = parseFloat(e.final_exam) || 0;
    const proj = parseFloat(e.final_project) || 0;

    return (a1 * 0.15 + a2 * 0.15 + mid * 0.30 + fin * 0.30 + proj * 0.10).toFixed(2);
}

router.get('/', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT e.*, s.name as student_name, c.course_name
            FROM enrollment e
                     JOIN student s ON e.student_id = s.id
                     JOIN course c ON e.course_id = c.id
        `);

        res.json(result.rows);

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM enrollment WHERE id = $1',
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Enrollment not found' });
        }

        const row = result.rows[0];
        res.json({ ...row, final_grade: calculateFinalGrade(row) });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.post('/', async (req, res) => {
    const { student_id, course_id } = req.body;

    if (!student_id || !course_id) {
        return res.status(400).json({ error: 'student_id and course_id are required' });
    }

    try {
        const result = await pool.query(
            'INSERT INTO enrollment (student_id, course_id) VALUES ($1, $2) RETURNING *',
            [student_id, course_id]
        );

        res.status(201).json(result.rows[0]);

    } catch (err) {
        if (err.code === '23503') {
            return res.status(400).json({ error: 'Invalid student_id or course_id' });
        }

        res.status(500).json({ error: err.message });
    }
});

router.put('/:id/grades', async (req, res) => {
    const { assignment1, assignment2, midterm_exam, final_exam, final_project } = req.body;

    const grades = [assignment1, assignment2, midterm_exam, final_exam, final_project];

    for (const g of grades) {
        if (g !== undefined && (g < 0 || g > 100)) {
            return res.status(400).json({ error: 'Grades must be between 0 and 100' });
        }
    }

    try {
        const result = await pool.query(`
            UPDATE enrollment
            SET assignment1=$1, assignment2=$2, midterm_exam=$3, final_exam=$4, final_project=$5
            WHERE id=$6 RETURNING *
        `, [assignment1, assignment2, midterm_exam, final_exam, final_project, req.params.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Enrollment not found' });
        }

        const row = result.rows[0];
        res.json({ ...row, final_grade: calculateFinalGrade(row) });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const result = await pool.query(
            'DELETE FROM enrollment WHERE id=$1 RETURNING *',
            [req.params.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Enrollment not found' });
        }

        res.json({ message: 'Enrollment deleted successfully' });

    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;