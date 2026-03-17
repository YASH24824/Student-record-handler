"use client";
import { useState, useEffect } from 'react';

export default function Home() {
  const [file, setFile] = useState(null);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sortField, setSortField] = useState('name');
  const [sortDirection, setSortDirection] = useState('asc');
  const [filterText, setFilterText] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'card'
  const [expandedStudent, setExpandedStudent] = useState(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const response = await fetch('/api/students');
      const data = await response.json();
      if (response.ok) {
        setStudents(data);
      } else {
        setError('Failed to fetch students');
      }
    } catch (err) {
      setError('Network error while fetching students');
    }
  };

  const fetchStudentDetails = async (id) => {
    try {
      const response = await fetch(`/api/students/${id}`);
      const data = await response.json();
      if (response.ok) {
        setSelectedStudent(data);
        setExpandedStudent(expandedStudent === id ? null : id);
      }
    } catch (err) {
      console.error('Error fetching details:', err);
    }
  };

  const getTrend = (current, previous) => {
    if (!previous) return null;
    if (current > previous) return 'up';
    if (current < previous) return 'down';
    return 'stable';
  };

  const getSPIColor = (spi) => {
    if (spi >= 8.5) return 'text-green-700 bg-green-100 border-green-300';
    if (spi >= 7.5) return 'text-blue-700 bg-blue-100 border-blue-300';
    if (spi >= 6.5) return 'text-yellow-700 bg-yellow-100 border-yellow-300';
    return 'text-red-700 bg-red-100 border-red-300';
  };

  const getSPIBadge = (spi) => {
    if (spi >= 8.5) return 'bg-green-600 text-white';
    if (spi >= 7.5) return 'bg-blue-600 text-white';
    if (spi >= 6.5) return 'bg-yellow-600 text-white';
    return 'bg-red-600 text-white';
  };

  const getTrendIcon = (trend) => {
    switch(trend) {
      case 'up': return <span className="text-green-600 font-bold text-lg">▲</span>;
      case 'down': return <span className="text-red-600 font-bold text-lg">▼</span>;
      case 'stable': return <span className="text-yellow-600 font-bold">◆</span>;
      default: return null;
    }
  };

  const calculateClassAverage = (semester) => {
    const validSpis = students.filter(s => s[`sem${semester}_spi`]).map(s => s[`sem${semester}_spi`]);
    if (validSpis.length === 0) return 0;
    const avg = validSpis.reduce((a, b) => a + b, 0) / validSpis.length;
    return avg.toFixed(2);
  };

  const calculateStudentAverage = (student) => {
    const spis = [1,2,3,4,5].map(sem => student[`sem${sem}_spi`]).filter(spi => spi);
    if (spis.length === 0) return 0;
    const avg = spis.reduce((a, b) => a + b, 0) / spis.length;
    return avg.toFixed(2);
  };

  const getPerformanceTrend = (student) => {
    const trends = [];
    for (let i = 2; i <= 5; i++) {
      const current = student[`sem${i}_spi`];
      const previous = student[`sem${i-1}_spi`];
      if (current && previous) {
        trends.push(current > previous ? '↑' : current < previous ? '↓' : '→');
      }
    }
    return trends.join(' ');
  };

  const getGrade = (spi) => {
    if (spi >= 9.0) return 'A+';
    if (spi >= 8.0) return 'A';
    if (spi >= 7.0) return 'B+';
    if (spi >= 6.0) return 'B';
    if (spi >= 5.0) return 'C';
    return 'D';
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a file');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✅ Success! ${data.inserted} students uploaded`);
        setFile(null);
        document.getElementById('fileInput').value = '';
        fetchStudents();
      } else {
        setError(data.error || 'Upload failed');
      }
    } catch (err) {
      setError('Network error during upload');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedStudents = [...students].sort((a, b) => {
    let aVal = a[sortField];
    let bVal = b[sortField];
    
    if (sortField === 'average') {
      aVal = parseFloat(calculateStudentAverage(a));
      bVal = parseFloat(calculateStudentAverage(b));
    } else if (sortField.includes('sem')) {
      aVal = a[sortField] || 0;
      bVal = b[sortField] || 0;
    } else {
      aVal = String(a[sortField] || '').toLowerCase();
      bVal = String(b[sortField] || '').toLowerCase();
    }

    if (sortDirection === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  const filteredStudents = sortedStudents.filter(student =>
    student.name?.toLowerCase().includes(filterText.toLowerCase()) ||
    student.enrollment?.includes(filterText)
  );

  const analytics = {
    totalStudents: students.length,
    averageSPI: (students.reduce((acc, s) => acc + parseFloat(calculateStudentAverage(s)), 0) / students.length || 0).toFixed(2),
    topPerformer: students.length > 0 ? students.reduce((best, current) => {
      const bestAvg = parseFloat(calculateStudentAverage(best));
      const currentAvg = parseFloat(calculateStudentAverage(current));
      return currentAvg > bestAvg ? current : best;
    }, students[0]) : null,
    semesterAverages: [1,2,3,4,5].map(sem => ({
      semester: sem,
      average: calculateClassAverage(sem)
    })),
    spiDistribution: {
      excellent: students.filter(s => [1,2,3,4,5].some(sem => s[`sem${sem}_spi`] >= 8.5)).length,
      good: students.filter(s => [1,2,3,4,5].some(sem => s[`sem${sem}_spi`] >= 7.5 && s[`sem${sem}_spi`] < 8.5)).length,
      average: students.filter(s => [1,2,3,4,5].some(sem => s[`sem${sem}_spi`] >= 6.5 && s[`sem${sem}_spi`] < 7.5)).length,
      needsImprovement: students.filter(s => [1,2,3,4,5].some(sem => s[`sem${sem}_spi`] < 6.5)).length
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <div className="bg-[#281C59]">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold flex items-center">
                <span className="text-4xl mr-3">📊</span> 
                Student Performance Analytics
              </h1>
              <p className="text-blue-200 mt-1">Track semester-wise SPI with visual indicators</p>
            </div>
            <div className="bg-blue-800 rounded-lg px-4 py-2">
              <span className="text-sm opacity-75">Academic Year</span>
              <div className="font-semibold">2024-2025</div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {error && (
          <div className="bg-red-100 border-l-4 border-red-600 text-red-800 px-4 py-3 rounded mb-6 shadow flex items-center">
            <span className="text-2xl mr-3">⚠️</span>
            <div>
              <p className="font-bold">Error</p>
              <p>{error}</p>
            </div>
          </div>
        )}

        {/* Upload Card */}
        <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8 border border-gray-200">
          <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-800 flex items-center">
              Upload Student Data
            </h2>
          </div>
          <div className="p-6">
            <form onSubmit={handleUpload} className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center md:space-x-4">
                <div className="flex-1">
                  <input
                    id="fileInput"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={(e) => setFile(e.target.files[0])}
                    className="block w-full text-sm text-gray-700
                      file:mr-4 file:py-2.5 file:px-6
                      file:rounded-lg file:border-0
                      file:text-sm file:font-semibold
                      file:bg-blue-600 file:text-white
                      hover:file:bg-blue-700
                      file:cursor-pointer cursor-pointer
                      file:transition-colors
                      border-2 border-dashed border-gray-300 rounded-lg p-2
                      focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="mt-3 md:mt-0 bg-blue-600 text-white px-8 py-2.5 rounded-lg hover:bg-blue-700 
                    disabled:bg-blue-300 transition-all flex items-center justify-center space-x-2 shadow-sm
                    font-medium"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <span>📤</span>
                      <span>Upload CSV/Excel</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                <span className="font-semibold">Required format:</span> name, enrollment, sem1_spi, sem2_spi, sem3_spi, sem4_spi, sem5_spi
              </p>
            </form>
          </div>
        </div>

        {students.length > 0 && (
          <>
            {/* Analytics Dashboard */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-blue-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider">Total Students</p>
                    <p className="text-4xl font-bold text-gray-800 mt-2">{analytics.totalStudents}</p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full">
                    <span className="text-3xl">👥</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-green-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider">Class Average</p>
                    <p className="text-4xl font-bold text-gray-800 mt-2">{analytics.averageSPI}</p>
                  </div>
                  <div className="bg-green-100 p-3 rounded-full">
                    <span className="text-3xl">📈</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-purple-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider">Top Performer</p>
                    <p className="text-xl font-bold text-gray-800 mt-1">{analytics.topPerformer?.name || 'N/A'}</p>
                    <p className="text-sm text-gray-500">Avg: {calculateStudentAverage(analytics.topPerformer)}</p>
                  </div>
                  <div className="bg-purple-100 p-3 rounded-full">
                    <span className="text-3xl">🏆</span>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6 border-l-4 border-yellow-600">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 uppercase tracking-wider">Improving Students</p>
                    <p className="text-4xl font-bold text-gray-800 mt-2">
                      {students.filter(s => {
                        let improving = 0;
                        for (let i = 2; i <= 5; i++) {
                          if (s[`sem${i}_spi`] > s[`sem${i-1}_spi`]) improving++;
                        }
                        return improving >= 3;
                      }).length}
                    </p>
                  </div>
                  <div className="bg-yellow-100 p-3 rounded-full">
                    <span className="text-3xl">📊</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Semester Averages */}
            <div className="bg-white rounded-xl shadow-md overflow-hidden mb-8">
              <div className="bg-gray-50 px-6 py-4 border-b border-gray-200">
                <h3 className="font-semibold text-gray-800">📊 Semester-wise Class Averages</h3>
              </div>
              <div className="p-6">
                <div className="grid grid-cols-5 gap-4">
                  {analytics.semesterAverages.map((sem, idx) => (
                    <div key={idx} className="text-center">
                      <div className="text-sm font-medium text-gray-500 mb-1">Semester {sem.semester}</div>
                      <div className={`text-2xl font-bold ${getSPIColor(parseFloat(sem.average)).split(' ')[0]}`}>
                        {sem.average}
                      </div>
                      <div className="mt-2 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div 
                          className={`h-2 rounded-full ${
                            parseFloat(sem.average) >= 8.5 ? 'bg-green-500' :
                            parseFloat(sem.average) >= 7.5 ? 'bg-blue-500' :
                            parseFloat(sem.average) >= 6.5 ? 'bg-yellow-500' : 'bg-red-500'
                          }`}
                          style={{ width: `${(parseFloat(sem.average)/10)*100}%` }}
                        ></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Distribution Cards */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              <div className="bg-green-50 rounded-lg p-4 text-center border border-green-200">
                <div className="text-3xl font-bold text-green-700">{analytics.spiDistribution.excellent}</div>
                <div className="text-sm text-green-600">Excellent (≥8.5)</div>
              </div>
              <div className="bg-blue-50 rounded-lg p-4 text-center border border-blue-200">
                <div className="text-3xl font-bold text-blue-700">{analytics.spiDistribution.good}</div>
                <div className="text-sm text-blue-600">Good (7.5-8.4)</div>
              </div>
              <div className="bg-yellow-50 rounded-lg p-4 text-center border border-yellow-200">
                <div className="text-3xl font-bold text-yellow-700">{analytics.spiDistribution.average}</div>
                <div className="text-sm text-yellow-600">Average (6.5-7.4)</div>
              </div>
              <div className="bg-red-50 rounded-lg p-4 text-center border border-red-200">
                <div className="text-3xl font-bold text-red-700">{analytics.spiDistribution.needsImprovement}</div>
                <div className="text-sm text-red-600">Needs Improvement (&lt;6.5)</div>
              </div>
            </div>

            {/* View Toggle */}
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-800">📋 Student Performance Details</h2>
              <div className="flex space-x-2">
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === 'table' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Table View
                </button>
                <button
                  onClick={() => setViewMode('card')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    viewMode === 'card' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Card View
                </button>
              </div>
            </div>

            {/* Search Bar */}
            <div className="mb-6">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Search by name or enrollment number..."
                  className="w-full px-4 py-3 pl-12 pr-4 text-black border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                />
                <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
                {filterText && (
                  <button
                    onClick={() => setFilterText('')}
                    className="absolute right-4 top-3.5 text-gray-400 hover:text-gray-600"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Table View */}
            {viewMode === 'table' && (
              <div className="bg-white rounded-xl shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-800 text-white">
                      <tr>
                        <th className="px-6 py-4  text-left text-sm font-semibold tracking-wider cursor-pointer hover:bg-gray-700" onClick={() => handleSort('name')}>
                          Name {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                        </th>
                        <th className="px-6 py-4 text-left text-sm font-semibold tracking-wider cursor-pointer hover:bg-gray-700" onClick={() => handleSort('enrollment')}>
                          Enrollment {sortField === 'enrollment' && (sortDirection === 'asc' ? '↑' : '↓')}
                        </th>
                        {[1,2,3,4,5].map(sem => (
                          <th key={sem} className="px-6 py-4 text-center text-sm font-semibold tracking-wider cursor-pointer hover:bg-gray-700" onClick={() => handleSort(`sem${sem}_spi`)}>
                            Sem {sem} {sortField === `sem${sem}_spi` && (sortDirection === 'asc' ? '↑' : '↓')}
                          </th>
                        ))}
                        <th className="px-6 py-4 text-center text-sm font-semibold tracking-wider cursor-pointer hover:bg-gray-700" onClick={() => handleSort('average')}>
                          Avg {sortField === 'average' && (sortDirection === 'asc' ? '↑' : '↓')}
                        </th>
                        <th className="px-6 py-4 text-center text-sm font-semibold tracking-wider">Trend</th>
                        <th className="px-6 py-4 text-center text-sm font-semibold tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {filteredStudents.map((student, idx) => (
                        <>
                          <tr key={student._id} className={`${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50'} hover:bg-blue-50 transition-colors`}>
                            <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-900">{student.name}</td>
                            <td className="px-6 py-4 whitespace-nowrap text-gray-600">{student.enrollment}</td>
                            {[1,2,3,4,5].map(sem => {
                              const spi = student[`sem${sem}_spi`];
                              const prevSpi = sem > 1 ? student[`sem${sem-1}_spi`] : null;
                              const trend = getTrend(spi, prevSpi);
                              return (
                                <td key={sem} className="px-6 py-4 whitespace-nowrap text-center">
                                  {spi ? (
                                    <div className="flex items-center justify-center space-x-1">
                                      <span className={`font-bold ${getSPIColor(spi).split(' ')[0]}`}>
                                        {spi.toFixed(1)}
                                      </span>
                                      {trend && getTrendIcon(trend)}
                                    </div>
                                  ) : '-'}
                                </td>
                              );
                            })}
                            <td className="px-6 py-4 whitespace-nowrap text-center font-bold">
                              <span className={`px-2 py-1 rounded-full text-xs ${getSPIBadge(parseFloat(calculateStudentAverage(student)))}`}>
                                {calculateStudentAverage(student)}
                              </span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <span className="text-lg">{getPerformanceTrend(student)}</span>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-center">
                              <button
                                onClick={() => fetchStudentDetails(student._id)}
                                className="text-blue-600 hover:text-blue-800 font-medium text-sm"
                              >
                                {expandedStudent === student._id ? 'Hide' : 'View'} Details
                              </button>
                            </td>
                          </tr>
                          {expandedStudent === student._id && selectedStudent && (
                            <tr className="bg-gray-50 text-black">
                              <td colSpan="9" className="px-6 py-4">
                                <div className="bg-white rounded-lg p-4 border border-gray-200">
                                  <h4 className="font-bold text-gray-800 mb-3">Detailed Performance - {selectedStudent.name}</h4>
                                  <div className="grid grid-cols-5 gap-4">
                                    {[1,2,3,4,5].map(sem => {
                                      const spi = selectedStudent[`sem${sem}_spi`];
                                      return (
                                        <div key={sem} className={`p-3 rounded-lg border ${getSPIColor(spi).split(' ').slice(1).join(' ')}`}>
                                          <div className="text-sm text-gray-600">Semester {sem}</div>
                                          <div className="text-2xl font-bold">{spi?.toFixed(1)}</div>
                                          <div className="text-xs mt-1">Grade: {getGrade(spi)}</div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Card View */}
            {viewMode === 'card' && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredStudents.map((student) => (
                  <div key={student._id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-shadow border border-gray-200">
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="text-lg font-bold text-white">{student.name}</h3>
                          <p className="text-blue-100 text-sm">Enrollment: {student.enrollment}</p>
                        </div>
                        <div className="bg-white rounded-full px-3 py-1 text-sm font-bold text-blue-600">
                          Avg: {calculateStudentAverage(student)}
                        </div>
                      </div>
                    </div>
                    <div className="p-6">
                      <div className="grid grid-cols-5 gap-2 mb-4">
                        {[1,2,3,4,5].map(sem => {
                          const spi = student[`sem${sem}_spi`];
                          return (
                            <div key={sem} className="text-center">
                              <div className="text-xs text-gray-500">Sem{sem}</div>
                              <div className={`font-bold ${spi ? getSPIColor(spi).split(' ')[0] : ''}`}>
                                {spi?.toFixed(1) || '-'}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                      <div className="flex justify-between items-center pt-3 border-t border-gray-200">
                        <div className="flex space-x-1">
                          {getPerformanceTrend(student).split(' ').map((trend, i) => (
                            <span key={i} className={`text-lg text-black ${
                              trend === '↑' ? 'text-green-600' : 
                              trend === '↓' ? 'text-red-600' : 'text-yellow-600'
                            }`}>{trend}</span>
                          ))}
                        </div>
                        <button
                          onClick={() => fetchStudentDetails(student._id)}
                          className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                        >
                          {expandedStudent === student._id ? 'Hide Details' : 'View Details'}
                        </button>
                      </div>
                      {expandedStudent === student._id && selectedStudent && (
                        <div className="mt-4 pt-4 border-t border-gray-200">
                          <h5 className="font-semibold text-gray-700 mb-3">Semester Breakdown</h5>
                          <div className="space-y-2">
                            {[1,2,3,4,5].map(sem => {
                              const spi = selectedStudent[`sem${sem}_spi`];
                              const prevSpi = sem > 1 ? selectedStudent[`sem${sem-1}_spi`] : null;
                              const trend = getTrend(spi, prevSpi);
                              return (
                                <div key={sem} className="flex justify-between items-center">
                                  <span className="text-sm text-gray-600">Semester {sem}</span>
                                  <div className="flex items-center space-x-2">
                                    <span className={`font-bold ${getSPIColor(spi).split(' ')[0]}`}>
                                      {spi?.toFixed(1)}
                                    </span>
                                    {trend && (
                                      <span className={trend === 'up' ? 'text-green-600' : trend === 'down' ? 'text-red-600' : 'text-yellow-600'}>
                                        {trend === 'up' ? '▲' : trend === 'down' ? '▼' : '◆'}
                                      </span>
                                    )}
                                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100">
                                      Grade: {getGrade(spi)}
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Legend */}
            <div className="mt-8 bg-white rounded-xl shadow-md p-6 border border-gray-200">
              <h4 className="font-semibold text-gray-800 mb-4">📌 Performance Legend</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4  bg-green-500 rounded-full"></span>
                  <span className="text-sm text-black">Excellent (≥8.5)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4 bg-blue-500 rounded-full"></span>
                  <span className="text-sm text-black">Good (7.5-8.4)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4 bg-yellow-500 rounded-full"></span>
                  <span className="text-sm text-black">Average (6.5-7.4)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="w-4 h-4 bg-red-500 rounded-full"></span>
                  <span className="text-sm text-black">Needs Improvement (&lt;6.5)</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-green-600 text-lg">▲</span>
                  <span className="text-sm text-black">Increased</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-red-600 text-lg">▼</span>
                  <span className="text-sm text-black">Decreased</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-yellow-600">◆</span>
                  <span className="text-sm text-black">Stable</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600">A+, A, B+, B, C, D</span>
                  <span className="text-sm text-black">Grade Classification</span>
                </div>
              </div>
            </div>
          </>
        )}

        {students.length === 0 && !loading && (
          <div className="text-center py-16 bg-white rounded-xl shadow-md border border-gray-200">
            <div className="text-7xl mb-4">📊</div>
            <h3 className="text-2xl font-bold text-gray-700 mb-2">No Data Available</h3>
            <p className="text-gray-500 mb-6">Upload a CSV or Excel file to view student performance analytics</p>
            <div className="inline-block bg-gray-100 rounded-lg px-6 py-3 text-left">
              <p className="text-sm font-medium text-gray-700 mb-2">Expected CSV format:</p>
              <code className="text-xs bg-gray-800 text-white p-2 rounded block">
                name,enrollment,sem1_spi,sem2_spi,sem3_spi,sem4_spi,sem5_spi
              </code>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-8 py-4">
        <div className="max-w-7xl mx-auto px-4 text-center text-gray-500 text-sm">
          Student Performance Analytics Dashboard © 2024 | Track academic progress with SPI
        </div>
      </footer>
    </div>
  );
}