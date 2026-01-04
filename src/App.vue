<template>
  <div class="app-root">
    <!-- PlanPage에서는 자체 헤더가 있으므로 전역 Header 숨김 -->
    <Header v-if="!isPlanPage" />

    <main>
      <RouterView />
    </main>

    <!-- SearchPage에서는 Footer 숨기기 -->
    <Footer v-if="!isSearchPage" />
  </div>
</template>

<script setup>
import { RouterView, useRoute } from 'vue-router'
import { computed, onMounted } from 'vue'
import { useAuthStore } from './stores/auth'

/* 변경된 컴포넌트 이름 */
import Header from './components/Header.vue'
import Footer from './components/Footer.vue'

const route = useRoute()
const authStore = useAuthStore()

const isSearchPage = computed(() => route.path === '/search')
const isPlanPage = computed(() => route.path.startsWith('/plan/'))

// 앱 시작 시 인증 상태 초기화 및 토큰 유효성 검증
onMounted(async () => {
  await authStore.initAuth()
})
</script>

<style scoped>
.app-root {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-width: 100vw;
}

main {
  flex: 1;
}
</style>
