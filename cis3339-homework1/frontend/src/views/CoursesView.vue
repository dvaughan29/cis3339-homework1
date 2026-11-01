<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useCoursesStore } from '../stores/courses'
import FeedbackMessage from '../components/FeedbackMessage.vue'

const coursesStore = useCoursesStore()

const form = reactive({
  id: '',
  name: '',
})

const message = ref('')
const messageType = ref('success')
const deletingId = ref(null)
const submitting = ref(false)

function showMessage(text, type = 'success') {
  message.value = text
  messageType.value = type
}

async function loadCourses() {
  message.value = ''

  try {
    await coursesStore.fetchCourses()
  } catch (error) {
    showMessage(error.message, 'error')
  }
}

async function submitCourse() {
  message.value = ''

  const course = {
    courseId: form.id.trim(),
    courseName: form.name.trim(),
  }

  if (!course.courseId || !course.courseName) {
    showMessage('Course ID and course name are required.', 'error')
    return
  }

  const duplicate = coursesStore.courses.some(
    (existing) =>
      existing.courseId.toLowerCase() === course.courseId.toLowerCase(),
  )

  if (duplicate) {
    showMessage('A course with this ID already exists.', 'error')
    return
  }

  submitting.value = true

  try {
    await coursesStore.addCourse(course)

    form.id = ''
    form.name = ''

    showMessage('Course added successfully.')

    try {
      await coursesStore.fetchCourses()
    } catch (error) {
      showMessage(
        `Course was added, but the list could not refresh. ${error.message}`,
        'error',
      )
    }
  } catch (error) {
    showMessage(error.message, 'error')
  } finally {
    submitting.value = false
  }
}

async function removeCourse(course) {
  const confirmed = window.confirm(
    `Delete ${course.courseId} — ${course.courseName}? Any enrollments in this course will also be removed.`,
  )

  if (!confirmed) return

  message.value = ''
  deletingId.value = course._id

  try {
    await coursesStore.deleteCourse(course._id)

    showMessage('Course and associated enrollments deleted successfully.')

    try {
      await coursesStore.fetchCourses()
    } catch (error) {
      showMessage(
        `Course was deleted, but the list could not refresh. ${error.message}`,
        'error',
      )
    }
  } catch (error) {
    showMessage(error.message, 'error')
  } finally {
    deletingId.value = null
  }
}

onMounted(loadCourses)
</script>

<template>
  <section class="panel">
    <h1>Course Management</h1>
    <p>Add courses, view the course list, and delete courses.</p>

    <FeedbackMessage :message="message" :type="messageType" />

    <section class="course-section" aria-labelledby="add-course-heading">
      <h2 id="add-course-heading">Add a Course</h2>

      <form @submit.prevent="submitCourse">
        <div class="form-grid">
          <div class="field">
            <label for="course-id">Course ID</label>

            <input
              id="course-id"
              v-model="form.id"
              type="text"
              placeholder="CIS 3339"
              required
              :disabled="
                submitting ||
                coursesStore.loading ||
                deletingId !== null
              "
            />
          </div>

          <div class="field">
            <label for="course-name">Course name</label>

            <input
              id="course-name"
              v-model="form.name"
              type="text"
              placeholder="Enterprise Applications Development"
              required
              :disabled="
                submitting ||
                coursesStore.loading ||
                deletingId !== null
              "
            />
          </div>
        </div>

        <button
          class="primary-button"
          type="submit"
          :disabled="
            submitting ||
            coursesStore.loading ||
            deletingId !== null
          "
        >
          {{ submitting ? 'Adding…' : 'Add Course' }}
        </button>
      </form>
    </section>

    <section class="course-section" aria-labelledby="course-list-heading">
      <div class="section-header">
        <h2 id="course-list-heading">
          Courses ({{ coursesStore.courses.length }})
        </h2>

        <button
          class="secondary-button"
          type="button"
          :disabled="
            coursesStore.loading ||
            submitting ||
            deletingId !== null
          "
          @click="loadCourses"
        >
          Refresh list
        </button>
      </div>

      <p v-if="coursesStore.loading" role="status">
        Loading courses…
      </p>

      <template v-else>
        <p v-if="coursesStore.courses.length === 0">
          No courses to display.
        </p>

        <div v-else class="table-wrapper">
          <table>
            <caption class="visually-hidden">
              Saved courses and deletion controls
            </caption>

            <thead>
              <tr>
                <th scope="col">Course ID</th>
                <th scope="col">Course name</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr
                v-for="course in coursesStore.courses"
                :key="course._id"
              >
                <td>{{ course.courseId }}</td>
                <td>{{ course.courseName }}</td>

                <td>
                  <button
                    class="danger-button"
                    type="button"
                    :aria-label="`Delete course ${course.courseId}`"
                    :disabled="
                      deletingId !== null || submitting
                    "
                    @click="removeCourse(course)"
                  >
                    {{
                      deletingId === course._id
                        ? 'Deleting…'
                        : 'Delete'
                    }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </section>
  </section>
</template>

<style scoped>
.course-section {
  margin-top: 2rem;
  padding-top: 1.5rem;
  border-top: 1px solid #e2e8f0;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.25rem;
  margin-bottom: 1.25rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 0;
}

label {
  font-weight: 600;
}

input {
  width: 100%;
  box-sizing: border-box;
  padding: 0.85rem;
  border: 1px solid #94a3b8;
  border-radius: 6px;
  font: inherit;
}

button {
  padding: 0.75rem 1rem;
  border: 0;
  border-radius: 6px;
  color: white;
  font: inherit;
  cursor: pointer;
}

.primary-button {
  background: #1d4ed8;
}

.secondary-button {
  background: #475569;
}

.danger-button {
  background: #b91c1c;
}

button:disabled,
input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

input:focus-visible,
button:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 3px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  margin-top: 1rem;
}

th,
td {
  padding: 0.9rem;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

th {
  background: #f8fafc;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

@media (max-width: 640px) {
  .form-grid {
    grid-template-columns: 1fr;
  }

  .section-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>