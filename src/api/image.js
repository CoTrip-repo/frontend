import api from './axios'
import axios from 'axios'

/**
 * S3 Presigned URL을 사용한 이미지 업로드
 * @param {File[]} files - 업로드할 파일 배열
 * @returns {Promise<Array<{url: string}>>} - 업로드된 이미지의 key를 포함한 배열
 */
export const uploadImages = async (files) => {
  const uploadResults = []

  for (const file of files) {
    try {
      // 1. Presigned Upload URL 요청
      const uploadUrlResponse = await api.post('/api/v1/images/upload-url', {
        originalFileName: file.name,
        contentType: file.type,
      })

      const uploadUrlData = uploadUrlResponse.data

      if (!uploadUrlData.isSuccess) {
        throw new Error(uploadUrlData.message || 'Upload URL 생성에 실패했습니다.')
      }

      const { key, putUrl } = uploadUrlData.result

      // 2. S3에 직접 업로드 (Presigned URL 사용)
      await axios.put(putUrl, file, {
        headers: {
          'Content-Type': file.type,
        },
      })

      // 3. 업로드된 이미지의 key를 결과에 추가
      uploadResults.push({ url: key })
    } catch (error) {
      console.error(`이미지 업로드 실패 (${file.name}):`, error)
      throw new Error(`${file.name} 업로드에 실패했습니다.`)
    }
  }

  return uploadResults
}

/**
 * S3에서 이미지 읽기 URL 가져오기
 * @param {string} key - S3 객체 키
 * @returns {Promise<string>} - Presigned Read URL
 */
export const getImageReadUrl = async (key) => {
  try {
    const response = await api.get('/api/v1/images/read-url', {
      params: { key },
    })

    const data = response.data

    if (!data.isSuccess) {
      throw new Error(data.message || '이미지 URL 조회에 실패했습니다.')
    }

    return data.result.getUrl
  } catch (error) {
    console.error('이미지 URL 조회 실패:', error)
    throw error
  }
}

/**
 * S3에서 이미지 삭제
 * @param {string} key - S3 객체 키
 * @returns {Promise<void>}
 */
export const deleteImage = async (key) => {
  try {
    const response = await api.delete('/api/v1/images', {
      params: { key },
    })

    const data = response.data

    if (!data.isSuccess) {
      throw new Error(data.message || '이미지 삭제에 실패했습니다.')
    }
  } catch (error) {
    console.error('이미지 삭제 실패:', error)
    throw error
  }
}
