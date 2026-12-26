// No email, session or profile is sent. Do not start a real sign-in or follow the returned URL.
// An explicit provider-disabled response is the only reason to suppress the normal SDK flow.
let check: Promise<boolean> | undefined
export function googleAvailable(key: string, emulator: boolean) {
  if (emulator) return Promise.resolve(true)
  if (!check) check = probeGoogle(key)
  return check
}

async function probeGoogle(key: string) {
  try {
    const response = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      referrerPolicy: 'origin',
      body: JSON.stringify({ providerId: 'google.com', continueUri: location.origin + '/__/auth/handler' }),
      signal: AbortSignal.timeout(4000),
    })
    if (response.status !== 400) return true
    const result = await response.json()
    return !/^(OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND)\b/.test(result?.error?.message ?? '')
  } catch {
    return true
  }
}
