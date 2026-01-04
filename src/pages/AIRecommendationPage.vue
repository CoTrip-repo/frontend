<template>
  <div class="container py-12">
    <div class="text-center mb-12">
      <h1 class="text-2xl font-bold mb-4">🤖 AI가 추천하는 최적의 코스</h1>
      <p class="text-sub">현재 일정과 동선을 고려하여 가장 알맞은 장소를 추천해드립니다.</p>
    </div>

    <!-- Loading State -->
    <div v-if="loading" class="text-center py-16">
      <div class="text-5xl mb-4 animate-spin inline-block">🔄</div>
      <p class="font-bold">여행 일정을 분석 중입니다...</p>
    </div>

    <!-- Results -->
    <div v-else class="grid grid-cols-3 gap-8">
      <article class="card">
        <div class="card-img bg-slate-200 flex items-center justify-center">
          <span class="text-4xl">☕</span>
        </div>
        <div class="card-body">
          <div class="flex justify-between items-start mb-2">
            <h3 class="card-title mb-0">풍림다방</h3>
            <span class="badge badge-primary">98% 일치</span>
          </div>
          <p class="card-desc mb-4">
            현재 위치에서 차로 10분 거리입니다. 비자림 산책 후 들르기 좋은 카페입니다.
          </p>
          <button @click="addToSchedule('풍림다방')" class="btn btn-primary w-full">
            일정에 추가
          </button>
        </div>
      </article>

      <article class="card">
        <div class="card-img bg-slate-200 flex items-center justify-center">
          <span class="text-4xl">🌲</span>
        </div>
        <div class="card-body">
          <div class="flex justify-between items-start mb-2">
            <h3 class="card-title mb-0">비자림</h3>
            <span class="badge badge-primary">95% 일치</span>
          </div>
          <p class="card-desc mb-4">천년의 숲 비자림. 피톤치드 가득한 산책로가 있습니다.</p>
          <button @click="addToSchedule('비자림')" class="btn btn-primary w-full">
            일정에 추가
          </button>
        </div>
      </article>

      <article class="card">
        <div class="card-img bg-slate-200 flex items-center justify-center">
          <span class="text-4xl">🍜</span>
        </div>
        <div class="card-body">
          <div class="flex justify-between items-start mb-2">
            <h3 class="card-title mb-0">명진전복</h3>
            <span class="badge badge-primary">92% 일치</span>
          </div>
          <p class="card-desc mb-4">
            수요미식회에 나온 전복돌솥밥 맛집. 대기 시간이 있을 수 있습니다.
          </p>
          <button @click="addToSchedule('명진전복')" class="btn btn-primary w-full">
            일정에 추가
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'

const loading = ref(true)

onMounted(() => {
  // Simulate loading
  setTimeout(() => {
    loading.value = false
  }, 1500)
})

const addToSchedule = (name) => {
  alert(`'${name}'이(가) 일정에 추가되었습니다.`)
}
</script>
