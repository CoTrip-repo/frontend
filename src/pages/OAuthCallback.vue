<template>
  <div
    class="container flex justify-center items-center"
    style="min-height: calc(100vh - var(--header-height))"
  >
    <div class="card" style="width: 100%; max-width: 400px">
      <div class="card-body text-center">
        <div v-if="loading">
          <h2 class="text-xl font-bold mb-4">로그인 처리 중...</h2>
          <p class="text-sub">잠시만 기다려주세요.</p>
        </div>
        <div v-else-if="error">
          <h2 class="text-xl font-bold mb-4 text-secondary">로그인 실패</h2>
          <p class="text-sub mb-4">{{ error }}</p>
          <RouterLink to="/login" class="btn btn-primary"> 로그인 페이지로 돌아가기 </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    let accessToken = null

    // Method 1: Extract token from URL hash (backend redirects with #accessToken=...)
    // Example: http://localhost:5173/auth/callback#accessToken=eyJhbGc...
    const hash = window.location.hash
    if (hash && hash.includes('accessToken=')) {
      const hashParams = new URLSearchParams(hash.substring(1)) // Remove the '#'
      accessToken = hashParams.get('accessToken')
    }

    // Method 2: Check URL query parameters
    if (!accessToken) {
      const urlParams = new URLSearchParams(window.location.search)
      accessToken = urlParams.get('token') || urlParams.get('accessToken')
    }

    // Method 3: Try to parse JSON from the page body (fallback for old method)
    if (!accessToken) {
      const pageContent = document.body.textContent || document.body.innerText

      try {
        const data = JSON.parse(pageContent.trim())

        // Check if the response is successful and has accessToken
        if (data.isSuccess && data.result && data.result.accessToken) {
          accessToken = data.result.accessToken
        }
      } catch (parseError) {
        // Not JSON or parsing failed, continue
        console.log('No JSON found in page content')
      }
    }

    if (accessToken) {
      console.log('Access token received:', accessToken.substring(0, 20) + '...')

      // Store the token in auth store and localStorage
      authStore.setToken(accessToken)

      // Fetch user info
      const result = await authStore.fetchUserInfo()

      if (result.success) {
        console.log('User info fetched successfully, redirecting to home...')
        // Redirect to home page
        router.push('/')
      } else {
        error.value = '사용자 정보를 불러오는데 실패했습니다.'
      }
    } else {
      console.error('No access token found in URL or page')
      error.value = 'OAuth 로그인에 실패했습니다. 토큰을 받지 못했습니다.'
    }
  } catch (err) {
    console.error('OAuth callback error:', err)
    error.value = 'OAuth 로그인 처리 중 오류가 발생했습니다.'
  } finally {
    loading.value = false
  }
})
</script>
