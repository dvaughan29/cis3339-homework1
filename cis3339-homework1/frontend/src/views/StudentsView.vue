<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useStudentsStore } from '../stores/students'
import FeedbackMessage from '../components/FeedbackMessage.vue'

const store = useStudentsStore()

const form = reactive({
  name: '',
  id: '',
  phone: '',
  zip: '',
})

const search = ref('')
const successMessage = ref('')
const errorMessage = ref('')
const loaded = ref(false)

const busy = computed(() => store.loading || store.saving)

const filteredStudents = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return store.students
  }

  return store.students.filter((student) => {
    return (
      student.name.toLowerCase().includes(query) ||
      student.id.toLowerCase().includes(query)
    )
  })
})

function clearMessages() {
  successMessage.value = ''
  errorMessage.value = ''
}

async function loadStudents() {
  clearMessages()
  loaded.value = false

  try {
    await store.fetchStudents()
    loaded.value = true
  } catch (error) {
    errorMessage.value = error.message
  }
}

async function submitStudent() {
  if (busy.value) return

  clearMessages()

  const student = {
    name: form.name.trim(),
    id: form.id.trim(),
    phone: form.phone.trim(),
    zip: form.zip.trim(),
  }

  if (Object.values(student).some((value) => !value)) {
    errorMessage.value = 'Please complete all four student fields.'
    return
  }

  const duplicate = store.students.some(
    (existing) => existing.id === student.id,
  )

  if (duplicate) {
    errorMessage.value = 'A student with this student ID already exists.'
    return
  }

  try {
    const result = await store.addStudent(student)

    successMessage.value = result.message

    Object.assign(form, {
      name: '',
      id: '',
      phone: '',
      zip: '',
    })

    // Show the full list so the newly added student is visible.
    search.value = ''
  } catch (error) {
    errorMessage.value = error.message
  }
}

async function removeStudent(student) {
  if (busy.value) return

  const confirmed = window.confirm(
    `Delete ${student.name} (${student.id})? Their enrollments will also be removed.`,
  )

  if (!confirmed) return

  clearMessages()

  try {
    const result = await store.deleteStudent(student._id)
    successMessage.value = result.message
  } catch (error) {
    errorMessage.value = error.message
  }
}

onMounted(loadStudents)
</script>

<template>
  <section class="panel" aria-labelledby="students-heading">
    <h1 id="students-heading">Student Management</h1>
    <p>Add student records, search by name or ID, and delete students.</p>

    <FeedbackMessage :message="successMessage" type="success" />
    <FeedbackMessage :message="errorMessage" type="error" />

    <p v-if="store.loading" role="status">Loading students...</p>

    <button
      v-if="!loaded && !store.loading"
      type="button"
      :disabled="busy"
      @click="loadStudents"
    >
      Retry loading students
    </button>

    <template v-if="loaded">
      <section class="student-section" aria-labelledby="add-heading">
        <h2 id="add-heading">Add a Student</h2>

        <form @submit.prevent="submitStudent">
          <fieldset :disabled="busy">
            <legend class="sr-only">New student information</legend>

            <div class="form-grid">
              <div class="form-field">
                <label for="student-name">Name</label>
                <input
                  id="student-name"
                  v-model.trim="form.name"
                  type="text"
                  autocomplete="name"
                  required
                />
              </div>

              <div class="form-field">
                <label for="student-id">Student ID</label>
                <input
                  id="student-id"
                  v-model.trim="form.id"
                  type="text"
                  required
                />
              </div>

              <div class="form-field">
                <label for="student-phone">Phone number</label>
                <input
                  id="student-phone"
                  v-model.trim="form.phone"
                  type="tel"
                  autocomplete="tel"
                  required
                />
              </div>

              <div class="form-field">
                <label for="student-zip">ZIP code</label>
                <input
                  id="student-zip"
                  v-model.trim="form.zip"
                  type="text"
                  autocomplete="postal-code"
                  required
                />
              </div>
            </div>

            <button type="submit">
              {{ store.saving ? 'Saving...' : 'Add Student' }}
            </button>
          </fieldset>
        </form>
      </section>

      <section class="student-section" aria-labelledby="list-heading">
        <div class="section-heading">
          <h2 id="list-heading">
            Students ({{ store.studentCount }})
          </h2>

          <button
            type="button"
            class="secondary"
            :disabled="busy"
            @click="loadStudents"
          >
            Refresh list
          </button>
        </div>

        <div class="form-field search-field">
          <label for="student-search">Search by name or student ID</label>
          <input
            id="student-search"
            v-model="search"
            type="search"
            placeholder="For example: John or 1001"
          />
        </div>

        <p v-if="store.studentCount === 0" role="status">
          No students yet. Add your first student above.
        </p>

        <p v-else-if="filteredStudents.length === 0" role="status">
          No students match your search.
        </p>

        <template v-else>
          <p role="status">
            Showing {{ filteredStudents.length }} of
            {{ store.studentCount }} students.
          </p>

          <div class="table-wrapper">
            <table>
              <caption class="sr-only">
                Student records matching the current search
              </caption>

              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Student ID</th>
                  <th scope="col">Phone</th>
                  <th scope="col">ZIP</th>
                  <th scope="col">Action</th>
                </tr>
              </thead>

              <tbody>
                <tr
                  v-for="student in filteredStudents"
                  :key="student._id"
                >
                  <td>{{ student.name }}</td>
                  <td>{{ student.id }}</td>
                  <td>{{ student.phone }}</td>
                  <td>{{ student.zip }}</td>
                  <td>
                    <button
                      type="button"
                      class="danger"
                      :disabled="busy"
                      :aria-label="`Delete ${student.name}, student ID ${student.id}`"
                      @click="removeStudent(student)"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </section>
    </template>
  </section>
</template>

<style scoped>
.student-section {
  margin-top: 28px;
  padding-top: 20px;
  border-top: 1px solid #e2e8f0;
}

fieldset {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 18px;
  margin-bottom: 20px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

label {
  font-weight: 600;
}

input {
  width: 100%;
  min-width: 0;
  padding: 11px 12px;
  border: 1px solid #94a3b8;
  border-radius: 6px;
  font: inherit;
}

button {
  padding: 10px 16px;
  border: 0;
  border-radius: 6px;
  background: #1d4ed8;
  color: white;
  font: inherit;
  cursor: pointer;
}

button:hover:not(:disabled) {
  filter: brightness(0.9);
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.secondary {
  background: #475569;
}

.danger {
  background: #b91c1c;
}

.section-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}

.section-heading h2 {
  margin: 0;
}

.search-field {
  max-width: 500px;
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 16px;
}

th,
td {
  padding: 12px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

th {
  background: #f8fafc;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>