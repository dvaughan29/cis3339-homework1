import { ref } from 'vue'
import { defineStore } from 'pinia'
import { apiRequest } from '../services/api'

export const useCoursesStore = defineStore('courses', () => {
  const courses = ref([])
  const loading = ref(false)
  const saving = ref(false)

  async function fetchCourses() {
    loading.value = true

    try {
      const data = await apiRequest('/courses')
      const list = Array.isArray(data) ? data : data.courses

      if (!Array.isArray(list)) {
        throw new Error('The server returned an invalid course list.')
      }

      courses.value = list
    } finally {
      loading.value = false
    }
  }

  async function addCourse(course) {
    saving.value = true

    try {
      await apiRequest('/courses', {
        method: 'POST',
        body: JSON.stringify(course),
      })
    } finally {
      saving.value = false
    }
  }

  async function deleteCourse(id) {
    await apiRequest(`/courses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  }

  return {
    courses,
    loading,
    saving,
    fetchCourses,
    addCourse,
    deleteCourse,
  }
})