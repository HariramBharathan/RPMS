const Project = require("../models/Project");
const ExcelJS = require("exceljs");
const PDFDocument = require("pdfkit");

const formatDueDate = (value) => {
  if (!value) return "Not set";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toISOString().slice(0, 10);
};

exports.exportExcel = async (req, res) => {
  const { status } = req.query;

  const projects = await Project.find(
    status ? { status } : {}
  ).populate("student faculty");

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Projects");

  ws.columns = [
    { header: "Student", key: "student" },
    { header: "Faculty", key: "faculty" },
    { header: "Title", key: "title" },
    { header: "Due Date", key: "dueDate" },
    { header: "Status", key: "status" }
  ];

  projects.forEach(p => {
    ws.addRow({
      student: p.student?.name,
      faculty: p.faculty?.name,
      title: p.title,
      dueDate: formatDueDate(p.dueDate),
      status: p.status
    });
  });

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", "attachment; filename=projects.xlsx");

  await wb.xlsx.write(res);
  res.end();
};

exports.exportPDF = async (req, res) => {
  const projects = await Project.find().populate("student faculty");

  const doc = new PDFDocument();
  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=projects.pdf");

  doc.pipe(res);
  doc.fontSize(18).text("Project Report\n\n");

  projects.forEach(p => {
    doc
      .fontSize(12)
      .text(`Student: ${p.student?.name}`)
      .text(`Faculty: ${p.faculty?.name}`)
      .text(`Title: ${p.title}`)
      .text(`Due Date: ${formatDueDate(p.dueDate)}`)
      .text(`Status: ${p.status}\n`);
  });

  doc.end();
};

exports.getAllReports = async (req, res) => {
  const projects = await Project.find().populate("student faculty");
  res.json(projects);
};
