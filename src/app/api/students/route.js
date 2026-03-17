import { NextResponse } from 'next/server';
import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb+srv://pyash7452_db_user:8UThphU1gNHUE3tB@student.dnp0iwe.mongodb.net/student-records?retryWrites=true&w=majority';

// Same schema as upload
const StudentSchema = new mongoose.Schema({
  name: String,
  enrollment: String,
  sem1_spi: Number,
  sem2_spi: Number,
  sem3_spi: Number,
  sem4_spi: Number,
  sem5_spi: Number
});

const Student = mongoose.models.Student || mongoose.model('Student', StudentSchema);

async function connectDB() {
  if (mongoose.connections[0].readyState) return;
  await mongoose.connect(MONGODB_URI);
  console.log('✅ MongoDB connected');
}

export async function GET() {
  try {
    await connectDB();
    const students = await Student.find({});
    console.log(`📋 Found ${students.length} students`);
    
    if (students.length > 0) {
      console.log('✅ First student data:', {
        name: students[0].name,
        sem1: students[0].sem1_spi,
        sem2: students[0].sem2_spi,
        sem3: students[0].sem3_spi,
        sem4: students[0].sem4_spi,
        sem5: students[0].sem5_spi
      });
    }
    
    return NextResponse.json(students);
  } catch (error) {
    console.error('❌ Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}