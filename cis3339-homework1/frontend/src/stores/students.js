import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { apiRequest } from '../services/api'

export const useStudentsStore = defineStore('students', () => {
  const students = ref([])
  const loading = ref(false)
  const saving = ref(false)
  const error = ref('')

  const studentCount = computed(() => students.value.length)

  async function fetchStudents() {
    loading.value = true
    error.value = ''

    try {
      students.value = await apiRequest('/students')
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      loading.value = false
    }
  }

  async function addStudent(form) {
    saving.value = true
    error.value = ''

    try {
      const result = await apiRequest('/students', {
        method: 'POST',
        body: JSON.stringify(form),
      })

      students.value = [...students.value, result.student].sort(
        (a, b) => a.name.localeCompare(b.name),
      )

      return result
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      saving.value = false
    }
  }

  async function deleteStudent(studentId) {
    saving.value = true
    error.value = ''

    try {
      const result = await apiRequest(
        `/students/${encodeURIComponent(studentId)}`,
        { method: 'DELETE' },
      )

      students.value = students.value.filter(
        (student) => student._id !== studentId,
      )

      return result
    } catch (err) {
      error.value = err.message
      throw err
    } finally {
      saving.value = false
    }
  }

  return {
    students,
    loading,
    saving,
    error,
    studentCount,
    fetchStudents,
    addStudent,
    deleteStudent,
  }
})