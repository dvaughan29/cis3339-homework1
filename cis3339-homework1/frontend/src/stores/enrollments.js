import { ref } from 'vue'
import { defineStore } from 'pinia'
import { apiRequest } from '../services/api'

export const useEnrollmentsStore = defineStore('enrollments', () => {
  const students = ref([])
  const courses = ref([])
  const enrollments = ref([])

  const loading = ref(false)
  const saving = ref(false)

  async function fetchData() {
    loading.value = true

    try {
      const [studentData, courseData, enrollmentData] = await Promise.all([
        apiRequest('/students'),
        apiRequest('/courses'),
        apiRequest('/enrollments'),
      ])

      if (
        !Array.isArray(studentData) ||
        !Array.isArray(courseData) ||
        !Array.isArray(enrollmentData)
      ) {
        throw new Error('The server returned an invalid response.')
      }

      students.value = studentData
      courses.value = courseData
      enrollments.value = enrollmentData
    } finally {
      loading.value = false
    }
  }

  async function addEnrollment(enrollment) {
    saving.value = true

    try {
      return await apiRequest('/enrollments', {
        method: 'POST',
        body: JSON.stringify(enrollment),
      })
    } finally {
      saving.value = false
    }
  }

  return {
    students,
    courses,
    enrollments,
    loading,
    saving,
    fetchData,
    addEnrollment,
  }
})