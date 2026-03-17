import { NextResponse } from 'next/server';
import mongoose from 'mongoose';

const MONGODB_URI = 'mongodb+srv://pyash7452_db_user:8UThphU1gNHUE3tB@student.dnp0iwe.mongodb.net/student-records?retryWrites=true&w=majority';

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
}

export async function GET(request, { params }) {
  try {
    await connectDB();
    const { id } = await params;
    
    const student = await Student.findById(id);
    return NextResponse.json(student);
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}