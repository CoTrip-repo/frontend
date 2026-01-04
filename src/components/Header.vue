<template>
  <header class="header">
    <div class="container header-inner">
      <RouterLink to="/" class="logo"> CoTrip </RouterLink>

      <nav class="nav-menu">
        <RouterLink to="/" class="nav-link" active-class="active"> 홈 </RouterLink>
        <RouterLink to="/search" class="nav-link" active-class="active"> 관광지 검색 </RouterLink>
        <RouterLink to="/hotplace" class="nav-link" active-class="active"> 핫플레이스 </RouterLink>
        <RouterLink v-if="isTokenExist" to="/schedules" class="nav-link"> 내 일정 </RouterLink>
      </nav>

      <div class="flex items-center gap-4">
        <div id="auth-buttons" class="flex items-center gap-2">
          <!-- 로그인 상태일 때 : 닉네임 + 드롭다운 -->
          <template v-if="isLoggedIn">
            <div
              class="relative user-dropdown"
              @mouseenter="isDropdownOpen = true"
              @mouseleave="isDropdownOpen = false"
            >
              <button type="button" class="user-trigger" :class="{ 'is-open': isDropdownOpen }">
                <span class="user-name">{{ nickname }} 님</span>
                <!-- SVG Arrow Icon -->
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  class="user-caret-icon"
                >
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </button>

              <!-- 드롭다운 메뉴 -->
              <transition name="dropdown-fade">
                <div v-if="isDropdownOpen" class="dropdown-menu">
                  <RouterLink to="/mypage" class="dropdown-item"> 마이페이지 </RouterLink>
                  <button type="button" @click="logout" class="dropdown-item text-red-500">
                    로그아웃
                  </button>
                </div>
              </transition>
            </div>
          </template>

          <!-- 로그인 X -->
          <template v-else>
            <RouterLink to="/login" class="btn btn-ghost"> 로그인 </RouterLink>
          </template>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const authStore = useAuthStore()

// 로그인 여부 (store 기준)
const isLoggedIn = computed(() => authStore.isLoggedIn)

// accessToken 유무로 "내 일정" 노출
const isTokenExist = ref(!!localStorage.getItem('accessToken'))

watch(
  isLoggedIn,
  (newVal) => {
    // 로그인/로그아웃 시 화면에 즉시 반영되도록
    isTokenExist.value = newVal
  },
  { immediate: true },
)

// 닉네임 (필드 이름은 프로젝트에 맞게 수정 가능)
const nickname = computed(() => authStore.user?.nickname || '사용자')

// 드롭다운 열림 여부
const isDropdownOpen = ref(false)

const logout = async () => {
  await authStore.logout()

  localStorage.removeItem('accessToken')
  isTokenExist.value = false
  isDropdownOpen.value = false

  alert('로그아웃되었습니다.')
  router.push('/')
}
</script>

<style scoped>
.header {
  position: sticky; /* fixed여도 상관 없음 */
  top: 0;
  z-index: 40;
  background-color: #ffffff;
  border-bottom: 1px solid #e5e7eb;
}

.container {
  max-width: 1120px;
  margin: 0 auto;
  padding: 0 1rem;
}

.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 64px;
  /* ❗ overflow 제거: 드롭다운이 아래로 자연스럽게 내려오게 */
}

.logo {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f766e;
  text-decoration: none;
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.nav-link {
  font-size: 0.95rem;
  color: #4b5563;
  text-decoration: none;
  padding: 0.25rem 0;
  transition: color 0.2s;
}

.nav-link:hover {
  color: #0f766e;
}

.nav-link.active {
  color: #0f766e;
  font-weight: 600;
  border-bottom: 2px solid #0f766e;
}

/* 유저 드롭다운 */
.user-dropdown {
  position: relative; /* 중요: 드롭다운 위치 기준점 */
}

.user-trigger {
  display: flex;
  align-items: center;
  gap: 0.375rem; /* 6px */
  font-size: 0.95rem; /* nav-link와 동일 */
  font-weight: 400; /* nav-link와 동일하게 변경 (기존 500) */
  background: transparent;
  border: none;
  padding: 0.5rem 0.75rem;
  border-radius: 0.375rem;
  cursor: pointer;
  color: #4b5563; /* nav-link와 동일한 색상 (기존 #374151) */
  transition: all 0.2s ease;
}

.user-trigger:hover,
.user-trigger.is-open {
  background-color: #f3f4f6;
  color: #0f766e;
}

.user-name {
  font-weight: 550; /* nav-link와 동일하게 변경 (기존 600) */
}

.user-caret-icon {
  width: 1rem;
  height: 1rem;
  transition: transform 0.2s ease;
  color: #9ca3af;
}

.user-trigger:hover .user-caret-icon,
.user-trigger.is-open .user-caret-icon {
  color: #0f766e;
}

.user-trigger.is-open .user-caret-icon {
  transform: rotate(180deg);
}

.dropdown-menu {
  position: absolute;
  top: 100%; /* 버튼 바로 아래 */
  right: 0;
  margin-top: 0.5rem;
  width: 10rem; /* 너비 약간 키움 */
  border-radius: 0.5rem;
  background-color: #ffffff;
  box-shadow:
    0 4px 6px -1px rgba(0, 0, 0, 0.1),
    0 2px 4px -1px rgba(0, 0, 0, 0.06),
    0 0 0 1px rgba(0, 0, 0, 0.05); /* 더 부드러운 그림자 + 얇은 테두리 효과 */
  padding: 0.375rem;
  z-index: 200;
  overflow: hidden; /* 둥근 모서리 내부 컨텐츠 잘림 */
}

.dropdown-item {
  display: block;
  width: 100%;
  padding: 0.625rem 0.75rem;
  font-size: 0.9rem;
  text-align: left;
  background: transparent;
  border: none;
  border-radius: 0.375rem;
  cursor: pointer;
  text-decoration: none;
  color: #4b5563;
  transition:
    background-color 0.15s,
    color 0.15s;
}

.dropdown-item:hover {
  background-color: #f3f4f6;
  color: #111827;
}

.dropdown-item.text-red-500 {
  color: #ef4444;
}

.dropdown-item.text-red-500:hover {
  background-color: #fef2f2;
  color: #dc2626;
}

/* 애니메이션 (주르륵 내려오는 느낌) */
.dropdown-fade-enter-active,
.dropdown-fade-leave-active {
  transition:
    opacity 0.2s ease,
    transform 0.2s ease;
}

.dropdown-fade-enter-from,
.dropdown-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}

.dropdown-fade-enter-to,
.dropdown-fade-leave-from {
  opacity: 1;
  transform: translateY(0) scale(1);
}

/* 유틸리티 비슷한 클래스 */
.flex {
  display: flex;
}

.items-center {
  align-items: center;
}

.gap-2 {
  gap: 0.5rem;
}

.gap-4 {
  gap: 1rem;
}

.btn-ghost {
  padding: 0.5rem 1rem;
  border-radius: 0.375rem;
  font-weight: 500;
  color: #4b5563;
  text-decoration: none;
  transition:
    background-color 0.2s,
    color 0.2s;
}

.btn-ghost:hover {
  background-color: #f3f4f6;
  color: #111827;
}
</style>
