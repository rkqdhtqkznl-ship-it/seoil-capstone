import { useEffect, useState } from 'react'

// 인터넷 연결 상태를 알려줍니다. (연결이 끊기면 안내 문구를 보여주는 데 사용)
export default function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}
