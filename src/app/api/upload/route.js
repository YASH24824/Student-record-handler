import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import * as XLSX from 'xlsx';
import csv from 'csv-parser';
import { Readable } from 'stream';

const MONGODB_URI = 'mongodb+srv://pyash7452_db_user:8UThphU1gNHUE3tB@student.dnp0iwe.mongodb.net/student-records?retryWrites=true&w=majority';

// Schema with INDIVIDUAL SPI FIELDS (NO semesters array)
const StudentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  enrollment: { type: String, required: true, unique: true },
  sem1_spi: { type: Number, required: true },
  sem2_spi: { type: Number, required: true },
  sem3_spi: { type: Number, required: true },
  sem4_spi: { type: Number, required: true },
  sem5_spi: { type: Number, required: true }
}, { timestamps: true });

const Student = mongoose.models.Student || mongoose.model('Student', StudentSchema);

async function connectDB() {
  if (mongoose.connections[0].readyState) return;
  await mongoose.connect(MONGODB_URI);
  console.log('✅ MongoDB connected');
}

function parseExcel(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_json(sheet);
}

async function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    const results = [];
    const stream = Readable.from(buffer.toString());
    stream
      .pipe(csv())
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results))
      .on('error', reject);
  });
}

export async function POST(request) {
  console.log('📤 Upload API called');
  
  try {
    await connectDB();
    
    const formData = await request.formData();
    const file = formData.get('file');
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileExt = file.name.split('.').pop().toLowerCase();
    
    let records = [];
    if (fileExt === 'xlsx' || fileExt === 'xls') {
      records = parseExcel(buffer);
    } else if (fileExt === 'csv') {
      records = await parseCSV(buffer);
    }

    // Transform CSV data to match schema
    const students = records.map(record => ({
      name: String(record.name || '').trim(),
      enrollment: String(record.enrollment || '').trim(),
      sem1_spi: parseFloat(record.sem1_spi) || 0,
      sem2_spi: parseFloat(record.sem2_spi) || 0,
      sem3_spi: parseFloat(record.sem3_spi) || 0,
      sem4_spi: parseFloat(record.sem4_spi) || 0,
      sem5_spi: parseFloat(record.sem5_spi) || 0
    }));

    console.log('📊 Processing', students.length, 'students');
    console.log('Sample:', students[0]);

    const results = [];
    for (const studentData of students) {
      const existing = await Student.findOne({ enrollment: studentData.enrollment });
      if (existing) {
        const updated = await Student.findByIdAndUpdate(existing._id, studentData, { new: true });
        results.push(updated);
        console.log(`✅ Updated: ${studentData.name}`);
      } else {
        const student = new Student(studentData);
        await student.save();
        results.push(student);
        console.log(`✅ Created: ${studentData.name}`);
      }
    }

    return NextResponse.json({
      message: 'File processed successfully',
      inserted: results.length
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}