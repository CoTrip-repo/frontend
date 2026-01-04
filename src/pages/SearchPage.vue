<template>
  <div class="search-container">
    <!-- 왼쪽: 필터 사이드바 -->
    <aside class="search-sidebar">
      <div class="search-filters">
        <h2 class="font-bold text-lg mb-4">관광지 검색</h2>

        <!-- 1. 카테고리 -->
        <div class="form-group">
          <label class="form-label">카테고리</label>
          <select v-model="category" class="form-input">
            <option value="all">전체</option>
            <option v-for="ct in contentTypes" :key="ct.id" :value="ct.id">
              {{ ct.name }}
            </option>
          </select>
        </div>

        <!-- 2. 지역 선택 -->
        <div class="form-group">
          <label class="form-label">지역 선택</label>
          <select v-model="region" class="form-input">
            <option value="all">전체</option>
            <option v-for="sido in sidos" :key="sido.id" :value="sido.id">
              {{ sido.name }}
            </option>
          </select>
        </div>

        <!-- 3. 상세 지역 선택 -->
        <div class="form-group">
          <label class="form-label">상세 지역 선택</label>
          <select
            v-model="detailRegion"
            class="form-input"
            :disabled="region === 'all' || detailRegionOptions.length === 0"
          >
            <option value="all">전체</option>
            <option v-for="gugun in guguns" :key="gugun.id" :value="gugun.id">
              {{ gugun.name }}
            </option>
          </select>
        </div>

        <!-- 4. 키워드 -->
        <div class="form-group mb-0">
          <label class="form-label">키워드</label>
          <div class="flex gap-2">
            <input
              v-model="keyword"
              type="text"
              class="form-input"
              placeholder="검색어 입력"
              @keyup.enter="search"
            />
            <button @click="search" class="btn btn-primary search-button">검색</button>
          </div>
        </div>
      </div>
    </aside>

    <!-- 중간: 검색 결과 슬라이드 사이드바 -->
    <Transition name="results-slide">
      <aside v-if="showResults" class="results-sidebar">
        <div class="results-header">
          <h3 class="font-bold text-lg">검색 결과</h3>
          <button @click="closeResults" class="close-results-btn">✕</button>
        </div>

        <div class="search-results" ref="resultsContainer" @scroll="handleScroll">
          <div v-if="filteredAttractions.length === 0" class="text-center text-sub py-8">
            검색 결과가 없습니다.
          </div>

          <div
            v-for="item in filteredAttractions"
            :key="item.id"
            class="result-item"
            @click="selectAttraction(item)"
          >
            <img :src="item.img" class="result-img" />
            <div class="result-info">
              <span
                class="badge badge-top-right inline-block mb-1"
                style="font-size: 0.65rem; padding: 0.1rem 0.4rem; background: #f1f5f9"
              >
                {{ item.category }}
              </span>

              <h3 class="font-bold text-sm mt-1 mb-1">
                {{ item.title }}
              </h3>

              <p class="text-xs text-sub mt-1">
                {{ item.addr }}
              </p>
            </div>
          </div>


          <div v-if="isLoading" class="text-center text-sub py-4 text-xs">불러오는 중...</div>

          <!-- 무한 스크롤 트리거를 위한 빈 div -->
          <div ref="scrollTrigger" style="height: 10px;"></div>
        </div>
      </aside>
    </Transition>

    <!-- 🔹 Map Area -->
    <main class="map-area" @click="handleMapAreaClick">
      <!-- 🗺 카카오맵 영역 -->
      <div ref="mapContainer" class="map-view"></div>

      <!-- 지도 위 안내 텍스트 -->
      <div class="map-placeholder">
        <p class="text-2xl mb-2"></p>
        <p class="font-bold text-lg">
          {{ region === 'all' ? '전국' : regionName[region] }} 지도 View
          <span v-if="selectedAttraction">(이동됨)</span>
        </p>
        <p class="text-sm">지역을 선택하면 지도가 이동합니다.</p>
        <p v-if="selectedAttraction" class="mt-2 text-primary font-bold">
          {{ selectedAttraction.title }} 위치 표시됨
        </p>
      </div>

      <!-- 상세 패널 + 바깥 클릭 시 닫히는 오버레이 (애니메이션 포함) -->
      <Transition name="detail-slide">
        <div v-if="selectedAttraction" class="detail-overlay" @click.stop="closeDetail">
          <div class="detail-panel" ref="detailPanel" @click.stop>
            <div style="position: relative">
              <img
                :src="selectedAttraction.img"
                style="width: 100%; height: 300px; object-fit: cover"
              />
              <button
                @click="closeDetail"
                style="
                  position: absolute;
                  top: 1rem;
                  right: 1rem;
                  background: rgba(0, 0, 0, 0.5);
                  color: white;
                  border: none;
                  width: 36px;
                  height: 36px;
                  border-radius: 50%;
                  cursor: pointer;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  font-size: 1.2rem;
                "
              >
                ✕
              </button>
            </div>
            <div class="p-6" style="padding: 2rem">
              <h2 class="text-2xl font-bold mb-2">{{ selectedAttraction.title }}</h2>
              <p class="text-sub mb-6 flex items-center gap-2">
                <span>📍</span> <span>{{ selectedAttraction.addr }}</span>
              </p>
              <p class="text-sub mb-6 flex items-center gap-2 homepage-wrap">
                <span>🌐</span> <span v-html="selectedAttraction.homepage || '-'"></span>
              </p>

              <hr class="mb-6" style="border: 0; border-top: 1px solid var(--border)" />

              <h3 class="font-bold mb-2">상세 설명</h3>
              <p class="text-main" style="line-height: 1.8; color: #334155">
                {{ selectedAttraction.overview }}
              </p>
            </div>
          </div>
        </div>
      </Transition>
    </main>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, computed, nextTick } from 'vue'
import { getContentTypeList, getSidoList, getGugunList, searchAttractions } from '@/api/attraction'

/** ================================
 *  필터 상태
 *  ================================*/
const category = ref('all')
const region = ref('all')
const detailRegion = ref('all')
const keyword = ref('')

const mapContainer = ref(null)
const map = ref(null)
const marker = ref(null)
let kakaoMaps = null
let geocoder = null

/** ================================
 *  옵션 데이터 (API 연동)
 *  ================================*/
const contentTypes = ref([])
const sidos = ref([])
const guguns = ref([])

const detailRegionOptions = computed(() => guguns.value)

const regionName = {
  all: '전국',
}

/** ================================
 *  검색 결과 / 선택된 관광지
 *  ================================*/
const filteredAttractions = ref([])
const selectedAttraction = ref(null)

const hasNext = ref(false)
const nextCursor = ref(null)
const isLoading = ref(false)

const resultsContainer = ref(null)
const scrollTrigger = ref(null) // 추가
const showResults = ref(false)
let observer = null // 추가

/* -----------------------------
  최초 로딩
------------------------------ */
onMounted(async () => {
  try {
    const [contentTypeData, sidoData] = await Promise.all([getContentTypeList(), getSidoList()])

    contentTypes.value = contentTypeData
    sidos.value = sidoData

    sidoData.forEach((sido) => {
      regionName[sido.id] = sido.name
    })
  } catch (e) {
    console.error('옵션 로딩 실패', e)
  }

  // DOM이 전부 렌더된 다음에 mapContainer 잡도록
  await nextTick()
  await initMap()
})

/* -----------------------------
  관광지 검색 (페이지네이션)
------------------------------ */
const DEFAULT_SIZE = 20

const fetchAttractions = async (isLoadMore = false) => {
  if (isLoading.value) return
  if (isLoadMore && (!hasNext.value || nextCursor.value === null || nextCursor.value === undefined)) return

  isLoading.value = true

  const params = {
    contentTypeId: category.value === 'all' ? null : category.value,
    sidoId: region.value === 'all' ? null : region.value,
    gugunId: detailRegion.value === 'all' ? null : detailRegion.value,
    name: keyword.value || null, // keyword -> name으로 변경
    cursorId: isLoadMore ? nextCursor.value : null,
    size: DEFAULT_SIZE,
  }

  console.log('fetchAttractions params:', params)

  try {
    const slice = await searchAttractions(params)

    if (isLoadMore) {
      filteredAttractions.value = [...filteredAttractions.value, ...slice.content]
    } else {
      filteredAttractions.value = slice.content
      // 사이드바가 v-if로 렌더링되므로 렌더링 완료 후 scrollTop 조작
      await nextTick()
      if (resultsContainer.value) {
        resultsContainer.value.scrollTop = 0
      }
    }

    hasNext.value = slice.hasNext
    nextCursor.value = slice.nextCursor
  } catch (e) {
    console.error('검색 실패', e)
    if (!isLoadMore) {
      filteredAttractions.value = []
      hasNext.value = false
      nextCursor.value = null
    }
  } finally {
    isLoading.value = false
  }
}

const search = () => {
  // 상세 사이드바가 열려있으면 닫기
  if (selectedAttraction.value) {
    selectedAttraction.value = null
    if (marker.value) {
      marker.value.setMap(null)
      marker.value = null
    }
  }
  // 검색 결과 사이드바 열기
  showResults.value = true
  fetchAttractions(false)
}

const closeResults = () => {
  showResults.value = false
}

// 지도 영역 클릭 시 검색 결과 사이드바 닫기
const handleMapAreaClick = () => {
  // 상세 패널이 열려있으면 아무것도 하지 않음 (오버레이 클릭이 처리함)
  if (selectedAttraction.value) {
    return
  }
  // 상세 패널이 닫혀있고 검색 결과 사이드바가 열려있으면 닫기
  if (showResults.value) {
    showResults.value = false
  }
}

/* -----------------------------
  무한 스크롤
------------------------------ */
const initObserver = () => {
  if (observer) observer.disconnect()

  observer = new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting) {
      if (hasNext.value && !isLoading.value && nextCursor.value !== null) {
        console.log('Intersection Triggered: fetchAttractions(true)')
        fetchAttractions(true)
      }
    }
  }, {
    root: resultsContainer.value,
    threshold: 0.1
  })

  nextTick(() => {
    if (scrollTrigger.value) {
      observer.observe(scrollTrigger.value)
    }
  })
}

const handleScroll = () => {
  // Intersection Observer로 대체하므로 빈 함수로 두거나 제거 가능
  // 여기서는 혹시 몰라 로그만 남김
}

// showResults가 true가 될 때 관찰 시작
watch(showResults, (val) => {
  if (val) {
    nextTick(() => initObserver())
  } else {
    if (observer) observer.disconnect()
  }
})

/**
 * 상세 패널 & 지도 이동
 */
const selectAttraction = (item) => {
  selectedAttraction.value = item
  // 상세 패널이 열릴 때 검색 결과 사이드바 닫기
  showResults.value = false

  if (!map.value || !kakaoMaps) return
  if (item.latitude == null || item.longitude == null) return

  const lat = item.latitude
  const lng = item.longitude
  const pos = new kakaoMaps.LatLng(lat, lng)

  // 기존 마커 제거
  if (marker.value) {
    marker.value.setMap(null)
  }

  // 새 마커 하나만 표시
  marker.value = new kakaoMaps.Marker({
    map: map.value,
    position: pos,
  })

  // 확대
  map.value.setLevel(3)

  // 맵 중앙 기준에서 약간 왼쪽으로 이동 (예: 150px)
  setMapCenterWithOffset(lat, lng, 150, 0)
}

// lat, lng 를 기준으로, 화면 중앙에서 offsetX/offsetY 만큼 이동해서 center 잡기
const setMapCenterWithOffset = (lat, lng, offsetX = 0, offsetY = 0) => {
  if (!map.value || !kakaoMaps) return

  const projection = map.value.getProjection()
  if (!projection) return

  const coord = new kakaoMaps.LatLng(lat, lng)
  const point = projection.pointFromCoords(coord)

  // offsetX 음수 → 마커가 화면에서 약간 왼쪽으로 보임
  const newPoint = new kakaoMaps.Point(point.x + offsetX, point.y + offsetY)
  const newCenter = projection.coordsFromPoint(newPoint)

  map.value.setCenter(newCenter)
}

const closeDetail = () => {
  selectedAttraction.value = null
  // 상세 패널이 닫힐 때 검색 결과 사이드바 다시 열기
  if (filteredAttractions.value.length > 0) {
    showResults.value = true
  }
  if (marker.value) {
    marker.value.setMap(null)
    marker.value = null
  }
}

/**
 * 카카오맵 관련
 */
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

const initMap = async () => {
  try {
    kakaoMaps = await loadKakaoMap()

    const container = mapContainer.value
    if (!container) {
      console.error('mapContainer is null - 지도를 초기화할 수 없습니다.')
      return
    }

    const center = new kakaoMaps.LatLng(37.5665, 126.978) // 서울시청

    map.value = new kakaoMaps.Map(container, {
      center,
      level: 7,
    })

    geocoder = new kakaoMaps.services.Geocoder()
  } catch (e) {
    console.error('카카오맵 로딩 실패', e)
  }
}

const moveMapToAddress = (address) => {
  if (!map.value || !kakaoMaps || !geocoder) return
  if (!address) return

  geocoder.addressSearch(address, (result, status) => {
    if (status === kakaoMaps.services.Status.OK && result.length > 0) {
      const { x, y } = result[0]
      const coords = new kakaoMaps.LatLng(y, x)
      map.value.panTo(coords)
    } else {
      console.warn('주소 검색 실패:', address, status)
    }
  })
}

/**
 * 지역/구군 watch
 */
watch(region, async (newSido) => {
  detailRegion.value = 'all'
  guguns.value = []

  if (newSido === 'all') return

  try {
    guguns.value = await getGugunList(newSido)
  } catch (e) {
    console.error('구군 로딩 실패', e)
  }

  const sido = sidos.value.find((s) => s.id === newSido || s.id === Number(newSido))
  if (sido) {
    moveMapToAddress(sido.name)
  }
})

watch(detailRegion, (newGugunId) => {
  if (newGugunId === 'all') return
  if (!region.value || region.value === 'all') return
  if (!guguns.value.length || !sidos.value.length) return

  const sido = sidos.value.find((s) => s.id === region.value || s.id === Number(region.value))
  const gugun = guguns.value.find((g) => g.id === newGugunId || g.id === Number(newGugunId))

  if (!sido || !gugun) return

  const fullAddress = `${sido.name} ${gugun.name}`
  moveMapToAddress(fullAddress)
})
</script>

<style scoped>
/* 스타일은 그대로 유지 */
.search-container {
  display: flex;
  height: calc(100vh - var(--header-height));
  overflow: hidden;
}

.search-sidebar {
  width: 350px;
  background: white;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  z-index: 10;
  box-shadow: 4px 0 6px -1px rgba(0, 0, 0, 0.05);
}

.search-filters {
  padding: 1.5rem;
  background: white;
}

/* 검색 결과 슬라이드 사이드바 */
.results-sidebar {
  width: 400px;
  background: white;
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  z-index: 9;
  box-shadow: 4px 0 6px -1px rgba(0, 0, 0, 0.05);
}

.results-header {
  padding: 1.5rem;
  border-bottom: 1px solid var(--border);
  background: white;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.close-results-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  color: #9ca3af;
  cursor: pointer;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.375rem;
  transition: all 0.2s;
}

.close-results-btn:hover {
  background: #f3f4f6;
  color: #111827;
}

.search-results {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
  background: var(--bg-body);
}

.map-area {
  flex: 1;
  background-color: #e2e8f0;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

.map-placeholder {
  text-align: center;
  color: var(--text-sub);
}

/* 검색 버튼 스타일 */
.search-button {
  height: 2.375rem;
  padding: 0 0.75rem;
  font-size: 0.8rem;
  white-space: nowrap;
  min-width: fit-content;
}

/* Result Item Card */
.result-item {
  display: flex;
  gap: 1rem;
  background: white;
  padding: 1rem;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  margin-bottom: 1rem;
  cursor: pointer;
  transition: all 0.2s;
}

.result-item:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
  border-color: var(--primary-light);
}

.result-img {
  width: 80px;
  height: 90px;
  margin-top: 0px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  background: #f1f5f9;
}

.result-info {
  flex: 1;
}

.result-info {
  position: relative; /* 기준 박스 */
}

.result-info span {
  display: block; /* span 단독 줄 */
}

.result-info h3 {
  display: block; /* h3 단독 줄 */
  margin-top: 0px; /* 줄 간격 */
}

/* 태그를 오른쪽 상단에 고정 */
.badge-top-right {
  position: absolute;
  bottom: 0;
  right: 0;
  white-space: nowrap;
}

/* 태그 밑에서부터 제목 시작하도록 여유 주기 */
.result-title {
  margin-top: 1rem; /* 필요하면 숫자 조절 */
}

/* Detail Panel (Right Sidebar) */
.detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 400px;
  background: white;
  border-left: 1px solid var(--border);
  box-shadow: -4px 0 10px rgba(0, 0, 0, 0.05);
  z-index: 20;
  animation: slideInRight 0.3s ease;
  overflow-y: auto;
}

.homepage-wrap :deep(a) {
  color: #3b82f6;
  text-decoration: underline;
  font-weight: 500;
  cursor: pointer;
  transition: color 0.2s ease;
}

.homepage-wrap :deep(a:hover) {
  color: #1d4ed8;
  text-decoration: underline;
  font-weight: 600;
}

.map-area {
  flex: 1;
  position: relative;
  background-color: #e2e8f0;
  display: flex;
  align-items: stretch;
  justify-content: center;
}

/* 카카오맵 실제 표시 영역 */
.map-view {
  width: 100%;
  height: 100%;
}

/* 안내 텍스트를 지도 중앙에 띄우고 싶다면 */
.map-placeholder {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none; /* 클릭은 지도에 전달 */
  text-align: center;
  color: var(--text-sub);
}

.detail-overlay {
  position: absolute;
  inset: 0; /* map-area 전체 덮기 */
  z-index: 19; /* 패널 바로 아래 레벨 */
}

.detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 400px;
  background: white;
  border-left: 1px solid var(--border);
  box-shadow: -4px 0 10px rgba(0, 0, 0, 0.05);
  z-index: 20;
  animation: slideInRight 0.3s ease;
  overflow-y: auto;
}

.detail-overlay {
  position: absolute;
  inset: 0; /* map-area 전체 덮기 */
  z-index: 19; /* 패널 바로 아래 레벨 */
}

.detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 400px;
  background: white;
  border-left: 1px solid var(--border);
  box-shadow: -4px 0 10px rgba(0, 0, 0, 0.05);
  z-index: 20;
  overflow-y: auto;
}

/* ✅ 열릴 때 / 닫힐 때 애니메이션 */
.detail-slide-enter-active,
.detail-slide-leave-active {
  transition: all 0.25s ease;
}

.detail-slide-enter-from,
.detail-slide-leave-to {
  opacity: 0;
  transform: translateX(100%);
}

.detail-slide-enter-to,
.detail-slide-leave-from {
  opacity: 1;
  transform: translateX(0);
}

/* 검색 결과 슬라이드 애니메이션 */
.results-slide-enter-active,
.results-slide-leave-active {
  transition: all 0.3s ease;
}

.results-slide-enter-from,
.results-slide-leave-to {
  opacity: 0;
  transform: translateX(-100%);
}

.results-slide-enter-to,
.results-slide-leave-from {
  opacity: 1;
  transform: translateX(0);
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
  }

  to {
    transform: translateX(0);
  }
}
</style>
