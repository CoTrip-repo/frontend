// src/utils/imageUtils.js

import { getImageReadUrl } from '@/api/image'

/**
 * 이미지 URL을 처리하는 유틸리티
 * S3 presigned URL 방식 사용
 */

/**
 * S3 key를 presigned URL로 변환
 * @param {string} key - S3 객체 키
 * @returns {Promise<string>} - Presigned URL
 */
export const getImageUrl = async (key) => {
  console.log('[getImageUrl] Input key:', key)

  if (!key) {
    console.log('[getImageUrl] No key provided, returning default')
    return '/default.png'
  }

  // 이미 완전한 URL인 경우 (http:// 또는 https://)
  if (key.startsWith('http://') || key.startsWith('https://')) {
    console.log('[getImageUrl] Already full URL:', key)
    return key
  }

  // 로컬 public 폴더의 이미지인 경우 (/, /default.png 등)
  if (key.startsWith('/')) {
    console.log('[getImageUrl] Public folder image:', key)
    return key
  }

  try {
    // S3 key를 presigned URL로 변환
    const presignedUrl = await getImageReadUrl(key)
    console.log('[getImageUrl] Presigned URL:', presignedUrl)
    return presignedUrl
  } catch (error) {
    console.error('[getImageUrl] Failed to get presigned URL:', error)
    return '/default.png'
  }
}

/**
 * 여러 이미지 key를 presigned URL로 변환
 * @param {string[]} keys - S3 객체 키 배열
 * @returns {Promise<string[]>} - 변환된 presigned URL 배열
 */
export const getImageUrls = async (keys) => {
  if (!keys || !Array.isArray(keys)) {
    return []
  }

  const urlPromises = keys.map((key) => getImageUrl(key))
  return await Promise.all(urlPromises)
}

/**
 * 기본 이미지 URL 반환
 * @returns {string} - 기본 이미지 URL
 */
export const getDefaultImageUrl = () => {
  return '/default.png'
}
