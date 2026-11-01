<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useEnrollmentsStore } from '../stores/enrollments'
import FeedbackMessage from '../components/FeedbackMessage.vue'

const enrollmentsStore = useEnrollmentsStore()

const form = reactive({
  studentId: '',
  courseId: '',
})

const selectedCourseId = ref('')
const message = ref('')
const messageType = ref('success')
const submitting = ref(false)

const busy = computed(
  () => enrollmentsStore.loading || submitting.value,
)

const selectedCourse = computed(() =>
  enrollmentsStore.courses.find(
    (course) =>
      String(course.courseId) === String(selectedCourseId.value),
  ),
)

const roster = computed(() => {
  if (!selectedCourseId.value) return []

  return enrollmentsStore.enrollments
    .filter(
      (enrollment) =>
        enrollment.student &&
        enrollment.course &&
        String(enrollment.course.courseId) ===
          String(selectedCourseId.value),
    )
    .map((enrollment) => ({
      enrollmentId: enrollment._id,
      student: enrollment.student,
    }))
    .sort((a, b) =>
      String(a.student.name).localeCompare(String(b.student.name)),
    )
})

function showMessage(text, type = 'success') {
  message.value = text
  messageType.value = type
}

async function loadData() {
  message.value = ''

  try {
    await enrollmentsStore.fetchData()
  } catch (error) {
    showMessage(error.message, 'error')
  }
}

async function submitEnrollment() {
  message.value = ''

  if (!form.studentId || !form.courseId) {
    showMessage('Select both a student and a course.', 'error')
    return
  }

  const studentId = String(form.studentId)
  const courseId = String(form.courseId)

  const duplicate = enrollmentsStore.enrollments.some(
    (enrollment) =>
      enrollment.student &&
      enrollment.course &&
      String(enrollment.student.id) === studentId &&
      String(enrollment.course.courseId) === courseId,
  )

  if (duplicate) {
    showMessage(
      'This student is already enrolled in that course.',
      'error',
    )
    return
  }

  submitting.value = true

  try {
    await enrollmentsStore.addEnrollment({
      studentId,
      courseId,
    })

    selectedCourseId.value = courseId
    form.studentId = ''
    form.courseId = ''

    showMessage('Student enrolled successfully.')

    try {
      await enrollmentsStore.fetchData()
    } catch (error) {
      showMessage(
        `Enrollment was saved, but the page could not refresh. ${error.message}`,
        'error',
      )
    }
  } catch (error) {
    showMessage(error.message, 'error')
  } finally {
    submitting.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <section class="panel">
    <div class="page-header">
      <div>
        <h1>Enrollment Management</h1>
        <p>Enroll students in courses and view course rosters.</p>
      </div>

      <button
        class="secondary-button"
        type="button"
        :disabled="busy"
        @click="loadData"
      >
        Refresh data
      </button>
    </div>

    <FeedbackMessage :message="message" :type="messageType" />

    <p v-if="enrollmentsStore.loading" role="status">
      Loading students, courses, and enrollments…
    </p>

    <template v-else>
      <section
        class="enrollment-section"
        aria-labelledby="add-enrollment-heading"
      >
        <h2 id="add-enrollment-heading">Enroll a Student</h2>

        <p
          v-if="
            enrollmentsStore.students.length === 0 ||
            enrollmentsStore.courses.length === 0
          "
        >
          Add at least one student and one course before creating an
          enrollment.
        </p>

        <form v-else @submit.prevent="submitEnrollment">
          <div class="form-grid">
            <div class="field">
              <label for="enrollment-student">Student</label>

              <select
                id="enrollment-student"
                v-model="form.studentId"
                required
                :disabled="busy"
              >
                <option disabled value="">Select a student</option>

                <option
                  v-for="student in enrollmentsStore.students"
                  :key="student.id"
                  :value="String(student.id)"
                >
                  {{ student.name }} — {{ student.id }}
                </option>
              </select>
            </div>

            <div class="field">
              <label for="enrollment-course">Course</label>

              <select
                id="enrollment-course"
                v-model="form.courseId"
                required
                :disabled="busy"
              >
                <option disabled value="">Select a course</option>

                <option
                  v-for="course in enrollmentsStore.courses"
                  :key="course.courseId"
                  :value="String(course.courseId)"
                >
                  {{ course.courseId }} — {{ course.courseName }}
                </option>
              </select>
            </div>
          </div>

          <button
            class="primary-button"
            type="submit"
            :disabled="busy"
          >
            {{ submitting ? 'Enrolling…' : 'Enroll Student' }}
          </button>
        </form>
      </section>

      <section
        class="enrollment-section"
        aria-labelledby="roster-heading"
      >
        <h2 id="roster-heading">Course Roster</h2>

        <p v-if="enrollmentsStore.courses.length === 0">
          No courses are available.
        </p>

        <template v-else>
          <div class="field roster-select">
            <label for="roster-course">Select a course</label>

            <select
              id="roster-course"
              v-model="selectedCourseId"
              :disabled="busy"
            >
              <option value="">Select a course</option>

              <option
                v-for="course in enrollmentsStore.courses"
                :key="course.courseId"
                :value="String(course.courseId)"
              >
                {{ course.courseId }} — {{ course.courseName }}
              </option>
            </select>
          </div>

          <p v-if="!selectedCourseId">
            Select a course to view its enrolled students.
          </p>

          <template v-else-if="selectedCourse">
            <h3>
              {{ selectedCourse.courseId }} —
              {{ selectedCourse.courseName }}
            </h3>

            <p role="status">
              Enrolled students: {{ roster.length }}
            </p>

            <p v-if="roster.length === 0">
              No students are enrolled in this course.
            </p>

            <div v-else class="table-wrapper">
              <table>
                <caption class="visually-hidden">
                  Students enrolled in
                  {{ selectedCourse.courseId }}
                </caption>

                <thead>
                  <tr>
                    <th scope="col">Student name</th>
                    <th scope="col">Student ID</th>
                  </tr>
                </thead>

                <tbody>
                  <tr
                    v-for="entry in roster"
                    :key="entry.enrollmentId"
                  >
                    <td>{{ entry.student.name }}</td>
                    <td>{{ entry.student.id }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <p v-else>
            This course is no longer available. Select another course.
          </p>
        </template>
      </section>
    </template>
  </section>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
}

.enrollment-section {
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

select {
  width: 100%;
  box-sizing: border-box;
  padding: 0.85rem;
  border: 1px solid #94a3b8;
  border-radius: 6px;
  background: white;
  color: #1e293b;
  font: inherit;
}

.roster-select {
  max-width: 40rem;
  margin-bottom: 1.5rem;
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

button:disabled,
select:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

select:focus-visible,
button:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 3px;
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

  .page-header {
    align-items: flex-start;
    flex-direction: column;
  }
}
</style>