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


function adjustWidth(input) {
  const tempSpan = document.createElement("span");
  tempSpan.style.visibility = "hidden";
  tempSpan.style.position = "absolute";
  tempSpan.style.whiteSpace = "nowrap";
  tempSpan.style.font = window.getComputedStyle(input).font;
  tempSpan.textContent = input.value || input.placeholder;
  
  document.body.appendChild(tempSpan);
  input.style.width = tempSpan.offsetWidth + 10 + "px"; // Add some padding
  document.body.removeChild(tempSpan);
}


window.onload = async function () {
  const tableBody = document.querySelector('.class-info-table tbody');

  try {
      const response = await fetch('/getsubjects'); // Fetch subjects for the logged-in user
      const subjects = await response.json();

      if (subjects.length === 0) {
          tableBody.innerHTML = '<tr><td colspan="5">No subjects found</td></tr>';
          return;
      }

      subjects.forEach((subject, index) => {
          const row = document.createElement('tr');
          row.innerHTML = `
              <td>${index + 1}</td>
              <td><input type="text" value="${subject.subject_code}" class="subject-code" data-id="${subject.id}" disabled></td>
              <td><input type="text" value="${subject.subject_name}" class="subject-name" disabled></td>
              <td><input type="text" value="${subject.section}" class="subject-section" disabled></td>
              <td>
                  <div class="actions-container">
                      <button class="edit-btn" onclick="editSubject(this)">Edit</button>
                      <button class="save-btn" onclick="saveSubject(this)" style="display:none;">Save</button>
                      <button class="delete-btn" onclick="deleteSubject(${subject.id})">Delete</button>
                  </div>
              </td>
          `;
          tableBody.appendChild(row);
      });

      // Ensure subject code and section inputs are always center-aligned
      document.querySelectorAll(".subject-code, .subject-section").forEach(input => {
          input.style.textAlign = "center";
      });

  } catch (error) {
      console.error('Error fetching subjects:', error);
      tableBody.innerHTML = '<tr><td colspan="5">Error loading subjects</td></tr>';
  }
};

function editSubject(button) {
  const row = button.closest("tr");
  const codeInput = row.querySelector(".subject-code");
  const sectionInput = row.querySelector(".subject-section");
  const subjectNameField = row.querySelector(".subject-name");

  codeInput.disabled = false;
  sectionInput.disabled = false;

  button.style.display = "none"; // Hide Edit button
  row.querySelector(".save-btn").style.display = "inline-block"; // Show Save button

  // Add event listener to update subject name when code changes
  codeInput.addEventListener("input", async function () {
      const newCode = codeInput.value.trim();

      if (newCode) {
          try {
              const response = await fetch(`/checksubject/${newCode}`);
              const result = await response.json();

              if (result.exists) {
                  subjectNameField.value = result.subject_name; // Auto-update subject name
              } else {
                  subjectNameField.value = "Invalid Code"; // Show invalid if code doesn't exist
              }
          } catch (error) {
              console.error("Error checking subject:", error);
          }
      }
  });
}

async function saveSubject(button) {
  const row = button.closest("tr");
  const id = row.querySelector(".subject-code").dataset.id;
  const newCode = row.querySelector(".subject-code").value.trim();
  let newSection = row.querySelector(".subject-section").value.trim().toUpperCase();
  
  // Update the input field visually
  row.querySelector(".subject-section").value = newSection; 

  const subjectNameField = row.querySelector(".subject-name");

  if (!newCode || !newSection) {
      alert("Subject Code and Section cannot be empty.");
      return;
  }

  // Ensure section is only A, B, or C
  if (!["A", "B", "C"].includes(newSection)) {
      alert("Invalid Section! Only A, B, or C are allowed.");
      return;
  }

  // Ensure the subject code is valid before updating
  try {
      const checkResponse = await fetch(`/checksubject/${newCode}`);
      const result = await checkResponse.json();

      if (result.exists) {
          subjectNameField.value = result.subject_name; // Auto-fill Subject Name
      } else {
          alert("Invalid Subject Code. Please enter a valid one.");
          return;
      }
  } catch (error) {
      console.error("Error checking subject:", error);
      alert("An error occurred while verifying the subject code.");
      return;
  }

  // Update the subject in the database
  try {
      const updateResponse = await fetch(`/updatesubject/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
              subject_code: newCode,
              subject_name: subjectNameField.value, // Save updated subject name
              section: newSection, // Ensure only valid sections are saved
          }),
      });

      if (updateResponse.ok) {
          alert("Subject updated successfully.");
          row.querySelector(".subject-code").disabled = true;
          row.querySelector(".subject-section").disabled = true;

          button.style.display = "none"; // Hide Save button
          row.querySelector(".edit-btn").style.display = "inline-block"; // Show Edit button
      } else {
          alert("Failed to update subject.");
      }
  } catch (error) {
      console.error("Error updating subject:", error);
      alert("An error occurred while updating.");
  }
}


// Delete subject
async function deleteSubject(subjectId) {
  if (!confirm("Are you sure you want to delete this subject?")) return;

  const response = await fetch(`/deletesubject/${subjectId}`, { method: 'DELETE' });

  if (response.ok) {
      alert("Subject deleted successfully.");
      location.reload();
  } else {
      alert("Failed to delete subject.");
  }
}
