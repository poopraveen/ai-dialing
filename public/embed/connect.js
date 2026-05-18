/**
 * DialAI Connect embed — add to any website
 *
 * <script src="https://YOUR_APP.vercel.app/embed/connect.js"
 *         data-api-key="dial_..."
 *         data-tenant="hiloo"
 *         data-api-url="https://YOUR_APP.vercel.app"
 *         data-phone-input="#phone"
 *         data-connect-button="#connect-btn"
 *         data-note="Visitor requested callback from homepage"></script>
 */
(function () {
  const script = document.currentScript
  if (!script) return

  const apiKey = script.getAttribute('data-api-key')
  const tenant = script.getAttribute('data-tenant') || 'hiloo'
  const apiUrl = (script.getAttribute('data-api-url') || '').replace(/\/$/, '')
  const phoneSel = script.getAttribute('data-phone-input') || '#dialai-phone'
  const btnSel = script.getAttribute('data-connect-button') || '#dialai-connect'
  const defaultNote = script.getAttribute('data-note') || ''

  if (!apiKey) {
    console.error('[DialAI] Missing data-api-key on embed script')
    return
  }
  if (!apiUrl) {
    console.error('[DialAI] Missing data-api-url on embed script')
    return
  }

  function showStatus(el, message, isError) {
    if (!el) return
    el.textContent = message
    el.style.color = isError ? '#f87171' : '#86efac'
    el.style.fontSize = '14px'
    el.style.marginTop = '8px'
  }

  function bind() {
    const phoneInput = document.querySelector(phoneSel)
    const connectBtn = document.querySelector(btnSel)
    if (!phoneInput || !connectBtn) {
      console.warn('[DialAI] Phone input or connect button not found:', phoneSel, btnSel)
      return
    }

    let statusEl = document.querySelector('[data-dialai-status]')
    if (!statusEl) {
      statusEl = document.createElement('p')
      statusEl.setAttribute('data-dialai-status', 'true')
      connectBtn.parentNode?.insertBefore(statusEl, connectBtn.nextSibling)
    }

    connectBtn.addEventListener('click', async function () {
      const phone = (phoneInput.value || '').trim()
      if (!phone) {
        showStatus(statusEl, 'Please enter your phone number.', true)
        return
      }

      connectBtn.disabled = true
      showStatus(statusEl, 'Connecting… we will call you shortly.', false)

      try {
        const res = await fetch(apiUrl + '/api/calls/connect', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + apiKey,
          },
          body: JSON.stringify({
            phone,
            tenantSlug: tenant,
            note: defaultNote,
          }),
        })
        const data = await res.json()
        if (!res.ok) {
          throw new Error(data.error || 'Could not start call')
        }
        showStatus(
          statusEl,
          data.message || 'Calling your phone now. Please answer when it rings.',
          false
        )
      } catch (err) {
        showStatus(
          statusEl,
          err instanceof Error ? err.message : 'Connection failed',
          true
        )
      } finally {
        connectBtn.disabled = false
      }
    })
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind)
  } else {
    bind()
  }
})()
