/**
 * Kakao Maps JavaScript SDK를 사용한 장소 검색
 * REST API는 CORS 정책으로 브라우저에서 직접 호출 불가
 */

// Kakao Maps SDK 로드
export const loadKakaoSDK = () => {
    return new Promise((resolve, reject) => {
        if (window.kakao && window.kakao.maps) {
            return resolve(window.kakao.maps)
        }

        const script = document.createElement('script')
        script.onload = () => {
            window.kakao.maps.load(() => resolve(window.kakao.maps))
        }
        script.onerror = reject

        script.src = `//dapi.kakao.com/v2/maps/sdk.js?appkey=${import.meta.env.VITE_KAKAO_MAP_KEY
            }&autoload=false&libraries=services`
        document.head.appendChild(script)
    })
}

/**
 * 카카오 장소 검색
 * @param {string} query - 검색 키워드
 * @returns {Promise<Array>} 검색 결과 배열
 */
export const searchKakaoPlaces = async (query) => {
    if (!query || !query.trim()) {
        return []
    }

    try {
        const kakaoMaps = await loadKakaoSDK()
        const ps = new kakaoMaps.services.Places()

        return new Promise((resolve, reject) => {
            ps.keywordSearch(query, (data, status) => {
                if (status === kakaoMaps.services.Status.OK) {
                    // 검색 결과를 우리 형식에 맞게 변환
                    const results = data.map(place => ({
                        id: place.id,
                        placeName: place.place_name,
                        addressName: place.address_name,
                        roadAddressName: place.road_address_name || '',
                        phone: place.phone || '',
                        x: place.x, // longitude
                        y: place.y, // latitude
                        placeUrl: place.place_url,
                        categoryName: place.category_name
                    }))
                    resolve(results)
                } else if (status === kakaoMaps.services.Status.ZERO_RESULT) {
                    resolve([])
                } else {
                    reject(new Error(`Kakao search failed with status: ${status}`))
                }
            })
        })
    } catch (error) {
        console.error('Kakao SDK load failed:', error)
        throw error
    }
}
