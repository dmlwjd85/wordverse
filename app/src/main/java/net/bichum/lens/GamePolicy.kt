package net.bichum.lens

import java.net.URI

/** The app serves a fixed local origin. Remote API responses never get navigation privileges. */
internal object GamePolicy {
    const val origin = "https://appassets.androidplatform.net"
    const val home = "$origin/assets/game/prism.html"
    const val beats = "$origin/assets/game/rhythm.html"
    private val api = setOf("identitytoolkit.googleapis.com", "securetoken.googleapis.com", "firestore.googleapis.com")
    fun document(url: String?) = url?.substringBefore('#')?.substringBefore('?') in setOf(home, beats)
    fun game(url: String?) = url?.substringBefore('#')?.substringBefore('?') == home
    fun api(url: String) = try {
        val u = URI(url)
        u.scheme == "https" && u.port in setOf(-1,443) && u.rawUserInfo == null && u.host in api
    } catch (_: Exception) { false }
    fun validTicket(id: String) = id.matches(Regex("[0-9]{1,10}(-[0-9]{1,10}){2}"))
}

/** Never use a previous word when the lens moved or two consecutive reads disagree. */
internal class FocusGate {
    private var previous = ""
    private var last = 0L
    private var confirmed = false
    fun offer(id: String?, now: Long): Boolean {
        confirmed = !id.isNullOrBlank() && previous == id && now - last in 1..1700
        last = now
        previous = id.orEmpty()
        return confirmed
    }
    fun ready(now: Long) = confirmed && now - last in 0..1200
    fun reset() { previous = ""; confirmed = false; last = 0L }
}
