const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/authMiddleware');
const studentService = require('../services/studentService');

// GET /students - List all students
router.get('/students', requireAuth, (req, res) => {
    const students = studentService.getAllStudents();
    res.render('student/students', {
        students,
        student_count: students.length,
        active_page: 'students',
        page_title: 'Students'
    });
});

// GET /register - Register student form
router.get('/register', requireAuth, (req, res) => {
    res.render('student/register', {
        active_page: 'students',
        page_title: 'Register Student'
    });
});

// POST /register - Handle student registration
router.post('/register', requireAuth, (req, res) => {
    const { name, university_roll_number, branch, year, section, email, phone } = req.body;

    if (!/^\d{10}$/.test(phone)) {
        req.flash('warning', 'Phone number must contain exactly 10 digits.');
        return res.redirect('/register');
    }

    if (studentService.checkRollNumberExists(university_roll_number)) {
        req.flash('warning', 'University Roll Number already exists!');
        return res.redirect('/register');
    }

    studentService.insertStudent({ name, university_roll_number, branch, year, section, email, phone });
    req.flash('success', 'Student registered successfully!');
    res.redirect('/students');
});

// POST /update-student - Handle student update
router.post('/update-student', requireAuth, (req, res) => {
    const { student_id, name, university_roll_number, branch, year, section, email, phone } = req.body;

    if (!/^\d{10}$/.test(phone)) {
        req.flash('warning', 'Phone number must contain exactly 10 digits.');
        return res.redirect('/students');
    }

    if (studentService.checkRollNumberExists(university_roll_number, student_id)) {
        req.flash('warning', 'University Roll Number already exists!');
        return res.redirect('/students');
    }

    studentService.updateStudent(student_id, { name, university_roll_number, branch, year, section, email, phone });
    req.flash('success', 'Student updated successfully!');
    res.redirect('/students');
});

// POST /delete-student - Handle student deletion
router.post('/delete-student', requireAuth, (req, res) => {
    const { student_id } = req.body;
    studentService.deleteStudent(student_id);
    req.flash('success', 'Student deleted successfully!');
    res.redirect('/students');
});

module.exports = router;
