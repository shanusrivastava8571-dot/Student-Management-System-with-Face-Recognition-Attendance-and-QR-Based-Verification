const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/authMiddleware');
const attendanceService = require('../services/attendanceService');
const studentService = require('../services/studentService');
const deptSubService = require('../services/departmentSubjectService');
const { spawn } = require('child_process');

// Teacher Dashboard
router.get('/teacher/dashboard', requireRole('teacher'), (req, res) => {
    const teacherName = req.session.teacher_name || 'Faculty Member';
    const totalStudents = studentService.getStudentCount();
    const todayAttendanceCount = attendanceService.getTodayAttendanceCount();

    res.render('teacher_portal/dashboard', {
        active_page: 'dashboard',
        page_title: 'Teacher Portal Dashboard',
        teacherName,
        stats: {
            students: totalStudents,
            todayAttendance: todayAttendanceCount
        }
    });
});

// Teacher Attendance Marking Page
router.get('/teacher/attendance', requireRole('teacher'), (req, res) => {
    const filterDate = req.query.date || attendanceService.getTodayDateString();
    const attendanceLogs = attendanceService.getAllAttendance(filterDate);
    const students = studentService.getAllStudents();
    const subjects = deptSubService.getAllSubjects();

    res.render('teacher_portal/attendance', {
        attendanceLogs,
        students,
        subjects,
        filterDate,
        active_page: 'attendance',
        page_title: 'Mark Class Attendance'
    });
});

// Teacher Post Attendance Mark
router.post('/teacher/attendance/mark', requireRole('teacher'), (req, res) => {
    const { student_id, subject_code, status, remarks } = req.body;
    const teacherName = req.session.teacher_name || 'Teacher';

    try {
        const result = attendanceService.markAttendance(student_id, subject_code, status || 'Present', 'Manual', `Teacher (${teacherName})`, remarks);
        if (result.alreadyMarked) {
            req.flash('warning', result.message);
        } else {
            req.flash('success', result.message);
        }
    } catch (err) {
        req.flash('warning', err.message);
    }
    res.redirect('/teacher/attendance');
});

// Teacher Trigger AI Face Recognition Camera
router.post('/teacher/attendance/trigger-face-rec', requireRole('teacher'), (req, res) => {
    const pyProcess = spawn('python', ['recognize_faces.py']);

    pyProcess.stdout.on('data', (data) => {
        console.log(`[Teacher Face Rec] Output: ${data}`);
    });

    pyProcess.stderr.on('data', (data) => {
        console.error(`[Teacher Face Rec] Error: ${data}`);
    });

    req.flash('success', 'AI Face Recognition camera launched! Scan face in front of camera.');
    res.redirect('/teacher/attendance');
});

// Teacher Reports & Log Editor Page
router.get('/teacher/reports', requireRole('teacher'), (req, res) => {
    const filterDate = req.query.date || attendanceService.getTodayDateString();
    const attendanceLogs = attendanceService.getAllAttendance(filterDate);

    res.render('teacher_portal/reports', {
        attendanceLogs,
        filterDate,
        active_page: 'reports',
        page_title: 'Student Reports & Management'
    });
});

// Teacher Update Student Report Record
router.post('/teacher/reports/update', requireRole('teacher'), (req, res) => {
    const { attendance_id, status, remarks } = req.body;

    try {
        attendanceService.updateAttendanceRecord(attendance_id, status, remarks);
        req.flash('success', 'Student attendance report updated successfully!');
    } catch (err) {
        req.flash('warning', 'Error updating attendance report.');
    }
    res.redirect('/teacher/reports');
});

module.exports = router;
