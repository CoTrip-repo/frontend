<template>
  <div class="modal-overlay" @click.self="$emit('close')">
    <div class="card modal-content">
      <!-- Buttons wrapper -->
      <div class="modal-actions">
        <!-- Close Button -->
        <button class="close-btn" @click="$emit('close')">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>
      </div>

      <!-- Scrollable Content -->
      <div class="modal-scroll">
        <!-- 1. Hero Image Area with Carousel -->
        <div class="hero-image-wrapper">
          <img
            :src="currentDisplayImage"
            @error="setDefaultImage"
            alt="Hot Place Image"
            class="hero-image"
          />

          <!-- 이미지 네비게이션 (2장 이상일 때만 표시) -->
          <div v-if="totalImages > 1" class="image-nav">
            <!-- 이전 버튼 -->
            <button
              class="nav-arrow nav-arrow-left"
              @click="previousImage"
              :disabled="currentImageIndex === 0"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="15 18 9 12 15 6"></polyline>
              </svg>
            </button>

            <!-- 다음 버튼 -->
            <button
              class="nav-arrow nav-arrow-right"
              @click="nextImage"
              :disabled="currentImageIndex === totalImages - 1"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2.5"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <polyline points="9 18 15 12 9 6"></polyline>
              </svg>
            </button>

            <!-- 이미지 인덱스 표시 -->
            <div v-if="showCounter" class="image-counter">
              {{ currentImageIndex + 1 }} / {{ totalImages }}
            </div>
          </div>
        </div>

        <!-- 2. Author Info -->
        <div class="author-section">
          <div class="author-avatar">👤</div>
          <div class="author-meta">
            <p class="author-name">{{ hotPlace.userName }}</p>
            <p class="author-date">{{ hotPlace.createdAt }}</p>
          </div>
        </div>

        <!-- 4. Map Area -->
        <div v-if="hotPlace.attractionName" class="map-section">
          <div class="map-header">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#0F766E"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
              <circle cx="12" cy="10" r="3"></circle>
            </svg>
            <h3 class="map-title">위치 정보</h3>
          </div>

          <div class="map-box">
            <!-- Kakao Map -->
            <div id="kakao-map" class="kakao-map"></div>

            <!-- Location Card -->
            <div class="location-card">
              <div class="location-left">
                <div class="location-icon">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    stroke-width="2.5"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                    <circle cx="12" cy="10" r="3"></circle>
                  </svg>
                </div>
                <div class="location-text">
                  <h4 class="location-name">{{ hotPlace.attractionName }}</h4>
                  <p class="location-addr">{{ hotPlace.attractionAddress }}</p>
                </div>
              </div>
              <button class="location-button" @click="openKakaoMap">길찾기</button>
            </div>
          </div>
        </div>

        <!-- 3. Content Area -->
        <div class="content-section">
          <h2 class="content-title">
            {{ hotPlace.title }}
          </h2>
          <p class="content-desc">
            {{ hotPlace.content }}
          </p>
        </div>
      </div>

      <!-- Footer Actions (Author only) -->
      <div v-if="isAuthor" class="modal-footer">
        <button @click="$emit('edit')" class="btn btn-outline footer-btn edit-footer-btn">
          수정
        </button>
        <button @click="$emit('delete')" class="btn btn-outline footer-btn delete-footer-btn">
          삭제
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick } from 'vue'
import { getImageUrl, getDefaultImageUrl } from '@/utils/imageUtils'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  hotPlace: {
    type: Object,
    required: true,
  },
})

defineEmits(['close', 'edit', 'delete'])

const authStore = useAuthStore()
const isAuthor = computed(() => {
  return authStore.user?.id === props.hotPlace.userId
})

// 이미지 캐러셀 관련 상태
const allImages = ref([]) // 모든 이미지 URL 배열
const currentImageIndex = ref(0) // 현재 표시 중인 이미지 인덱스
const showCounter = ref(false) // 이미지 카운터 표시 여부
let counterTimer = null // 카운터 타이머

// 총 이미지 개수
const totalImages = computed(() => allImages.value.length)

// 현재 표시할 이미지
const currentDisplayImage = computed(() => {
  if (allImages.value.length > 0 && currentImageIndex.value < allImages.value.length) {
    return allImages.value[currentImageIndex.value]
  }
  return getDefaultImageUrl()
})

// 카운터를 1초간 표시하는 함수
const showCounterTemporarily = () => {
  // 기존 타이머가 있으면 취소
  if (counterTimer) {
    clearTimeout(counterTimer)
  }

  showCounter.value = true

  // 1초 후 숨김
  counterTimer = setTimeout(() => {
    showCounter.value = false
  }, 1000)
}

// 모든 이미지 URL 로드 함수
const loadAllImages = async () => {
  if (props.hotPlace.imageUrls && props.hotPlace.imageUrls.length > 0) {
    try {
      // 모든 이미지 key를 presigned URL로 변환
      const imagePromises = props.hotPlace.imageUrls.map(async (key) => {
        try {
          return await getImageUrl(key)
        } catch (error) {
          console.error(`이미지 로드 실패 (${key}):`, error)
          return getDefaultImageUrl()
        }
      })

      allImages.value = await Promise.all(imagePromises)
      currentImageIndex.value = 0 // 첫 번째 이미지로 초기화

      // 이미지가 2장 이상이면 카운터를 잠깐 표시
      if (allImages.value.length > 1) {
        showCounterTemporarily()
      }
    } catch (error) {
      console.error('이미지 로드 실패:', error)
      allImages.value = [getDefaultImageUrl()]
      currentImageIndex.value = 0
    }
  } else {
    allImages.value = [getDefaultImageUrl()]
    currentImageIndex.value = 0
  }
}

// 이전 이미지로 이동
const previousImage = () => {
  if (currentImageIndex.value > 0) {
    currentImageIndex.value--
    showCounterTemporarily() // 카운터 다시 표시
  }
}

// 다음 이미지로 이동
const nextImage = () => {
  if (currentImageIndex.value < totalImages.value - 1) {
    currentImageIndex.value++
    showCounterTemporarily() // 카운터 다시 표시
  }
}

const setDefaultImage = (event) => {
  event.target.src = getDefaultImageUrl()
}

// Kakao Map 관련 변수
let kakaoMaps = null
let geocoder = null

// Kakao Map 스크립트 로드
const loadKakaoMap = () => {
  return new Promise((resolve, reject) => {
    if (window.kakao && window.kakao.maps) {
      return resolve(window.kakao.maps)
    }

    const script = document.createElement('script')
    script.onload = () => {
      window.kakao.maps.load(() => resolve(window.kakao.maps))
    }
    script.onerror = (err) => {
      console.error('카카오맵 스크립트 로드 실패', err)
      reject(err)
    }

    script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${
      import.meta.env.VITE_KAKAO_MAP_KEY
    }&autoload=false&libraries=services`
    document.head.appendChild(script)
  })
}

// Kakao Map 초기화
const initKakaoMap = async () => {
  try {
    kakaoMaps = await loadKakaoMap()

    const container = document.getElementById('kakao-map')
    if (!container) {
      console.error('kakao-map 컨테이너를 찾을 수 없습니다.')
      return
    }

    // 기본 옵션 (서울 시청 좌표)
    const options = {
      center: new kakaoMaps.LatLng(37.5665, 126.978),
      level: 3,
      zoomable: true, // 마우스 휠로 확대/축소 가능
      disableDoubleClickZoom: false, // 더블클릭 확대 가능
    }

    const map = new kakaoMaps.Map(container, options)

    // 확대/축소 컨트롤 제거
    map.setZoomable(true) // 확대/축소는 가능하지만
    // 컨트롤 UI는 표시하지 않음 (기본적으로 표시 안 됨)

    geocoder = new kakaoMaps.services.Geocoder()

    // 주소로 좌표 검색
    const address = props.hotPlace.attractionAddress || props.hotPlace.attractionName

    if (address && geocoder) {
      geocoder.addressSearch(address, (result, status) => {
        if (status === kakaoMaps.services.Status.OK) {
          const coords = new kakaoMaps.LatLng(result[0].y, result[0].x)

          // 마커 생성
          // eslint-disable-next-line no-unused-vars
          const marker = new kakaoMaps.Marker({
            map: map,
            position: coords,
          })

          // 지도 중심을 마커 위치로 이동
          map.setCenter(coords)
        } else {
          console.warn('주소 검색 실패:', address, status)
        }
      })
    }
  } catch (e) {
    console.error('카카오맵 로딩 실패', e)
  }
}

// 카카오맵 길찾기 열기
const openKakaoMap = () => {
  const address = props.hotPlace.attractionAddress || props.hotPlace.attractionName
  if (address) {
    const url = `https://map.kakao.com/link/search/${encodeURIComponent(address)}`
    window.open(url, '_blank')
  }
}

// 컴포넌트 마운트 시 지도 및 이미지 초기화
onMounted(() => {
  loadAllImages() // 모든 이미지 로드
  nextTick(() => {
    initKakaoMap()
  })
})

// hotPlace가 변경될 때마다 지도 및 이미지 재초기화
watch(
  () => props.hotPlace,
  () => {
    loadAllImages() // 모든 이미지 재로드
    nextTick(() => {
      initKakaoMap()
    })
  },
)
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  background: rgba(15, 23, 42, 0.65);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

/* 카드 스타일은 전역 .card에서 가져오고, 모달용으로만 조금 보강 */
.modal-content {
  width: 100%;
  max-width: 650px;
  height: 92vh;
  padding: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 20px;
  box-shadow: 0 30px 60px -12px rgba(15, 23, 42, 0.55);
  background: #ffffff;
  position: relative;
}

/* 안쪽 스크롤 영역 */
.modal-scroll {
  flex: 1;
  overflow-y: auto;
  scroll-behavior: smooth;

  /* 스크롤바 숨김 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE and Edge */
}

.modal-scroll::-webkit-scrollbar {
  display: none; /* Chrome, Safari, Opera */
}

/* Hero Image */
.hero-image-wrapper {
  width: 100%;
  height: 420px;
  background-color: #e2e8f0;
  position: relative;
}

.hero-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* 이미지 네비게이션 */
.image-nav {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1rem;
}

/* 화살표 버튼 */
.nav-arrow {
  pointer-events: auto;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #0f172a;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
  transition: all 0.2s ease;
  z-index: 10;
}

.nav-arrow:hover:not(:disabled) {
  background: #ffffff;
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(15, 23, 42, 0.35);
}

.nav-arrow:disabled {
  opacity: 0.4;
  cursor: default;
}

.nav-arrow svg {
  width: 24px;
  height: 24px;
}

/* 이미지 카운터 */
.image-counter {
  pointer-events: auto;
  position: absolute;
  bottom: 1rem;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.4);
  backdrop-filter: blur(8px);
  color: white;
  padding: 0.4rem 0.9rem;
  border-radius: 9999px;
  font-size: 0.85rem;
  font-weight: 600;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  z-index: 10;
  transition: opacity 0.3s ease;
}

/* Author Section */
.author-section {
  padding: 1.25rem 2rem;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.author-avatar {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 9999px;
  background: linear-gradient(135deg, #0f766e, #0d9488);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.1rem;
  color: #ffffff;
  box-shadow: 0 6px 14px rgba(13, 148, 136, 0.35);
}

.author-meta {
  display: flex;
  flex-direction: column;
}

.author-name {
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 0.1rem;
  font-size: 0.95rem;
}

.author-date {
  font-size: 0.75rem;
  color: #64748b;
}

/* Content Area */
.content-section {
  padding: 1.75rem 2rem 1.5rem 2rem;
}

.content-title {
  font-size: 1.4rem;
  font-weight: 700;
  line-height: 1.3;
  margin-bottom: 0.75rem;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.content-desc {
  font-size: 0.9rem;
  color: #4b5563;
  line-height: 1.7;
  white-space: pre-line;
}

/* Map Section */
.map-section {
  padding: 1.5rem 2rem 2.5rem 2rem;
}

.map-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}

.map-title {
  font-weight: 700;
  color: #111827;
  font-size: 1rem;
}

/* 지도 박스 */
.map-box {
  border-radius: 1.25rem;
  border: 2px solid #e5e7eb;
  position: relative;
  background: #f9fafb;
  height: 280px;
  overflow: hidden;
  box-shadow: 0 10px 25px rgba(15, 23, 42, 0.12);
}

/* Kakao Map */
.kakao-map {
  width: 100%;
  height: 100%;
}

/* 하단 위치 카드 */
.location-card {
  position: absolute;
  left: 1.25rem;
  right: 1.25rem;
  bottom: 1.25rem;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(12px);
  border-radius: 0.9rem;
  padding: 0.9rem 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  border: 1px solid rgba(148, 163, 184, 0.4);
  box-shadow: 0 14px 32px rgba(15, 23, 42, 0.25);
  z-index: 10;
  pointer-events: auto;
}

.location-left {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  flex: 1;
}

.location-icon {
  padding: 0.4rem;
  border-radius: 0.85rem;
  background: linear-gradient(135deg, #0f766e, #0d9488);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 20px rgba(13, 148, 136, 0.4);
}

.location-text {
  min-width: 0;
}

.location-name {
  font-weight: 700;
  color: #111827;
  font-size: 0.85rem;
  margin-bottom: 0.1rem;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.location-addr {
  font-size: 0.75rem;
  color: #6b7280;
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
}

.location-button {
  font-size: 0.75rem;
  font-weight: 600;
  padding: 0.45rem 0.9rem;
  border-radius: 9999px;
  border: none;
  cursor: pointer;
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: #ffffff;
  box-shadow: 0 10px 20px rgba(37, 99, 235, 0.5);
  transition:
    transform 0.15s ease,
    box-shadow 0.15s ease;
  white-space: nowrap;
}

.location-button:hover {
  transform: translateY(-1px);
  box-shadow: 0 14px 28px rgba(37, 99, 235, 0.6);
}

/* Close Button */
.close-btn {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 30;
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 9999px;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.25);
  transition: all 0.2s ease;
}

.modal-actions {
  position: absolute;
  top: 1rem;
  right: 1rem;
  z-index: 30;
  display: flex;
  gap: 0.5rem;
}

/* Override existing close-btn position since it's now in modal-actions */
.close-btn {
  position: static; /* 부모 div 안에서 배치 */
}

.close-btn:hover {
  background: #ffffff;
  transform: scale(1.05);
}

.modal-footer {
  padding: 1.25rem 2rem;
  border-top: 1px solid #e5e7eb;
  background: #fff;
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.footer-btn {
  min-width: 80px;
  height: 40px;
  font-weight: 600;
  border-radius: 0.5rem;
  transition: all 0.2s ease;
}

.edit-footer-btn {
  border-color: #0f766e;
  color: #0f766e;
}

.edit-footer-btn:hover {
  background-color: #f0fdfa;
}

.delete-footer-btn {
  border-color: #ef4444;
  color: #ef4444;
}

.delete-footer-btn:hover {
  background-color: #fef2f2;
}

/* 반응형: 모바일에서 높이 줄이기 */
@media (max-width: 640px) {
  .modal-content {
    height: 90vh;
    max-width: 95%;
  }

  .hero-image-wrapper {
    height: 260px;
  }

  .content-section {
    padding: 1.25rem 1.25rem 1rem 1.25rem;
  }

  .map-section {
    padding: 0 1.25rem 1.75rem 1.25rem;
  }
}
</style>
