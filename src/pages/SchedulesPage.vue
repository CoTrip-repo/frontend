<template>
  <div class="container py-12">
    <div class="flex justify-between items-center mb-8">
      <h1 class="text-2xl font-bold">내 여행 일정</h1>
      <div class="flex gap-2">
        <button @click="openJoinModal" class="btn btn-outline">🔗 초대 코드로 참여</button>
        <button @click="openCreateModal" class="btn btn-primary">+ 새 일정 만들기</button>
      </div>
    </div>

    <!-- Schedule List -->
    <div v-if="isLoading && plans.length === 0" class="text-center py-12">
      <p class="text-sub">일정을 불러오는 중...</p>
    </div>

    <div v-else-if="plans.length === 0" class="text-center py-12">
      <p class="text-sub mb-4">아직 생성된 여행 일정이 없습니다.</p>
      <button @click="openCreateModal" class="btn btn-primary">+ 첫 일정 만들기</button>
    </div>

    <div v-else>
      <div class="grid grid-cols-3 gap-8">
        <article
          v-for="plan in plans"
          :key="plan.planId"
          class="card cursor-pointer"
          @click="goToPlan(plan.planId)"
        >
          <div
            class="card-img"
            style="
              background:
                linear-gradient(to bottom, transparent, rgba(0, 0, 0, 0.7)),
                url('https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=600');
              background-size: cover;
              position: relative;
            "
          >
            <div style="position: absolute; bottom: 1rem; left: 1rem; color: white">
              <h3 class="font-bold text-lg">{{ plan.title }}</h3>
              <p class="text-sm opacity-90">
                {{ formatDate(plan.startDate) }} - {{ formatDate(plan.endDate) }}
              </p>
            </div>
          </div>
          <div class="card-body flex justify-between items-center">
            <div class="flex items-center gap-2">
              <div class="flex -space-x-2">
                <div
                  class="flex items-center justify-center bg-slate-200 text-xs font-bold text-slate-600"
                  style="
                    width: auto;
                    height: 30px;
                    padding: 0 10px;
                    border-radius: 15px;
                    border: 2px solid white;
                  "
                >
                  {{ plan.num }}명 참가중
                </div>
              </div>
            </div>
            <span class="badge badge-primary">{{ calculateDday(plan.startDate) }}</span>
          </div>
        </article>
      </div>

      <!-- Load More Button -->
      <div v-if="hasNext" class="text-center" style="margin-top: 4rem;">
        <button @click="loadMore" :disabled="isLoadingMore" class="btn btn-outline">
          {{ isLoadingMore ? '불러오는 중...' : '더 보기' }}
        </button>
      </div>
    </div>

    <!-- Create Modal -->
    <CreateScheduleModal v-if="isCreateModalOpen" @close="closeCreateModal" />

    <!-- Join Modal -->
    <JoinPlanModal v-if="isJoinModalOpen" @close="closeJoinModal" @joined="handleJoined" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getPlans } from '@/api/plan'
import CreateScheduleModal from '../components/CreateScheduleModal.vue'
import JoinPlanModal from '../components/JoinPlanModal.vue'

const router = useRouter()
const isCreateModalOpen = ref(false)
const isJoinModalOpen = ref(false)
const plans = ref([])
const isLoading = ref(false)
const isLoadingMore = ref(false)

// 페이지네이션 상태
const hasNext = ref(false)
const nextCursor = ref(null)

const openCreateModal = () => {
  isCreateModalOpen.value = true
}

const closeCreateModal = async () => {
  isCreateModalOpen.value = false
  // 모달 닫을 때 목록 새로고침
  await fetchPlans()
}

const openJoinModal = () => {
  isJoinModalOpen.value = true
}

const closeJoinModal = () => {
  isJoinModalOpen.value = false
}

const handleJoined = async () => {
  // 참여 후 목록 새로고침
  await fetchPlans()
}

const goToPlan = (planId) => {
  router.push(`/plan/${planId}`)
}

// D-day 계산 함수
const calculateDday = (startDate) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const start = new Date(startDate)
  start.setHours(0, 0, 0, 0)
  const diff = Math.ceil((start - today) / (1000 * 60 * 60 * 24))

  if (diff === 0) return 'D-Day'
  if (diff > 0) return `D-${diff}`
  return `D+${Math.abs(diff)}`
}

// 날짜 포맷팅 함수
const formatDate = (dateStr) => {
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}.${month}.${day}`
}

// 일정 목록 가져오기 (처음 또는 새로고침)
const fetchPlans = async () => {
  try {
    isLoading.value = true
    const result = await getPlans(null, 6) // 처음부터 6개
    console.log('API 응답 전체:', result)

    if (result && result.content) {
      plans.value = result.content
      hasNext.value = result.hasNext
      nextCursor.value = result.nextCursor
    } else {
      console.warn('예상치 못한 응답 구조:', result)
      plans.value = []
      hasNext.value = false
      nextCursor.value = null
    }

    console.log('Fetched plans:', plans.value)
    console.log('hasNext:', hasNext.value)
    console.log('nextCursor:', nextCursor.value)
  } catch (error) {
    console.error('일정 목록 조회 실패:', error)
    console.error('에러 응답:', error.response)

    if (error.response?.status === 401) {
      alert('로그인이 필요합니다.')
    } else {
      alert('일정 목록을 불러오는데 실패했습니다.')
    }
    plans.value = []
    hasNext.value = false
    nextCursor.value = null
  } finally {
    isLoading.value = false
  }
}

// 더 보기 (다음 페이지 로드)
const loadMore = async () => {
  if (!hasNext.value || isLoadingMore.value) return

  try {
    isLoadingMore.value = true
    const result = await getPlans(nextCursor.value, 6)
    console.log('더 보기 API 응답:', result)

    if (result && result.content) {
      plans.value = [...plans.value, ...result.content]
      hasNext.value = result.hasNext
      nextCursor.value = result.nextCursor
    }

    console.log('Updated plans:', plans.value)
  } catch (error) {
    console.error('더 보기 실패:', error)
    alert('일정을 더 불러오는데 실패했습니다.')
  } finally {
    isLoadingMore.value = false
  }
}

onMounted(() => {
  fetchPlans()
})
</script>
