const express = require('express');
const router = express.Router();
const { requireRole } = require('../middleware/authMiddleware');
const attendanceService = require('../services/attendanceService');
const studentService = require('../services/studentService');
const qrService = require('../services/qrService');

// Student Dashboard
router.get('/student/dashboard', requireRole('student'), (req, res) => {
    const studentId = req.session.student_id;
    const student = studentService.getStudentById(studentId);
    const history = attendanceService.getStudentAttendanceHistory(studentId);

    const totalDays = history.length;
    const presentDays = history.filter(h => h.status === 'Present').length;
    const attendancePercentage = totalDays > 0 ? Math.round((presentDays / totalDays) * 100) : 100;

    res.render('student_portal/dashboard', {
        student,
        history,
        stats: {
            totalDays,
            presentDays,
            percentage: attendancePercentage
        },
        active_page: 'dashboard',
        page_title: 'Student Portal'
    });
});

// Student Mobile QR Scanner Page
router.get('/student/scan-qr', requireRole('student'), (req, res) => {
    res.render('student_portal/scan_qr', {
        active_page: 'scan-qr',
        page_title: 'Scan QR Code Attendance'
    });
});

// Student Scan QR API handler
router.post('/student/api/scan-qr', requireRole('student'), (req, res) => {
    const { token, subject_code } = req.body;
    const rollNumber = req.session.roll_number;

    const tokenVerification = qrService.verifyQRToken(token);
    if (!tokenVerification.valid) {
        return res.status(400).json({ success: false, message: tokenVerification.message });
    }

    try {
        const result = attendanceService.markAttendanceByRollNumber(rollNumber, subject_code || 'GEN', 'QR Mobile Scan', 'Student Self');
        return res.json({ success: true, message: result.message });
    } catch (err) {
        return res.status(400).json({ success: false, message: err.message });
    }
});

// Student View Attendance Reports Page (Teacher Updates View)
router.get('/student/reports', requireRole('student'), (req, res) => {
    const studentId = req.session.student_id;
    const student = studentService.getStudentById(studentId);
    const history = attendanceService.getStudentAttendanceHistory(studentId);

    const totalDays = history.length;
    const presentDays = history.filter(h => h.status === 'Present').length;
    const absentDays = history.filter(h => h.status === 'Absent').length;
    const lateDays = history.filter(h => h.status === 'Late').length;

    res.render('student_portal/reports', {
        student,
        history,
        stats: {
            totalDays,
            presentDays,
            absentDays,
            lateDays
        },
        active_page: 'reports',
        page_title: 'My Attendance Reports'
    });
});

module.exports = router;
