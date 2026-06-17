// POST + SSE 流式读取：fetch + ReadableStream，按 \n\n 切事件
export async function streamRequest(url, body, { onChunk, onComplete, onError, signal } = {}) {
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })

    if (!resp.ok) {
      const txt = await resp.text().catch(() => '')
      onError?.(new Error('请求失败(' + resp.status + '): ' + txt))
      return
    }

    const reader = resp.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })

      let i
      while ((i = buf.indexOf('\n\n')) >= 0) {
        const evt = buf.slice(0, i)
        buf = buf.slice(i + 2)
        const line = evt.split('\n').find((l) => l.startsWith('data:'))
        if (!line) continue
        let msg
        try {
          msg = JSON.parse(line.slice(5).trim())
        } catch {
          continue
        }
        if (msg.type === 'chunk') onChunk?.(msg.content)
        else if (msg.type === 'complete') { onComplete?.(msg.data); return }
        else if (msg.type === 'error') { onError?.(new Error(msg.message)); return }
      }
    }
  } catch (e) {
    if (e.name === 'AbortError') return
    onError?.(e)
  }
}
