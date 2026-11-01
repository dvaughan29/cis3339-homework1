<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <a class="skip-link" href="#main-content">Skip to main content</a>

  <header class="site-header">
    <div class="header-content">
      <div class="brand">Campus Manager</div>

      <nav aria-label="Main navigation">
        <RouterLink to="/students">Students</RouterLink>
        <RouterLink to="/courses">Courses</RouterLink>
        <RouterLink to="/enrollments">Enrollments</RouterLink>
      </nav>
    </div>
  </header>

  <main id="main-content" class="page-container" tabindex="-1">
    <RouterView />
  </main>
</template>

<style>
* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: Arial, Helvetica, sans-serif;
  color: #1e293b;
  background: #f1f5f9;
  line-height: 1.5;
}

.site-header {
  background: #0f172a;
  color: white;
}

.header-content {
  max-width: 1100px;
  margin: 0 auto;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
}

.brand {
  font-size: 1.4rem;
  font-weight: 700;
}

nav {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

nav a {
  padding: 10px 14px;
  color: #e2e8f0;
  text-decoration: none;
  border-radius: 8px;
}

nav a:hover {
  background: #334155;
}

nav a.router-link-active {
  background: #2563eb;
  color: white;
}

:focus-visible {
  outline: 3px solid #f59e0b;
  outline-offset: 3px;
}

.page-container {
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 24px;
}

.panel {
  background: white;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 4px 12px rgb(15 23 42 / 5%);
}

h1 {
  margin-top: 0;
  font-size: 1.8rem;
}

.skip-link {
  position: absolute;
  top: -100px;
  left: 12px;
  padding: 12px;
  background: white;
  color: #0f172a;
  z-index: 10;
}

.skip-link:focus {
  top: 12px;
}

@media (max-width: 600px) {
  .header-content {
    align-items: flex-start;
    flex-direction: column;
    padding: 16px;
  }

  .page-container {
    padding: 20px 16px;
  }

  .panel {
    padding: 20px;
  }
}
</style>