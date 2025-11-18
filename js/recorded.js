const sidebar = document.querySelector(".sidebar");
const sidebarToggler = document.querySelector(".sidebar-toggler");
const menuToggler = document.querySelector(".menu-toggler");

let collapsedSidebarHeight = "56px"; 
let fullSidebarHeight = "calc(100vh - 32px)"; 

sidebarToggler.addEventListener("click", () => {
  sidebar.classList.toggle("collapsed");
});

const toggleMenu = (isMenuActive) => {
  sidebar.style.height = isMenuActive ? `${sidebar.scrollHeight}px` : collapsedSidebarHeight;
  menuToggler.querySelector("span").innerText = isMenuActive ? "close" : "menu";
}


menuToggler.addEventListener("click", () => {
  toggleMenu(sidebar.classList.toggle("menu-active"));
});


window.addEventListener("resize", () => {
  if (window.innerWidth >= 1024) {
    sidebar.style.height = fullSidebarHeight;
  } else {
    sidebar.classList.remove("collapsed");
    sidebar.style.height = "auto";
    toggleMenu(sidebar.classList.contains("menu-active"));
  }
});


  window.onload = async function () {
    const classDropdown = document.getElementById('class-options');
    const dateDropdown = document.getElementById('date-options');
    const table = document.querySelector('.class-info-table');
    const tableHeader = table.querySelector('thead tr'); // Target the header row
    const tableBody = table.querySelector('tbody');
    const downloadButton = document.getElementById('download-button');
    let currentClassName = ""; // Track the selected class name

    // Fetch and populate the classes for the search bar
    const fetchClasses = async () => {
        try {
            const response = await fetch('/getsubjects');
            if (!response.ok) throw new Error('Failed to fetch classes');
    
            const classes = await response.json();
            classes.forEach(classItem => {
                const option = document.createElement('option');
                option.value = classItem.subject_name;
                option.textContent = `${classItem.subject_name} (${classItem.section})`;
                classDropdown.appendChild(option);
            });
        } catch (error) {
            console.error('Error fetching classes:', error);
        }
    };
    
    // Fetch and populate date dropdown when a class is selected
    classDropdown.addEventListener('change', async () => {
        dateDropdown.innerHTML = '<option value="">Select Date</option>'; // Reset date dropdown
        currentClassName = classDropdown.value; // Update currentClassName here
    
        if (!classDropdown.value) return;
    
        try {
            console.log("Selected class:", classDropdown.value);
            const response = await fetch(`/getAttendanceDates?className=${encodeURIComponent(classDropdown.value)}`);
            if (!response.ok) throw new Error('Failed to fetch dates');
    
            const dates = await response.json();
            console.log("Fetched Dates from API:", dates);
    
            if (!Array.isArray(dates) || dates.length === 0) {
                console.warn("No dates found for the selected class.");
                return;
            }
    
            // Ensure the latest dates are shown
            dates.sort((a, b) => new Date(b) - new Date(a)); // Sort dates in descending order
    
            dates.forEach(date => {
                const localDate = new Date(date); 
                const formattedDate = localDate.toLocaleDateString('en-CA'); // Converts to 'YYYY-MM-DD'
            
                const option = document.createElement('option');
                option.value = formattedDate;
                option.textContent = formattedDate;
                dateDropdown.appendChild(option);
            });
            
    
        } catch (error) {
            console.error('Error fetching dates:', error);
        }
    });
    
    const attendanceHeader = document.getElementById("attendance-header");

    dateDropdown.addEventListener("change", async () => {
        const selectedDateRaw = document.getElementById('date-options').value; // Ensure correct ID
        const selectedDate = new Date(selectedDateRaw).toLocaleDateString('en-CA'); // YYYY-MM-DD format
        console.log("Raw Date from Dropdown:", selectedDateRaw);
        console.log("Formatted Date Sent to API:", selectedDate);

    
        const selectedClass = classDropdown.value;
        const attendanceHeader = document.getElementById("attendance-header");
    
        if (!selectedDate || !selectedClass) return;
    
        attendanceHeader.textContent = `${selectedDate}`;
    
        console.log("Fetching attendance for:", selectedDate, selectedClass);
    
        try {
            const response = await fetch(`/api/attendance?date=${selectedDate}&class=${selectedClass}`);
            if (!response.ok) throw new Error("Failed to fetch attendance");
    
            const data = await response.json();
            console.log("Fetched Attendance Data:", data);
    
            const tableBody = document.querySelector(".class-info-table tbody");
            tableBody.innerHTML = "";
    
            if (data.length === 0) {
                tableBody.innerHTML = "<tr><td colspan='5'>No attendance records for this date.</td></tr>";
                return;
            }
    
            data.forEach((record, index) => {
                const row = document.createElement("tr");
                row.innerHTML = 
                    `<td>${index + 1}</td>
                     <td>${record.student_number}</td>
                     <td>${record.full_name}</td>
                     <td>${record.section}</td>
                     <td>${record.status}</td>`;
                tableBody.appendChild(row);
            });
        } catch (error) {
            console.error("Error fetching attendance:", error);
        }
    });
    
    // Utility function to format date into day-month-year
    const formatDate = (isoDate) => {
        const date = new Date(isoDate);
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    // Function to delete student and refresh attendance records
const deleteStudent = async (studentNumber) => {
    try {
        const response = await fetch(`/deletestudent/${studentNumber}`, { method: 'DELETE' });

        if (response.ok) {
            // After deleting, refresh the attendance records for the current class
            alert('Student and attendance records deleted successfully');
            await fetchAttendanceRecords(currentClassName); // Refresh the records
        } else {
            const errorMessage = await response.text();
            alert(`Error: ${errorMessage}`);
        }
    } catch (error) {
        console.error('Error deleting student:', error);
        alert('An error occurred while deleting the student.');
    }
};

    // Fetch and display attendance records grouped by dates
    const fetchAttendanceRecords = async (className, date) => {
        const tableBody = document.querySelector('.class-info-table tbody');
        tableBody.innerHTML = ''; // Clear table body
    
        try {
            const response = await fetch(`/api/attendance?className=${className}&date=${date}`);
            if (!response.ok) throw new Error('Failed to fetch attendance records');
    
            const records = await response.json();
            if (records.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="5">No attendance records found</td></tr>';
                return;
            }
    
            let rowIndex = 1;
            records.forEach(record => {
                const row = `
                    <tr>
                        <td>${rowIndex++}</td>
                        <td>${record.student_number}</td>
                        <td>${record.full_name}</td>
                        <td>${record.section}</td>
                        <td>${record.status}</td>
                    </tr>
                `;
                tableBody.insertAdjacentHTML('beforeend', row);
            });
        } catch (error) {
            console.error('Error fetching attendance records:', error);
            tableBody.innerHTML = '<tr><td colspan="5">Error loading attendance records</td></tr>';
        }
    };

    const deleteSubject = async (subjectId) => {
        try {
            const response = await fetch(`/deletesubject/${subjectId}`, { method: 'DELETE' });
    
            if (response.ok) {
                alert('Subject, students, and attendance records deleted successfully');
                await fetchClasses(); // Refresh the class list
            } else {
                const errorMessage = await response.text();
                alert(`Error: ${errorMessage}`);
            }
        } catch (error) {
            console.error('Error deleting subject:', error);
            alert('An error occurred while deleting the subject.');
        }
    };


    downloadButton.addEventListener('click', () => {
        const selectedFormat = document.getElementById("download-options")?.value;
        
        if (!selectedFormat) {
            alert("Please select a file format.");
            return;
        }
    
        console.log("Download button clicked, format:", selectedFormat);
    
        if (selectedFormat === "excel") {
            downloadAsExcel();
        } else if (selectedFormat === "pdf") {
            downloadAsPDF();
        } else {
            alert("Invalid format selected.");
        }
    });
     
    
     
    // Download table data as an Excel file with enhanced design
    const downloadAsExcel = () => {
        if (!currentClassName) {
            alert('Please select a class with data before downloading.');
            return;
        }
    
        const wb = XLSX.utils.book_new(); // Create a new workbook
        const wsData = []; // Worksheet data
        const monthNames = [
            'January', 'February', 'March', 'April', 'May', 'June',
            'July', 'August', 'September', 'October', 'November', 'December'
        ];
    
        // Static headers
        const headers = ["#", "Student Number", "Student Name"];
        const dates = []; // Dynamic attendance dates
    
        // Fetch dynamic date headers
        tableHeader.querySelectorAll('th').forEach((th, index) => {
            const text = th.textContent.trim();
            if (index >= 4) dates.push(text);
        });
    
        headers.push(...dates, "Total Present", "Total Absent", "Total Excuse");
    
        // Title for the Excel sheet
        const now = new Date();
        const year = now.getFullYear();
        const monthName = monthNames[now.getMonth()];
        const title = `Attendance Sheet of ${monthName} ${year}`;
    
        wsData.push([title]);
    
        wsData.push(headers);
    
        let rowIndex = 0; // Start numbering rows from 1
        const studentSet = new Set();
    
        tableBody.querySelectorAll('tr').forEach((row) => {
            const cells = row.querySelectorAll('td');
            if (cells.length < 3) return; // Skip rows with insufficient data
    
            const studentNumber = cells[1]?.textContent.trim() || '';
            const studentName = cells[2]?.textContent.trim() || '';
    
            if (!studentNumber || studentSet.has(studentNumber)) return;
            studentSet.add(studentNumber);
    
            const attendanceData = [];
            let presentCount = 0, absentCount = 0, excuseCount = 0;
    
            // Parse attendance data
            for (let i = 4; i < cells.length; i++) {
                const status = cells[i]?.textContent.trim();
                attendanceData.push(status);
                if (status === 'P') presentCount++;
                if (status === 'A') absentCount++;
                if (status === 'E') excuseCount++;
            }    
            // Add row data
            wsData.push([
                ++rowIndex,
                studentNumber,
                studentName,
                ...attendanceData,
                presentCount,
                absentCount,
                excuseCount
            ]);
        });
    
        // Step 4: Add data to worksheet
        const ws = XLSX.utils.aoa_to_sheet(wsData);
    
        // Merge the title row
        ws['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
    
        // Append the worksheet to the workbook and save
        XLSX.utils.book_append_sheet(wb, ws, 'Attendance Records');
        XLSX.writeFile(wb, `${currentClassName}.xlsx`);
    };
    
       
    const downloadAsPDF = () => {
        if (!currentClassName) {
            alert('Please select a class with data before downloading.');
            return;
        }
    
        const { jsPDF } = window.jspdf; // Import jsPDF
        const doc = new jsPDF();
    
        // Title
        const title = `Attendance Sheet - ${currentClassName}`;
        doc.setFontSize(16);
        doc.text(title, 14, 20);
    
        // Get Table Data
        const tableData = [];
        const headers = ["#", "Student Number", "Student Name"];
        const dates = [];
    
        tableHeader.querySelectorAll('th').forEach((th, index) => {
            const text = th.textContent.trim();
            if (index >= 4) dates.push(text);
        });
    
        headers.push(...dates, "Total Present", "Total Absent", "Total Excuse");
    
        // Add headers to tableData
        tableData.push(headers);
    
        let rowIndex = 0;
        const studentSet = new Set();
    
        tableBody.querySelectorAll('tr').forEach((row) => {
            const cells = row.querySelectorAll('td');
            if (cells.length < 3) return;
    
            const studentNumber = cells[1]?.textContent.trim() || '';
            const studentName = cells[2]?.textContent.trim() || '';
    
            if (!studentNumber || studentSet.has(studentNumber)) return;
            studentSet.add(studentNumber);
    
            const attendanceData = [];
            let presentCount = 0, absentCount = 0, excuseCount = 0;
    
            for (let i = 4; i < cells.length; i++) {
                const status = cells[i]?.textContent.trim();
                attendanceData.push(status);
                if (status === 'P') presentCount++;
                if (status === 'A') absentCount++;
                if (status === 'E') excuseCount++;
            }
    
            tableData.push([
                ++rowIndex,
                studentNumber,
                studentName,
                ...attendanceData,
                presentCount,
                absentCount,
                excuseCount
            ]);
        });
    
        doc.autoTable({
            startY: 30,
            head: [tableData[0]],
            body: tableData.slice(1),
            theme: 'grid',
        });
 
        doc.save(`${currentClassName}.pdf`);
    };
    
    fetchClasses();
  }    