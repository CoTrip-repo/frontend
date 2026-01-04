<template>
  <div>
    <!-- Hero Section -->
    <section class="hero">
      <div class="container">
        <h1 class="hero-title">
          함께 만드는<br />
          특별한 여행 일정
        </h1>
        <p class="hero-subtitle">
          친구들과 실시간으로 여행 계획을 세우고,<br />
          AI 추천으로 완벽한 동선을 만들어보세요.
        </p>
        <div class="flex justify-center gap-4">
          <RouterLink to="/schedules" class="btn btn-primary btn-lg">
            여행 일정 만들기 시작
          </RouterLink>
          <RouterLink to="/search" class="btn btn-outline btn-lg"> 관광지 둘러보기 </RouterLink>
        </div>
      </div>
    </section>

    <!-- Hot Places Section -->
    <section class="container py-12">
      <div class="flex justify-between items-end mb-8">
        <div>
          <h2 class="text-2xl font-bold mb-4">지금 뜨는 여행 이야기</h2>
          <p class="text-sub">다른 여행자들의 생생한 후기를 확인해보세요.</p>
        </div>
        <RouterLink to="/hotplace" class="text-primary font-medium hover-underline">
          더보기 &gt;
        </RouterLink>
      </div>

      <!-- 실제 데이터 출력 영역 -->
      <!-- 1) 로딩 중 -->
      <div v-if="hotLoading" class="text-sub text-sm">불러오는 중입니다...</div>

      <!-- 2) 에러 -->
      <div v-else-if="hotError" class="text-red-700 text-sm">
        {{ hotError }}
      </div>

      <!-- 3) 데이터 없음 -->
      <div v-else-if="hotPlaces.length === 0" class="text-sub text-sm">
        아직 등록된 여행 이야기가 없습니다.
      </div>

      <!-- 4) 정상 데이터 -->
      <div v-else class="grid grid-cols-3 gap-8">
        <HotPlaceCard
          v-for="place in hotPlaces"
          :key="place.id"
          :id="place.id"
          :title="place.title"
          :description="place.content"
          :image-url="place.imageUrls[0] || '/default.png'"
          :author="place.userName"
          :date="formatDate(place.createdAt)"
          :place-name="place.attractionName"
          @click="goToHotPlaceDetail"
        />
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import HotPlaceCard from '../components/HotPlaceCard.vue'
import { getRecentPosts } from '@/api/hotplace' // 방금 만든 API 모듈 사용

const router = useRouter()

// 지금 뜨는 여행 이야기 데이터 상태
const hotPlaces = ref([])
const hotLoading = ref(false)
const hotError = ref('')

// 날짜 포맷 (PostDto.createdAt = LocalDate 라고 가정: "2025-12-02")
const formatDate = (dateStr) => {
  if (!dateStr) return ''
  return new Date(dateStr).toLocaleDateString('ko-KR')
}

// 핫플레이스 상세 페이지로 이동
const goToHotPlaceDetail = (id) => {
  if (id) {
    router.push(`/hotplace/${id}`)
  }
}

// API 호출: cursorId = null, size = 3
const loadHotPlaces = async () => {
  hotLoading.value = true
  hotError.value = ''

  try {
    const { content } = await getRecentPosts(null, 3)
    hotPlaces.value = content
  } catch (e) {
    console.error('Failed to load hot places:', e)
    hotError.value = '지금 뜨는 여행 이야기를 불러오는데 실패했습니다.'
  } finally {
    hotLoading.value = false
  }
}

onMounted(() => {
  loadHotPlaces()
})
</script>
