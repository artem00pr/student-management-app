const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

beforeAll(async () => {
    await pool.query('DELETE FROM enrollment');
    await pool.query('DELETE FROM student');
    await pool.query('DELETE FROM course');
    await pool.query('ALTER SEQUENCE student_id_seq RESTART WITH 1');
    await pool.query('ALTER SEQUENCE course_id_seq RESTART WITH 1');
    await pool.query('ALTER SEQUENCE enrollment_id_seq RESTART WITH 1');
});

afterAll(async () => {
    await pool.end();
});

// STUDENT TESTS
describe('Student CRUD', () => {
    let studentId;

    test('1. POST /api/students - create student', async () => {
        const res = await request(app).post('/api/students').send({
            name: 'John Doe',
            email: 'john@test.com'
        });
        expect(res.status).toBe(201);
        expect(res.body.name).toBe('John Doe');
        studentId = res.body.id;
    });

    test('2. POST /api/students - missing fields returns 400', async () => {
        const res = await request(app).post('/api/students').send({ name: 'No Email' });
        expect(res.status).toBe(400);
    });

    test('3. POST /api/students - duplicate email returns 400', async () => {
        const res = await request(app).post('/api/students').send({
            name: 'Another',
            email: 'john@test.com'
        });
        expect(res.status).toBe(400);
    });

    test('4. GET /api/students - returns array', async () => {
        const res = await request(app).get('/api/students');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    test('5. GET /api/students/:id - returns student', async () => {
        const res = await request(app).get(`/api/students/${studentId}`);
        expect(res.status).toBe(200);
        expect(res.body.id).toBe(studentId);
    });

    test('6. GET /api/students/9999 - not found returns 404', async () => {
        const res = await request(app).get('/api/students/9999');
        expect(res.status).toBe(404);
    });

    test('7. PUT /api/students/:id - update student', async () => {
        const res = await request(app).put(`/api/students/${studentId}`).send({
            name: 'John Updated',
            email: 'john_updated@test.com'
        });
        expect(res.status).toBe(200);
        expect(res.body.name).toBe('John Updated');
    });

    test('8. DELETE /api/students/:id - delete student', async () => {
        const createRes = await request(app).post('/api/students').send({
            name: 'To Delete',
            email: 'delete@test.com'
        });
        const id = createRes.body.id;
        const res = await request(app).delete(`/api/students/${id}`);
        expect(res.status).toBe(200);
        expect(res.body.message).toMatch(/deleted/i);
    });
});

// COURSE TESTS
describe('Course CRUD', () => {
    let courseId;

    test('9. POST /api/courses - create course', async () => {
        const res = await request(app).post('/api/courses').send({
            course_name: 'Math',
            instructor: 'Dr. Smith',
            credit_hours: 3
        });
        expect(res.status).toBe(201);
        expect(res.body.course_name).toBe('Math');
        courseId = res.body.id;
    });

    test('10. POST /api/courses - invalid credit_hours returns 400', async () => {
        const res = await request(app).post('/api/courses').send({
            course_name: 'Bad Course',
            instructor: 'Someone',
            credit_hours: -1
        });
        expect(res.status).toBe(400);
    });

    test('11. GET /api/courses - returns array', async () => {
        const res = await request(app).get('/api/courses');
        expect(res.status).toBe(200);
        expect(Array.isArray(res.body)).toBe(true);
    });

    test('12. PUT /api/courses/:id - update course', async () => {
        const res = await request(app).put(`/api/courses/${courseId}`).send({
            course_name: 'Advanced Math',
            instructor: 'Dr. Johnson',
            credit_hours: 4
        });
        expect(res.status).toBe(200);
        expect(res.body.course_name).toBe('Advanced Math');
    });
});

// ENROLLMENT TESTS
describe('Enrollment Operations', () => {
    let enrollmentId;
    let studentId;
    let courseId;

    beforeAll(async () => {
        const s = await request(app).post('/api/students').send({
            name: 'Enroll Test',
            email: 'enroll@test.com'
        });
        studentId = s.body.id;

        const c = await request(app).post('/api/courses').send({
            course_name: 'Physics',
            instructor: 'Dr. Lee',
            credit_hours: 3
        });
        courseId = c.body.id;
    });

    test('13. POST /api/enrollments - enroll student', async () => {
        const res = await request(app).post('/api/enrollments').send({
            student_id: studentId,
            course_id: courseId
        });
        expect(res.status).toBe(201);
        enrollmentId = res.body.id;
    });

    test('14. PUT /api/enrollments/:id/grades - update grades', async () => {
        const res = await request(app)
            .put(`/api/enrollments/${enrollmentId}/grades`)
            .send({
                assignment1: 80,
                assignment2: 90,
                midterm_exam: 75,
                final_exam: 85,
                final_project: 70
            });
        expect(res.status).toBe(200);
        expect(res.body.final_grade).toBeDefined();
        // 80*0.15 + 90*0.15 + 75*0.30 + 85*0.30 + 70*0.10 = 80.5
        expect(parseFloat(res.body.final_grade)).toBeCloseTo(80.5, 1);
    });

    test('15. PUT grades - invalid grade (>100) returns 400', async () => {
        const res = await request(app)
            .put(`/api/enrollments/${enrollmentId}/grades`)
            .send({ assignment1: 150 });
        expect(res.status).toBe(400);
    });

    test('16. GET /api/enrollments/:id - has final_grade field', async () => {
        const res = await request(app).get(`/api/enrollments/${enrollmentId}`);
        expect(res.status).toBe(200);
        expect(res.body.final_grade).toBeDefined();
    });

    test('17. DELETE /api/enrollments/:id - delete enrollment', async () => {
        const res = await request(app).delete(`/api/enrollments/${enrollmentId}`);
        expect(res.status).toBe(200);
    });
});