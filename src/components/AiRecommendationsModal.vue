<template>
  <!-- AI Recommendations Modal -->
  <Teleport to="body">
    <Transition name="modal-fade">
      <div
        v-if="show"
        class="ai-modal-overlay"
        @click="handleClose"
      >
        <div
          class="ai-modal-container"
          @click.stop
        >
          <!-- Header -->
          <div class="ai-modal-header">
            <div>
              <h2 class="ai-modal-title">AI 추천 장소</h2>
              <p v-if="!isLoading && recommendations" class="ai-modal-subtitle">
                {{ recommendations.intent_summary }}
              </p>
            </div>
            <button @click="handleClose" class="ai-modal-close">
              <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
              </svg>
            </button>
          </div>

          <!-- Loading State -->
          <div v-if="isLoading" class="ai-modal-loading">
            <div class="loading-spinner"></div>
            <p>채팅 내용을 분석하고 있습니다. 몇 분 정도 소요될 수 있습니다.</p>
            <p class="text-sm text-sub">최대 500개의 메시지 분석 중</p>
          </div>

          <!-- Error State -->
          <div v-else-if="error" class="ai-modal-error">
            <svg width="48" height="48" fill="none" stroke="#ef4444" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" stroke-width="2"/>
              <path stroke-linecap="round" stroke-width="2" d="M12 8v4m0 4h.01"/>
            </svg>
            <p class="text-lg font-bold mt-4">{{ error }}</p>
            <button @click="fetchRecommendations" class="btn btn-primary mt-4">다시 시도</button>
          </div>

          <!-- Results -->
          <div v-else-if="recommendations" class="ai-modal-body">
            <!-- Region Tabs (only show if multiple regions) -->
            <div v-if="availableRegions.length > 1" class="region-tabs">
              <button
                v-for="region in availableRegions"
                :key="region"
                class="region-tab"
                :class="{ active: selectedRegion === region }"
                @click="selectedRegion = region"
              >
                {{ region }}
              </button>
            </div>

            <!-- Category Tabs -->
            <div class="category-tabs">
              <button
                v-for="(group, index) in filteredCategoryGroups"
                :key="index"
                class="category-tab"
                :class="{ active: selectedCategoryIndex === index }"
                @click="selectedCategoryIndex = index"
              >
                {{ getCategoryIcon(group.category) }}
                <span>{{ group.intent }}</span>
                <span class="category-count">{{ group.count }}</span>
              </button>
            </div>

            <!-- Attractions Grid -->
            <div class="attractions-grid">
              <div
                v-for="attraction in filteredCurrentCategoryAttractions"
                :key="attraction.attraction_id"
                class="attraction-card"
              >
                <!-- Image -->
                <div class="attraction-image">
                  <div v-if="!attraction.image_url" class="no-image-placeholder">
                    <svg width="48" height="48" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                    </svg>
                    <span>No Image</span>
                  </div>
                  <img
                    v-else
                    :src="attraction.image_url"
                    :alt="attraction.name"
                    @error="handleImageError"
                  />
                  <div class="attraction-overlay">
                    <button
                      @click="handleQuickAdd(attraction)"
                      class="select-btn"
                      title="일정에 추가"
                    >
                      <svg width="20" height="20" fill="none" stroke="white" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
                      </svg>
                    </button>
                  </div>
                </div>

                <!-- Info -->
                <div class="attraction-info">
                  <h3 class="attraction-name">{{ attraction.name }}</h3>
                  <p class="attraction-address">{{ attraction.address }}</p>


                  <div class="attraction-score">
                    <div class="score-bar">
                      <div
                        class="score-fill"
                        :style="{ width: `${attraction.relevance_score * 100}%` }"
                      >
                      </div>
                    </div>
                    <span class="score-text">{{ Math.round(attraction.relevance_score * 100) }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>

  <!-- Add Attraction Time/Memo Modal -->
  <AddAttractionModal
    :show="showAddModal"
    :planDayId="planDayId"
    :planDays="planDays"
    :preselectedAttraction="currentAddingAttraction"
    @close="showAddModal = false"
    @add="handleAttractionAdded"
  />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getAiRecommendations } from '@/api/ai'
import { addAttraction } from '@/api/schedule'
import AddAttractionModal from './AddAttractionModal.vue'

const props = defineProps({
  show: Boolean,
  planId: Number,
  planDayId: Number,
  planDays: Array,  // 일정 날짜 목록
})

const emit = defineEmits(['close', 'added'])

// State
const isLoading = ref(false)
const error = ref(null)
const recommendations = ref(null)
const selectedCategoryIndex = ref(0)
const selectedRegion = ref('전체')
const chatMessageCount = ref(0)

// Add Modal
const showAddModal = ref(false)
const currentAddingAttraction = ref(null)

// Helper: Extract region from address
const extractRegion = (address) => {
  if (!address) return '기타'
  
  // 시/도 추출 (첫 번째 공백 전까지)
  const match = address.match(/^([^\s]+)/)
  if (match) {
    const region = match[1]
    // "서울특별시" → "서울", "부산광역시" → "부산"
    // "경상남도", "경상북도" 등은 그대로 유지
    return region.replace(/(특별시|광역시|특별자치시|특별자치도)$/, '')
  }
  return '기타'
}

// Computed: Available regions
const availableRegions = computed(() => {
  if (!recommendations.value || !recommendations.value.suggested_attractions) return ['전체']
  
  const regions = new Set()
  recommendations.value.suggested_attractions.forEach(attraction => {
    const region = extractRegion(attraction.address)
    regions.add(region)
  })
  
  return ['전체', ...Array.from(regions).sort()]
})

// Computed: Filtered category groups by region
const filteredCategoryGroups = computed(() => {
  if (!recommendations.value || !recommendations.value.category_groups) return []
  if (selectedRegion.value === '전체') return recommendations.value.category_groups
  
  // Filter each category group's attractions by region
  return recommendations.value.category_groups
    .map(group => ({
      ...group,
      attractions: group.attractions.filter(attraction => 
        extractRegion(attraction.address) === selectedRegion.value
      ),
      count: group.attractions.filter(attraction => 
        extractRegion(attraction.address) === selectedRegion.value
      ).length
    }))
    .filter(group => group.count > 0) // Only show categories with results
})

// Computed: Current category attractions (from filtered groups)
const filteredCurrentCategoryAttractions = computed(() => {
  if (!filteredCategoryGroups.value || filteredCategoryGroups.value.length === 0) return []
  const group = filteredCategoryGroups.value[selectedCategoryIndex.value]
  return group ? group.attractions : []
})

// Methods
const fetchRecommendations = async () => {
  isLoading.value = true
  error.value = null

  try {
    const data = await getAiRecommendations(props.planId, 15)

    // Fallback 응답 처리
    if (data.fallback && data.recommendations) {
      // Fallback 데이터를 정상 AI 응답 구조로 변환
      const fallbackAttractions = data.recommendations.map(attr => ({
        attraction_id: attr.id,
        name: attr.title,
        address: attr.addr1 || '',
        image_url: attr.image1,
        category: attr.contentTypeName || '관광지',
        relevance_score: 0.8, // Fallback은 고정 점수
      }))

      recommendations.value = {
        intent_summary: data.message || 'AI 서버 연결 실패로 추천 여행지를 안내합니다.',
        suggested_attractions: fallbackAttractions,
        category_groups: [{
          category: '관광지',
          intent: '추천 여행지',
          attractions: fallbackAttractions,
          count: fallbackAttractions.length
        }],
        chat_message_count: 0,
        fallback: true
      }
      chatMessageCount.value = 0
    } else {
      // 정상 AI 응답
      recommendations.value = data
      chatMessageCount.value = data.chat_message_count
    }

    if (recommendations.value.category_groups.length === 0) {
      error.value = '추천할 장소가 없습니다. 채팅에서 여행 계획을 논의해보세요!'
    }
  } catch (err) {
    console.error('AI 추천 실패:', err)
    error.value = err.response?.data?.detail || 'AI 추천을 가져오는데 실패했습니다.'
  } finally {
    isLoading.value = false
  }
}

const handleQuickAdd = (attraction) => {
  // + 버튼 클릭 시 바로 추가 모달 열기
  console.log(' AI 추천 장소 버튼 클릭:', attraction)
  console.log('  - attraction_id:', attraction.attraction_id)
  console.log('  - name:', attraction.name)
  console.log('  - category:', attraction.category)
  currentAddingAttraction.value = attraction
  showAddModal.value = true
}

const handleAttractionAdded = (attractionData) => {
  // 단일 attraction 추가 완료
  console.log(' AI 추천 장소 추가 호출', attractionData)
  console.log('  - planId:', props.planId)
  console.log('  - attractionData:', JSON.stringify(attractionData, null, 2))
  
  try {
    // WebSocket으로 서버에 전송
    console.log(' WebSocket 메시지 전송 시도...')
    const success = addAttraction(Number(props.planId), attractionData)
    
    if (success) {
      console.log(' WebSocket 메시지 전송 성공')
      showAddModal.value = false
      currentAddingAttraction.value = null
      emit('added')  // 일정 새로고침
    } else {
      console.error(' WebSocket 연결 안 됨 - addAttraction returned false')
      alert('WebSocket이 연결되지 않았습니다. 페이지를 새로고침해주세요.')
    }
  } catch (error) {
    console.error(' 장소 추가 종 예외 발생:', error)
    console.error('  - error.message:', error.message)
    console.error('  - error.stack:', error.stack)
    alert('장소 추가에 실패했습니다: ' + error.message)
  }
}

const handleClose = () => {
  selectedCategoryIndex.value = 0
  selectedRegion.value = '전체'
  recommendations.value = null
  emit('close')
}

const getCategoryIcon = (category) => {
  const icons = {
    '관광지': '📍',
    '문화시설': '🏛️',
    '축제공연행사': '🎉',
    '여행코스': '',
    '레포츠': '⚽',
    '숙박': '🏨',
    '쇼핑': '🛍️',
  }
  return icons[category] || '📌'
}

const handleImageError = (e) => {
  e.target.src = '/placeholder-image.jpg'
}

// Watch
watch(() => props.show, (newVal) => {
  if (newVal) {
    fetchRecommendations()
  }
})
</script>

<style scoped>
.ai-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 20px;
}

.ai-modal-container {
  background: white;
  border-radius: 24px;
  width: 100%;
  max-width: 1200px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
}

.ai-modal-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  padding: 32px;
  border-bottom: 1px solid #e2e8f0;
}

.ai-modal-title {
  font-size: 28px;
  font-weight: 700;
  color: #1a1a1a;
  margin-bottom: 8px;
}

.ai-modal-subtitle {
  font-size: 16px;
  color: #64748b;
}

.ai-modal-close {
  padding: 8px;
  border: none;
  background: #f1f5f9;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}

.ai-modal-close:hover {
  background: #e2e8f0;
}

.ai-modal-loading,
.ai-modal-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 80px 32px;
  text-align: center;
}

.loading-spinner {
  width: 48px;
  height: 48px;
  border: 4px solid #e2e8f0;
  border-top-color: #0f766e;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin-bottom: 24px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.ai-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
}

.region-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 2px solid #e2e8f0;
  overflow-x: auto;
}

.region-tab {
  padding: 10px 20px;
  border: 2px solid #e2e8f0;
  border-radius: 20px;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  font-weight: 600;
  font-size: 14px;
  color: #64748b;
}

.region-tab:hover {
  border-color: #14b8a6;
  color: #14b8a6;
}

.region-tab.active {
  background: #0f766e;
  border-color: #0f766e;
  color: white;
}

.category-tabs {
  display: flex;
  gap: 12px;
  margin-bottom: 24px;
  overflow-x: auto;
  padding-bottom: 12px;
}

.category-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border: 2px solid #e2e8f0;
  border-radius: 12px;
  background: white;
  cursor: pointer;
  transition: all 0.2s;
  white-space: nowrap;
  font-weight: 600;
}

.category-tab:hover {
  border-color: #14b8a6;
}

.category-tab.active {
  background: #0f766e;
  border-color: #0f766e;
  color: white;
}

.category-count {
  background: rgba(0, 0, 0, 0.1);
  padding: 2px 8px;
  border-radius: 12px;
  font-size: 12px;
}

.category-tab.active .category-count {
  background: rgba(255, 255, 255, 0.2);
}

.attractions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
}

.attraction-card {
  border: 2px solid #e2e8f0;
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s;
  cursor: pointer;
}

.attraction-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
}

.attraction-image {
  position: relative;
  width: 100%;
  height: 200px;
  overflow: hidden;
  background: #f1f5f9;
}

.no-image-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
  color: #94a3b8;
}

.no-image-placeholder svg {
  margin-bottom: 8px;
}

.no-image-placeholder span {
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.attraction-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.attraction-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.2s;
}

.attraction-card:hover .attraction-overlay {
  opacity: 1;
}

.select-btn {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(15, 118, 110, 0.9);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s;
}

.select-btn:hover {
  background: #0f766e;
  transform: scale(1.1);
}

.attraction-info {
  padding: 16px;
}

.attraction-name {
  font-size: 18px;
  font-weight: 700;
  margin-bottom: 8px;
  color: #1a1a1a;
}

.attraction-address {
  font-size: 14px;
  color: #64748b;
  margin-bottom: 8px;
}

.attraction-match {
  font-size: 12px;
  color: #64748b;
  background: #f1f5f9;
  padding: 6px 10px;
  border-radius: 6px;
  margin-bottom: 12px;
}

.attraction-score {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.score-bar {
  flex: 1;
  height: 6px;
  background: #e2e8f0;
  border-radius: 3px;
  overflow: hidden;
}

.score-fill {
  height: 100%;
  background: linear-gradient(90deg, #0f766e, #14b8a6);
  transition: width 0.3s;
}

.score-text {
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  align-self: flex-start;
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.3s;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>
